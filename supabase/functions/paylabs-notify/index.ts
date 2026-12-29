import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import {
  verifyNotification,
  paylabsPost,
  queryEndpoint,
  findChannel,
  isSuccess,
  formatAmount,
  MERCHANT_ID,
  type ChannelGroup,
} from "../_shared/paylabs.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
};

const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function classify(status: string): "success" | "failed" | "pending" {
  const s = status.toLowerCase();
  if (s === "02" || s === "2" || s === "success" || s === "paid") return "success";
  if (["09", "9", "08", "8", "failed", "expired", "cancel", "canceled", "cancelled"].includes(s)) return "failed";
  return "pending";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // Draft gateway: preserve its implementation, but do not process or credit payments.
  return new Response(JSON.stringify({ error: "Gateway ini masih draf" }), {
    status: 503,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  try {
    const rawBody = await req.text();
    console.log("[Paylabs] notify body:", rawBody);

    const timestamp = req.headers.get("X-TIMESTAMP") || req.headers.get("x-timestamp") || "";
    const signature = req.headers.get("X-SIGNATURE") || req.headers.get("x-signature") || "";
    const pathname = new URL(req.url).pathname;

    const candidates = [pathname, "/api/webhook/paylabs", "/functions/v1/paylabs-notify", "/paylabs-notify"];
    let verified = false;
    for (const endpoint of candidates) {
      if (await verifyNotification("POST", endpoint, rawBody, timestamp, signature)) {
        verified = true;
        break;
      }
    }
    if (!verified) {
      console.warn("[Paylabs] notify signature not verified, akan konfirmasi via query API");
    }

    const payload = JSON.parse(rawBody || "{}") as Record<string, any>;
    const merchantTradeNo = String(payload.merchantTradeNo || payload.merchantTradeNumber || "");
    if (!merchantTradeNo) return reply({ errCode: "400", errCodeDes: "missing merchantTradeNo" }, 400);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: tx } = await admin
      .from("transactions").select("*")
      .eq("payment_reference", merchantTradeNo).maybeSingle();

    if (!tx) {
      console.warn("[Paylabs] transaction not found:", merchantTradeNo);
      return reply({ errCode: "0", errCodeDes: "ok", merchantId: payload.merchantId, requestId: payload.requestId });
    }

    const ackBody = {
      errCode: "0",
      errCodeDes: "ok",
      merchantId: payload.merchantId,
      requestId: payload.requestId,
      merchantTradeNo,
      platformTradeNo: payload.platformTradeNo,
    };

    if (tx.status === "success" || tx.status === "completed" || tx.status === "failed") {
      return reply(ackBody);
    }

    let result = classify(String(payload.status ?? payload.paymentStatus ?? ""));
    const origMeta = (tx.payment_metadata as Record<string, unknown>) || {};
    const creditAmount = Number(origMeta.credit_amount ?? tx.amount ?? 0);

    // Kalau signature tidak terverifikasi, jangan percaya isi callback:
    // konfirmasi status langsung ke Paylabs lewat query API.
    if (!verified) {
      const group = (origMeta.group as ChannelGroup) || findChannel(String(tx.payment_method || ""))?.group || "QRIS";
      const q = await paylabsPost(queryEndpoint(group), {
        requestId: crypto.randomUUID().replace(/-/g, "").slice(0, 32),
        merchantId: MERCHANT_ID,
        merchantTradeNo,
        paymentType: tx.payment_method || "QRIS",
        amount: formatAmount(Number(tx.amount || 0)),
      });
      if (!q.ok || !isSuccess(q.json)) {
        console.error("[Paylabs] query konfirmasi gagal", JSON.stringify(q.json));
        return reply({ errCode: "401", errCodeDes: "unverified notification" }, 401);
      }
      result = classify(String(q.json.status ?? q.json.paymentStatus ?? ""));
    }

    if (result === "success") {
      if (tx.type === "recharge" || tx.type === "deposit") {
        const { data: profile } = await admin
          .from("profiles").select("balance, total_recharge").eq("user_id", tx.user_id).maybeSingle();
        if (profile) {
          await admin.from("profiles").update({
            balance: Number(profile.balance || 0) + creditAmount,
            total_recharge: Number(profile.total_recharge || 0) + creditAmount,
          }).eq("user_id", tx.user_id);
        }
      }
      await admin.from("transactions").update({
        status: "success",
        payment_metadata: { ...origMeta, provider_callback: payload },
      }).eq("id", tx.id);
    } else if (result === "failed") {
      await admin.from("transactions").update({
        status: "failed",
        payment_metadata: { ...origMeta, provider_callback: payload },
      }).eq("id", tx.id);
    }

    return reply(ackBody);
  } catch (e) {
    console.error("paylabs notify error", e);
    return reply({ errCode: "500", errCodeDes: (e as Error).message }, 500);
  }
});
