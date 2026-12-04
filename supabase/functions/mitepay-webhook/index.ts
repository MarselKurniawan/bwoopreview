import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { creditDeposit, fetchMitepayTransaction, hmacHex, isFailedStatus, isPaidStatus } from "../_shared/mitepay.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const EVENT_STATUS: Record<string, string> = {
  "transaction.paid": "success",
  "transaction.failed": "failed",
  "transaction.expired": "expired",
  "transaction.cancelled": "cancelled",
  "transaction.refunded": "refunded",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const apiKey = Deno.env.get("MITEPAY_API_KEY") || "";
  const privateKey = Deno.env.get("MITEPAY_PRIVATE_KEY") || "";
  const admin = createClient(supabaseUrl, serviceKey);

  try {
    const raw = await req.text();
    let payload: Record<string, any> = {};
    try {
      payload = JSON.parse(raw || "{}");
    } catch {
      payload = {};
    }

    const d = (payload.data ?? payload) as Record<string, any>;
    const event = String(payload.event ?? req.headers.get("x-mitepay-event") ?? "").toLowerCase();
    const merchantRef = String(d.merchant_reference ?? "").trim();
    const reference = String(d.reference ?? "").trim();
    const paidAmount = Math.trunc(Number(d.total_amount ?? d.amount ?? 0));

    // 1) Verify HMAC-SHA256 of the raw body with our private key (constant-time-ish compare).
    const signature = (req.headers.get("x-mitepay-signature") || "").replace(/^sha256=/i, "").toLowerCase();
    let authorized = false;
    if (privateKey && signature) {
      const expected = (await hmacHex(privateKey, raw)).toLowerCase();
      authorized = expected.length === signature.length && expected === signature;
    }

    let status = EVENT_STATUS[event] ?? String(d.status ?? "").toLowerCase();

    // 2) Fallback: if the signature is missing/mismatched, never trust the payload —
    //    ask Mitepay directly before touching balances.
    if (!authorized) {
      console.warn("[mitepay webhook] signature invalid, verifying via API", { event, merchantRef, reference });
      if (!apiKey || !privateKey || (!merchantRef && !reference)) return json({ error: "Unauthorized" }, 401);
      const remote = await fetchMitepayTransaction(apiKey, privateKey, {
        reference: reference || undefined,
        merchantRef: merchantRef || undefined,
      });
      if (!remote) return json({ error: "Unauthorized" }, 401);
      status = String(remote.status ?? "pending").toLowerCase();
      authorized = true;
    }

    let query = admin
      .from("transactions")
      .select("*")
      .eq("status", "pending")
      .eq("payment_method", "MITEPAY_QRIS")
      .order("created_at", { ascending: false })
      .limit(50);

    if (merchantRef) query = query.eq("payment_reference", merchantRef);

    const { data: rows } = await query;
    const candidates = rows || [];

    const tx = merchantRef
      ? candidates[0]
      : candidates.find((t) => {
          const meta = (t.payment_metadata as any) || {};
          if (reference && String(meta.reference || "") === reference) return true;
          return Number(meta.total_bayar ?? t.amount ?? 0) === paidAmount;
        });

    if (!tx) {
      console.warn("[mitepay webhook] no matching pending transaction", { merchantRef, reference, paidAmount });
      return json({ matched: false }, 200);
    }

    const meta = (tx.payment_metadata as any) || {};

    if (isPaidStatus(status)) {
      const r = await creditDeposit(admin, tx, paidAmount, "mitepay_webhook");
      console.log("[mitepay webhook] deposit confirmed", tx.payment_reference, r.amount);
      return json({ matched: true, status: "success", credited: r.amount });
    }

    if (isFailedStatus(status)) {
      await admin.from("transactions").update({
        status: "failed",
        payment_metadata: { ...meta, webhook_status: status, webhook_event: event, updated_at: new Date().toISOString() },
      }).eq("id", tx.id).eq("status", "pending");
      return json({ matched: true, status: "failed" });
    }

    return json({ matched: true, status, ignored: true });
  } catch (e) {
    console.error("mitepay-webhook error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
