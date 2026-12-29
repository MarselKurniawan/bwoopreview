import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import {
  MERCHANT_ID,
  findChannel,
  isSuccess,
  paylabsError,
  paylabsPost,
  queryEndpoint,
  formatAmount,
  corsHeadersLocal,
  type ChannelGroup,
} from "../_shared/paylabs.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersLocal, "Content-Type": "application/json" },
  });

function classify(status: string): "success" | "failed" | "pending" {
  const s = status.toLowerCase();
  if (s === "02" || s === "2" || s === "success" || s === "paid") return "success";
  if (["09", "9", "08", "8", "failed", "expired", "cancel", "canceled", "cancelled"].includes(s)) return "failed";
  return "pending";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersLocal });

  // Draft gateway: preserve its implementation, but do not process or credit payments.
  return new Response(JSON.stringify({ error: "Gateway ini masih draf" }), {
    status: 503,
    headers: { ...corsHeadersLocal, "Content-Type": "application/json" },
  });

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
    const merchantTradeNo = String(body.transaction_id || body.merchantTradeNo || "");
    if (!merchantTradeNo) return json({ error: "transaction_id wajib" }, 400);

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: tx } = await admin
      .from("transactions").select("*")
      .eq("payment_reference", merchantTradeNo)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!tx) return json({ error: "Transaksi tidak ditemukan" }, 404);

    if (tx.status === "success" || tx.status === "completed") return json({ status: "success" });
    if (tx.status === "failed") return json({ status: "failed" });

    const meta = (tx.payment_metadata as Record<string, any>) || {};
    const channel = findChannel(String(tx.payment_method || ""));
    const group: ChannelGroup = (meta.group as ChannelGroup) || channel?.group || "QRIS";

    const resp = await paylabsPost(queryEndpoint(group), {
      requestId: crypto.randomUUID().replace(/-/g, "").slice(0, 32),
      merchantId: MERCHANT_ID,
      merchantTradeNo,
      paymentType: tx.payment_method || channel?.code || "QRIS",
      amount: formatAmount(Number(tx.amount || 0)),
    });

    if (!resp.ok || !isSuccess(resp.json)) {
      return json({ error: paylabsError(resp.json), detail: resp.json }, 502);
    }

    const d = resp.json || {};
    const result = classify(String(d.status ?? d.paymentStatus ?? ""));
    const creditAmount = Number(meta.credit_amount ?? tx.amount ?? 0);

    if (result === "success") {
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
        payment_metadata: { ...meta, provider_query: d },
      }).eq("id", tx.id);
    } else if (result === "failed") {
      await admin.from("transactions").update({
        status: "failed",
        payment_metadata: { ...meta, provider_query: d },
      }).eq("id", tx.id);
    }

    return json({ status: result, raw: d });
  } catch (e) {
    console.error("paylabs check-status error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
