import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { creditDeposit, fetchMitepayTransaction, isFailedStatus, isPaidStatus, matchesMitepayTransaction } from "../_shared/mitepay.ts";

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
const requestSchema = z.object({ tx_id: z.string().uuid() });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  if (req.method !== "POST") return json({ error: "Metode tidak diizinkan" }, 405);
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

    const body = await req.json().catch(() => ({}));
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) return json({ error: "Identitas transaksi tidak valid" }, 400);
    const txId = parsed.data.tx_id;

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: tx } = await admin
      .from("transactions").select("*").eq("id", txId).eq("user_id", user.id).maybeSingle();

    if (!tx || tx.payment_method !== "MITEPAY_QRIS" || !["recharge", "deposit"].includes(tx.type)) return json({ error: "Transaksi tidak ditemukan" }, 404);
    if (tx.status !== "pending") return json({ status: tx.status });

    const meta = (tx.payment_metadata as any) || {};
    if (!apiKey || !privateKey) return json({ status: "pending", checked: false });

    const remote = await fetchMitepayTransaction(apiKey, privateKey, {
      reference: meta.reference ? String(meta.reference) : undefined,
      merchantRef: tx.payment_reference || meta.merchant_reference,
    });
    if (!remote) return json({ status: "pending", checked: false });
    if (!matchesMitepayTransaction(tx, remote)) return json({ error: "Referensi pembayaran tidak sesuai" }, 409);

    const remoteStatus = String(remote.status ?? "pending").toLowerCase();
    const paidAmount = Math.trunc(Number(remote.total_amount ?? remote.amount ?? 0));

    if (isPaidStatus(remoteStatus)) {
      const r = await creditDeposit(admin, tx, paidAmount, "mitepay_status_check");
      return json({ status: "success", credited: r.amount });
    }

    if (isFailedStatus(remoteStatus)) {
      await admin.from("transactions").update({
        status: "failed",
        payment_metadata: { ...meta, remote_status: remoteStatus, updated_at: new Date().toISOString() },
      }).eq("id", tx.id).eq("status", "pending");
      return json({ status: "failed" });
    }

    return json({ status: "pending", checked: true, remote_status: remoteStatus });
  } catch (e) {
    console.error("mitepay-check-status error", e);
    return json({ error: "Pembayaran belum dapat diperiksa" }, 500);
  }
});
