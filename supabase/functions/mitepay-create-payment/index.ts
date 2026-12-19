import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { mitepayRequest } from "../_shared/mitepay.ts";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const apiKey = Deno.env.get("MITEPAY_API_KEY") || "";
    const privateKey = Deno.env.get("MITEPAY_PRIVATE_KEY") || "";

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    if (!apiKey || !privateKey) {
      return json({ error: "Pembayaran belum dikonfigurasi. Hubungi admin." }, 503);
    }

    const body = await req.json().catch(() => ({}));
    const amount = Math.trunc(Number(body.amount));
    if (!Number.isFinite(amount) || amount < MIN || amount > MAX) {
      return json({ error: `Jumlah tidak valid (min Rp ${MIN.toLocaleString("id-ID")})` }, 400);
    }
    const method = String(body.payment_method || "qris").trim() || "qris";

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: profile } = await admin
      .from("profiles").select("name, phone, email").eq("user_id", user.id).maybeSingle();

    const merchantRef = `BWOO${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const customerName = profile?.name || profile?.phone || "Member";
    const email = profile?.email || user.email || `${merchantRef.toLowerCase()}@member.local`;

    // Build rawBody once: it must be byte-identical for signing and sending.
    const rawBody = JSON.stringify({
      merchant_reference: merchantRef,
      payment_method: method,
      amount,
      description: "Deposit saldo",
      expiry_seconds: 3600,
      customer: {
        name: customerName,
        email,
        phone: profile?.phone || undefined,
      },
      items: [
        { name: "Deposit saldo", unit_price: amount, quantity: 1, subtotal: amount },
      ],
    });

    const r = await mitepayRequest({
      method: "POST",
      path: "/v1/pg/transactions",
      rawBody,
      apiKey,
      privateKey,
    });

    if (!r.ok || !r.data) {
      const msg = (r.data as any)?.message || (r.data as any)?.error || "Gagal membuat transaksi pembayaran";
      return json({ error: msg }, 502);
    }

    const d = (r.data.data ?? r.data) as Record<string, any>;
    const actions: any[] = Array.isArray(d?.payment?.actions) ? d.payment.actions : [];
    const qrAction = actions.find((a) =>
      String(a?.descriptor || "").toUpperCase().includes("QR") ||
      String(a?.type || "").toUpperCase() === "PRESENT_TO_CUSTOMER"
    );
    const qrString = qrAction?.value ? String(qrAction.value) : "";
    const totalAmount = Math.trunc(Number(d.total_amount ?? amount));
    const reference = String(d.reference ?? merchantRef);

    const { data: tx, error: txErr } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        type: "recharge",
        amount,
        status: "pending",
        description: "Deposit via QRIS",
        payment_method: "MITEPAY_QRIS",
        payment_reference: merchantRef,
        payment_url: d.checkout_url ?? null,
        payment_metadata: {
          provider: "mitepay",
          credit_amount: amount,
          total_bayar: totalAmount,
          total_fee: Number(d.total_fee ?? 0),
          reference,
          merchant_reference: merchantRef,
          payment_method: d.payment_method_slug ?? method,
          qr_string: qrString,
          checkout_url: d.checkout_url ?? null,
          expires_at: d.expired_at ?? null,
        },
      })
      .select("id")
      .single();

    if (txErr) return json({ error: txErr.message }, 500);

    return json({
      transaction_id: merchantRef,
      tx_id: tx.id,
      reference,
      channel: d.payment_method_name ?? "QRIS",
      amount,
      total_bayar: totalAmount,
      total_fee: Number(d.total_fee ?? 0),
      qr_string: qrString,
      checkout_url: d.checkout_url ?? null,
      merchant_name: d.merchant_name ?? "Mitepay",
      expired_at: d.expired_at ?? null,
      instruction:
        "Scan QRIS di aplikasi e-wallet atau m-banking, lalu bayar sesuai nominal yang tertera. Saldo masuk otomatis setelah pembayaran terverifikasi.",
    });
  } catch (e) {
    console.error("mitepay-create-payment error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
