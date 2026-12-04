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
const EXPIRY_MINUTES = 60;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const amount = Math.trunc(Number(body.amount));
    if (!Number.isFinite(amount) || amount < MIN || amount > MAX) {
      return json({ error: `Jumlah tidak valid (min Rp ${MIN.toLocaleString("id-ID")})` }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: settings } = await admin
      .from("qris_settings")
      .select("image_url, merchant_name, note, unique_code, active")
      .eq("id", true)
      .maybeSingle();

    if (!settings?.active || !settings?.image_url) {
      return json({ error: "Pembayaran QRIS sedang tidak tersedia. Coba lagi nanti." }, 400);
    }

    // Nominal unik supaya pencocokan otomatis akurat: amount + kode 3 digit.
    let uniqueCode = 0;
    let totalBayar = amount;
    if (settings.unique_code) {
      const { data: openTx } = await admin
        .from("transactions")
        .select("payment_metadata")
        .eq("status", "pending")
        .eq("payment_method", "GOPAY_QRIS");
      const taken = new Set(
        (openTx || []).map((t) => Number((t.payment_metadata as any)?.total_bayar || 0)),
      );
      for (let i = 0; i < 900; i++) {
        const code = 1 + Math.floor(Math.random() * 899);
        if (!taken.has(amount + code)) {
          uniqueCode = code;
          totalBayar = amount + code;
          break;
        }
      }
      if (!uniqueCode) {
        return json({ error: "Sistem sedang sibuk, coba lagi beberapa saat." }, 429);
      }
    }

    const reference = `GQ${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000).toISOString();

    const { data: tx, error: txErr } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        type: "recharge",
        amount,
        status: "pending",
        description: `Deposit via QRIS ${settings.merchant_name || "GoPay Merchant"}`,
        payment_method: "GOPAY_QRIS",
        payment_reference: reference,
        payment_metadata: {
          credit_amount: amount,
          total_bayar: totalBayar,
          unique_code: uniqueCode,
          expires_at: expiresAt,
          merchant_name: settings.merchant_name,
        },
      })
      .select("id")
      .single();

    if (txErr) return json({ error: txErr.message }, 500);

    return json({
      transaction_id: reference,
      tx_id: tx.id,
      channel: "QRIS",
      amount,
      total_bayar: totalBayar,
      unique_code: uniqueCode,
      qris_image: settings.image_url,
      merchant_name: settings.merchant_name,
      expired_at: expiresAt,
      instruction: settings.note,
    });
  } catch (e) {
    console.error("gopay-qris-create error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
