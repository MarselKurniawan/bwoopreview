import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { MERCHANT_ID, formatAmount, isSuccess, paylabsError, paylabsPost, corsHeadersLocal } from "../_shared/paylabs.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersLocal, "Content-Type": "application/json" },
  });

/**
 * Payout / disbursement Paylabs (dipanggil HANYA setelah admin approve di panel).
 * Endpoint bisa dioverride lewat secret PAYLABS_PAYOUT_ENDPOINT.
 */
const PAYOUT_ENDPOINT = (Deno.env.get("PAYLABS_PAYOUT_ENDPOINT") || "/payment/v2/disbursement/create").trim();

/** Normalisasi kode bank/e-wallet ke format Paylabs. */
const BANK_MAP: Record<string, string> = {
  BCA: "BCA", BRI: "BRI", BNI: "BNI", MANDIRI: "MANDIRI", PERMATA: "PERMATA",
  CIMB: "CIMB", DANAMON: "DANAMON", BSI: "BSI", BTN: "BTN", MAYBANK: "MAYBANK",
  SINARMAS: "SINARMAS", MEGA: "MEGA", BJB: "BJB", OCBC: "OCBC", PANIN: "PANIN",
  SEABANK: "SEABANK", JAGO: "JAGO", BLU: "BLU", NEO: "NEOCOMMERCE", ALLOBANK: "ALLOBANK",
  DANA: "DANA", OVO: "OVO", GOPAY: "GOPAY", SHOPEEPAY: "SHOPEEPAY", LINKAJA: "LINKAJA",
};

function normalizeBank(raw: string): string {
  const key = String(raw || "").toUpperCase().replace(/[^A-Z]/g, "");
  return BANK_MAP[key] || key;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersLocal });

  // Preserve the draft payout implementation; it must not bypass verified withdrawal decisions.
  return json({ error: "Gateway ini masih draf" }, 503);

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

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) return json({ error: "Hanya admin yang bisa memproses payout" }, 403);

    const body = await req.json().catch(() => ({}));
    const transactionId = String(body.transaction_id || "");
    if (!transactionId) return json({ error: "transaction_id wajib" }, 400);

    const { data: tx } = await admin
      .from("transactions").select("*").eq("id", transactionId).maybeSingle();
    if (!tx) return json({ error: "Transaksi tidak ditemukan" }, 404);
    if (!["withdraw", "withdrawal"].includes(String(tx.type))) {
      return json({ error: "Bukan transaksi penarikan" }, 400);
    }
    if (tx.status !== "pending") return json({ error: `Status transaksi sudah ${tx.status}` }, 409);

    const meta = (tx.payment_metadata as Record<string, any>) || {};
    const bankCode = normalizeBank(meta.bank_code || meta.bank_label || "");
    const accountNo = String(meta.account_number || "");
    const accountName = String(meta.account_name || "");
    if (!bankCode || !accountNo || !accountName) {
      return json({ error: "Data rekening tidak lengkap. Tolak transaksi & minta user ajukan ulang." }, 400);
    }

    const merchantTradeNo = `WD${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const requestId = crypto.randomUUID().replace(/-/g, "").slice(0, 32);

    const resp = await paylabsPost(PAYOUT_ENDPOINT, {
      requestId,
      merchantId: MERCHANT_ID,
      merchantTradeNo,
      amount: formatAmount(Number(tx.amount || 0)),
      bankCode,
      accountNo,
      accountName,
      notifyUrl: `${supabaseUrl}/functions/v1/paylabs-notify`,
      notes: "Penarikan saldo member",
    });

    if (!resp.ok || !isSuccess(resp.json)) {
      console.error("[Paylabs] payout failed", resp.status, JSON.stringify(resp.json));
      await admin.from("transactions").update({
        payment_method: "paylabs_payout",
        payment_metadata: { ...meta, provider: "paylabs", payout_error: resp.json },
      }).eq("id", tx.id);
      return json({ error: paylabsError(resp.json), detail: resp.json }, 502);
    }

    // Payout diterima Paylabs → tandai sukses & catat total penarikan user.
    await admin.from("transactions").update({
      status: "success",
      payment_reference: merchantTradeNo,
      payment_method: "paylabs_payout",
      payment_metadata: { ...meta, provider: "paylabs", payout_response: resp.json, payout_at: new Date().toISOString() },
    }).eq("id", tx.id);

    // total_withdraw is maintained by the DB trigger (sync_profile_totals)

    return json({ success: true, merchant_trade_no: merchantTradeNo, raw: resp.json });
  } catch (e) {
    console.error("paylabs payout error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
