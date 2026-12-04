import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import {
  MERCHANT_ID,
  createEndpoint,
  findChannel,
  formatAmount,
  isSuccess,
  paylabsError,
  paylabsPost,
  corsHeadersLocal,
} from "../_shared/paylabs.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersLocal, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersLocal });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const amount = Math.trunc(Number(body.amount));
    const code = String(body.method || body.channel || "QRIS");

    if (!Number.isFinite(amount) || amount < 10000 || amount > 100000000) {
      return json({ error: "Jumlah tidak valid (min Rp 10.000)" }, 400);
    }

    const channel = findChannel(code);
    if (!channel) return json({ error: `Metode pembayaran ${code} tidak tersedia` }, 400);
    if (amount < channel.min_trx || amount > channel.max_trx) {
      return json(
        {
          error: `Nominal untuk ${channel.name} harus antara Rp ${channel.min_trx.toLocaleString("id-ID")} - Rp ${channel.max_trx.toLocaleString("id-ID")}`,
        },
        400,
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: profile } = await admin
      .from("profiles")
      .select("name, phone, email")
      .eq("user_id", user.id)
      .maybeSingle();

    const phone = String(profile?.phone || body.phone || "")
      .replace(/[^\d]/g, "")
      .slice(0, 20);
    if (channel.needs_phone && !phone) {
      return json({ error: `Nomor HP diperlukan untuk pembayaran ${channel.name}` }, 400);
    }

    const merchantTradeNo = `DEP${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const requestId = crypto.randomUUID().replace(/-/g, "").slice(0, 32);
    const notifyUrl = `${supabaseUrl}/functions/v1/paylabs-notify`;
    const endpoint = createEndpoint(channel.group);

    // Only documented fields per channel — extra/unknown fields make Paylabs
    // reject the request with paramInvalid before it even checks the signature.
    const payload: Record<string, unknown> = {
      requestId,
      merchantId: MERCHANT_ID,
      merchantTradeNo,
      paymentType: channel.code,
      amount: formatAmount(amount),
      notifyUrl,
      productName: "Deposit Saldo",
    };

    if (channel.group === "QRIS") {
      payload.expire = 3600;
    } else if (channel.group === "VA") {
      payload.payer = (profile?.name || "Member").toString().slice(0, 30);
    } else {
      const redirectUrl = String(body.redirect_url || "").slice(0, 200);
      const paymentParams: Record<string, unknown> = {};
      if (redirectUrl) paymentParams.redirectUrl = redirectUrl;
      if (channel.code === "OVOBALANCE" && phone) paymentParams.phoneNumber = phone;
      if (Object.keys(paymentParams).length) payload.paymentParams = paymentParams;
    }

    const resp = await paylabsPost(endpoint, payload);
    if (!resp.ok || !isSuccess(resp.json)) {
      console.error("[Paylabs] create failed", resp.status, JSON.stringify(resp.json));
      return json({ error: paylabsError(resp.json), detail: resp.json }, 502);
    }

    const d = resp.json || {};
    const totalBayar = Number(d.amount || amount);
    const vaNumber = d.vaCode || d.paymentCode || d.virtualAccountNo || null;
    const qrRaw = d.qrCode || d.qrisContent || null;
    const qrImage = d.qrImage || d.qrisUrl || null;
    const paymentUrl =
      d.url ||
      d.paymentUrl ||
      d.redirectUrl ||
      d?.paymentActions?.mobileDeeplinkCheckout ||
      d?.paymentActions?.webRedirectUrl ||
      null;

    const { data: tx, error: txErr } = await admin
      .from("transactions")
      .insert({
        user_id: user.id,
        type: "recharge",
        amount,
        status: "pending",
        description: `Deposit Via ${channel.name}`,
        payment_reference: merchantTradeNo,
        payment_method: channel.code,
        payment_url: qrImage || paymentUrl || null,
        payment_metadata: {
          ...d,
          provider: "paylabs",
          group: channel.group,
          request_id: requestId,
          merchant_trade_no: merchantTradeNo,
          credit_amount: amount,
        },
      })
      .select()
      .single();
    if (txErr) throw txErr;

    return json({
      success: true,
      transaction_id: merchantTradeNo,
      trx_reference: d.platformTradeNo || null,
      channel: channel.name,
      channel_code: channel.code,
      amount,
      total_bayar: totalBayar,
      total_fee: Number(d.totalFee || d.fee || 0),
      expired_at: d.expiredTime || null,
      qris_image: qrImage,
      qris_data: qrRaw,
      payment_url: paymentUrl,
      nomor_va: vaNumber,
      va_number: vaNumber,
      instruction: null,
      raw: d,
      tx_id: tx.id,
    });
  } catch (e) {
    console.error("paylabs create-payment error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
