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

const MIN = 50000;
const MAX = 100000000;
const BASE = "https://www.iniaku.my.id";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const apiKey = Deno.env.get("INIPAY_API_KEY");

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: "Unauthorized" }, 401);

    if (!apiKey) return json({ error: "Pembayaran belum dikonfigurasi. Hubungi admin." }, 503);

    const body = await req.json().catch(() => ({}));
    const amount = Math.trunc(Number(body.amount));
    if (!Number.isFinite(amount) || amount < MIN || amount > MAX) {
      return json({ error: `Jumlah tidak valid (min Rp ${MIN.toLocaleString("id-ID")})` }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: settings } = await admin
      .from("qris_settings")
      .select("image_url, merchant_name, note, active")
      .eq("id", true)
      .maybeSingle();

    if (!settings?.active) {
      return json({ error: "Pembayaran QRIS sedang tidak tersedia. Coba lagi nanti." }, 400);
    }

    const { data: profile } = await admin
      .from("profiles").select("name, phone").eq("user_id", user.id).maybeSingle();

    const externalId = `TC${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const res = await fetch(`${BASE}/api/pay/v1/invoices`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        external_id: externalId,
        amount,
        customer_name: profile?.name || profile?.phone || "Member",
        description: "Deposit saldo",
      }),
    });

    const raw = await res.text();
    let payload: Record<string, any> = {};
    try {
      payload = JSON.parse(raw || "{}");
    } catch {
      payload = {};
    }

    if (!res.ok) {
      console.error("[inipay] create invoice failed", res.status, raw.slice(0, 500));
      return json({ error: payload.message || payload.error || "Gagal membuat invoice pembayaran" }, 502);
    }

    const d = payload.data ?? payload;
    const uniqueAmount = Math.trunc(Number(d.unique_amount ?? d.uniqueAmount ?? d.amount ?? amount));
    const invoiceId = String(d.id ?? d.invoice_id ?? d.reference ?? externalId);
    const qrImage = d.qris_image ?? d.qr_url ?? d.qr_image_url ?? settings.image_url ?? "";
    const expiresAt = d.expired_at ?? d.expires_at ?? new Date(Date.now() + 60 * 60 * 1000).toISOString();

    const { data: tx, error: txErr } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        type: "recharge",
        amount,
        status: "pending",
        description: "Deposit via QRIS",
        payment_method: "INIPAY_QRIS",
        payment_reference: externalId,
        payment_metadata: {
          provider: "inipay",
          credit_amount: amount,
          total_bayar: uniqueAmount,
          unique_code: uniqueAmount - amount,
          invoice_id: invoiceId,
          external_id: externalId,
          expires_at: expiresAt,
          merchant_name: settings.merchant_name,
        },
      })
      .select("id")
      .single();

    if (txErr) return json({ error: txErr.message }, 500);

    return json({
      transaction_id: externalId,
      tx_id: tx.id,
      channel: "QRIS",
      amount,
      total_bayar: uniqueAmount,
      unique_code: uniqueAmount - amount,
      qris_image: qrImage,
      merchant_name: settings.merchant_name,
      expired_at: expiresAt,
      instruction: settings.note,
    });
  } catch (e) {
    console.error("inipay-create-invoice error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
