import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { creditDeposit, fetchInipayInvoice, isFailedStatus, isPaidStatus } from "../_shared/inipay.ts";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const apiKey = Deno.env.get("INIPAY_API_KEY") || "";

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const txId = String(body.tx_id || "").trim();
    if (!txId) return json({ error: "tx_id wajib" }, 400);

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: tx } = await admin
      .from("transactions").select("*").eq("id", txId).eq("user_id", user.id).maybeSingle();

    if (!tx) return json({ error: "Transaksi tidak ditemukan" }, 404);
    if (tx.status !== "pending") return json({ status: tx.status });

    const meta = (tx.payment_metadata as any) || {};

    if (!apiKey) return json({ status: "pending", checked: false });

    const inv = await fetchInipayInvoice(apiKey, {
      invoiceId: meta.invoice_id ? String(meta.invoice_id) : undefined,
      externalId: tx.payment_reference || meta.external_id,
    });

    if (!inv) return json({ status: "pending", checked: false });

    const remoteStatus = String(inv.status ?? inv.transaction_status ?? "pending").toLowerCase();
    const paidAmount = Math.trunc(Number(inv.unique_amount ?? inv.paid_amount ?? inv.amount ?? 0));

    if (isPaidStatus(remoteStatus)) {
      const r = await creditDeposit(admin, tx, paidAmount, "inipay_status_check");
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
    console.error("inipay-check-status error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
