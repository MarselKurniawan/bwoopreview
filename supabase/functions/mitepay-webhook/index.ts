import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { creditDeposit, fetchMitepayTransaction, isFailedStatus, isPaidStatus, matchesMitepayTransaction } from "../_shared/mitepay.ts";

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
const callbackSchema = z.object({ merchant_reference: z.string().max(200).optional(), reference: z.string().max(200).optional() }).passthrough();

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

    const parsed = callbackSchema.safeParse(payload.data ?? payload);
    if (!parsed.success) return json({ error: "Callback tidak valid" }, 400);
    const d = parsed.data as Record<string, any>;
    const event = String(payload.event ?? req.headers.get("x-mitepay-event") ?? "").toLowerCase();
    const merchantRef = String(d.merchant_reference ?? "").trim();
    const reference = String(d.reference ?? "").trim();
    let paidAmount = Math.trunc(Number(d.total_amount ?? d.amount ?? 0));

    if (!merchantRef && !reference) return json({ error: "Referensi callback wajib" }, 400);

    // The provider API is authoritative even for signed notifications.
    // Never credit from caller-supplied amounts or payment status.
    if (!apiKey || !privateKey) return json({ error: "Pembayaran belum tersedia" }, 503);
    const remote = await fetchMitepayTransaction(apiKey, privateKey, {
      reference: reference || undefined, merchantRef: merchantRef || undefined,
    });
    if (!remote || (merchantRef && String(remote.merchant_reference ?? "") !== merchantRef) || (reference && String(remote.reference ?? "") !== reference)) {
      return json({ error: "Callback tidak terverifikasi" }, 401);
    }
    const status = String(remote.status ?? "pending").toLowerCase();
    paidAmount = Number(remote.total_amount ?? remote.amount ?? 0);

    let query = admin
      .from("transactions")
      .select("*")
      .eq("status", "pending")
      .eq("payment_method", "MITEPAY_QRIS");

    query = merchantRef
      ? query.eq("payment_reference", merchantRef)
      : query.eq("payment_metadata->>reference", reference);

    const { data: tx, error: txError } = await query
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (txError) throw txError;

    if (!tx) {
      console.warn("[mitepay webhook] no matching pending transaction", { merchantRef, reference, paidAmount });
      return json({ matched: false }, 200);
    }

    if (!matchesMitepayTransaction(tx, remote)) return json({ error: "Referensi pembayaran tidak sesuai" }, 409);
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
    return json({ error: "Callback belum dapat diproses" }, 500);
  }
});
