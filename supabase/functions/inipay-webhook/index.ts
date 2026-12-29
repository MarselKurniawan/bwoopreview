import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { creditDeposit, fetchInipayInvoice, isFailedStatus, isPaidStatus } from "../_shared/inipay.ts";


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

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  // Draft gateway: preserve its implementation, but do not process or credit payments.
  return new Response(JSON.stringify({ error: "Gateway ini masih draf" }), {
    status: 503,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const secret = Deno.env.get("INIPAY_WEBHOOK_SECRET") || "";
  const admin = createClient(supabaseUrl, serviceKey);

  try {
    const raw = await req.text();
    let payload: Record<string, any> = {};
    try {
      payload = JSON.parse(raw || "{}");
    } catch {
      payload = {};
    }

    // Terima beberapa gaya verifikasi: secret polos di header/body, atau HMAC-SHA256 body.
    const headerSecret =
      req.headers.get("x-webhook-secret") ||
      req.headers.get("x-inipay-secret") ||
      req.headers.get("x-callback-token") ||
      (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "") ||
      "";
    const signature = (
      req.headers.get("x-signature") ||
      req.headers.get("x-inipay-signature") ||
      req.headers.get("x-webhook-signature") ||
      ""
    ).replace(/^sha256=/i, "");

    let authorized = false;
    if (secret) {
      if (headerSecret && headerSecret === secret) authorized = true;
      else if (String(payload.secret || "") === secret) authorized = true;
      else if (signature && signature.toLowerCase() === (await hmacHex(secret, raw)).toLowerCase()) authorized = true;
    }

    const d = payload.data ?? payload;
    const externalId = String(d.external_id ?? d.externalId ?? d.reference ?? "").trim();
    const invoiceId = String(d.id ?? d.invoice_id ?? "").trim();
    const paidAmount = Math.trunc(Number(d.unique_amount ?? d.paid_amount ?? d.amount ?? 0));
    let status = String(d.status ?? d.transaction_status ?? "paid").toLowerCase();

    if (!authorized) {
      // Secret/signature style may differ from what IniPay sends. Instead of dropping
      // the notification, verify the invoice straight from IniPay's API before crediting.
      console.warn("[inipay webhook] signature not recognized, verifying via API", {
        headers: [...req.headers.keys()],
        payload_keys: Object.keys(payload),
        externalId,
        invoiceId,
      });

      const apiKey = Deno.env.get("INIPAY_API_KEY") || "";
      if (!apiKey || (!externalId && !invoiceId)) return json({ error: "Unauthorized" }, 401);

      const inv = await fetchInipayInvoice(apiKey, {
        invoiceId: invoiceId || undefined,
        externalId: externalId || undefined,
      });
      if (!inv) return json({ error: "Unauthorized" }, 401);

      status = String(inv.status ?? inv.transaction_status ?? "pending").toLowerCase();
      authorized = true;
    }

    let query = admin
      .from("transactions")
      .select("*")
      .eq("status", "pending")
      .eq("payment_method", "INIPAY_QRIS")
      .order("created_at", { ascending: false })
      .limit(50);

    if (externalId) query = query.eq("payment_reference", externalId);

    const { data: rows } = await query;
    const candidates = rows || [];

    const tx = externalId
      ? candidates[0]
      : candidates.find((t) => {
          const meta = (t.payment_metadata as any) || {};
          if (invoiceId && String(meta.invoice_id || "") === invoiceId) return true;
          return Number(meta.total_bayar ?? t.amount ?? 0) === paidAmount;
        });

    if (!tx) {
      console.warn("[inipay webhook] no matching pending transaction", { externalId, invoiceId, paidAmount });
      return json({ matched: false }, 200);
    }

    const meta = (tx.payment_metadata as any) || {};

    if (isFailedStatus(status)) {
      await admin.from("transactions").update({
        status: "failed",
        payment_metadata: { ...meta, webhook_status: status, updated_at: new Date().toISOString() },
      }).eq("id", tx.id).eq("status", "pending");
      return json({ matched: true, status: "failed" });
    }

    if (!isPaidStatus(status)) {
      return json({ matched: true, status, ignored: true });
    }

    const r = await creditDeposit(admin, tx, paidAmount, "inipay_webhook");

    console.log("[inipay webhook] deposit confirmed", tx.payment_reference, r.amount);
    return json({ matched: true, status: "success", credited: r.amount });

  } catch (e) {
    console.error("inipay-webhook error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
