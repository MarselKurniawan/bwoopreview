import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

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

/** Ambil nominal dari payload bebas: {amount} / {total} / teks "Rp 50.123". */
function extractAmount(payload: Record<string, unknown>, raw: string): number {
  const direct = payload.amount ?? payload.total ?? payload.total_bayar ?? payload.nominal;
  if (direct !== undefined && direct !== null) {
    const n = Number(String(direct).replace(/[^\d]/g, ""));
    if (Number.isFinite(n) && n > 0) return n;
  }
  const text = String(payload.message ?? payload.text ?? payload.body ?? raw ?? "");
  const match = text.match(/rp\.?\s*([\d.,]{4,})/i) || text.match(/([\d.,]{5,})/);
  if (match) {
    const n = Number(match[1].replace(/[^\d]/g, ""));
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  try {
    const url = new URL(req.url);
    const token =
      req.headers.get("x-webhook-token") ||
      req.headers.get("X-Webhook-Token") ||
      url.searchParams.get("token") ||
      "";

    const { data: hook } = await admin
      .from("qris_webhook").select("token").eq("id", true).maybeSingle();

    if (!hook?.token || token !== hook.token) {
      console.warn("[QRIS webhook] token invalid");
      return json({ error: "Unauthorized" }, 401);
    }

    const raw = await req.text();
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(raw || "{}");
    } catch {
      payload = {};
    }

    const reference = String(payload.reference ?? payload.transaction_id ?? "").trim();
    const paidAmount = extractAmount(payload, raw);

    if (!reference && !paidAmount) {
      return json({ error: "Payload tidak mengandung nominal atau reference" }, 400);
    }

    let query = admin
      .from("transactions")
      .select("*")
      .eq("status", "pending")
      .eq("payment_method", "GOPAY_QRIS")
      .order("created_at", { ascending: false })
      .limit(50);

    if (reference) query = query.eq("payment_reference", reference);

    const { data: rows } = await query;
    const candidates = rows || [];

    const tx = reference
      ? candidates[0]
      : candidates.find((t) => {
          const meta = (t.payment_metadata as any) || {};
          const expected = Number(meta.total_bayar ?? t.amount ?? 0);
          const expiresAt = meta.expires_at ? new Date(meta.expires_at).getTime() : Infinity;
          return expected === paidAmount && expiresAt > Date.now();
        });

    if (!tx) {
      console.warn("[QRIS webhook] tidak ada transaksi cocok", { reference, paidAmount });
      return json({ matched: false, message: "Tidak ada deposit pending yang cocok" }, 200);
    }

    const meta = (tx.payment_metadata as any) || {};
    const creditAmount = Number(meta.credit_amount ?? tx.amount ?? 0);

    const { data: profile } = await admin
      .from("profiles").select("balance, total_recharge").eq("user_id", tx.user_id).maybeSingle();

    if (profile) {
      await admin.from("profiles").update({
        balance: Number(profile.balance || 0) + creditAmount,
        total_recharge: Number(profile.total_recharge || 0) + creditAmount,
      }).eq("user_id", tx.user_id);
    }

    await admin.from("transactions").update({
      status: "success",
      payment_metadata: { ...meta, paid_amount: paidAmount, confirmed_by: "webhook", confirmed_at: new Date().toISOString() },
    }).eq("id", tx.id);

    console.log("[QRIS webhook] deposit dikonfirmasi", tx.payment_reference, creditAmount);
    return json({ matched: true, transaction_id: tx.payment_reference, credited: creditAmount });
  } catch (e) {
    console.error("gopay-qris-webhook error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
