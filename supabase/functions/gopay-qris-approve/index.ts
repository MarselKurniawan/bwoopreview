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

/** Approve manual deposit (admin) — tandai sukses + tambah saldo user. */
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

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: roleRow } = await admin
      .from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
    if (!roleRow) return json({ error: "Hanya admin yang boleh menyetujui deposit" }, 403);

    const body = await req.json().catch(() => ({}));
    const txId = String(body.transaction_id || body.tx_id || "");
    if (!txId) return json({ error: "transaction_id wajib diisi" }, 400);

    const { data: tx } = await admin.from("transactions").select("*").eq("id", txId).maybeSingle();
    if (!tx) return json({ error: "Transaksi tidak ditemukan" }, 404);
    if (!["recharge", "deposit"].includes(String(tx.type))) {
      return json({ error: "Bukan transaksi deposit" }, 400);
    }
    if (tx.status !== "pending") return json({ error: "Transaksi sudah diproses" }, 400);

    const meta = (tx.payment_metadata as any) || {};
    const creditAmount = Number(meta.credit_amount ?? tx.amount ?? 0);

    const { data: profile } = await admin
      .from("profiles").select("balance, total_recharge").eq("user_id", tx.user_id).maybeSingle();
    if (!profile) return json({ error: "Profil user tidak ditemukan" }, 404);

    await admin.from("profiles").update({
      balance: Number(profile.balance || 0) + creditAmount,
      total_recharge: Number(profile.total_recharge || 0) + creditAmount,
    }).eq("user_id", tx.user_id);

    await admin.from("transactions").update({
      status: "success",
      payment_metadata: { ...meta, confirmed_by: "admin", confirmed_at: new Date().toISOString(), confirmed_admin: user.id },
    }).eq("id", tx.id);

    return json({ success: true, credited: creditAmount });
  } catch (e) {
    console.error("gopay-qris-approve error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
