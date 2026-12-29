import { z } from "npm:zod@3";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
const requestSchema = z.object({ phone: z.string().regex(/^[0-9+]{9,20}$/), password: z.string().min(6).max(128) });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  try {
    // Verify identity and role before looking up or changing any account.
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return new Response(JSON.stringify({ error: "Sesi admin diperlukan" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const callerClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user: caller }, error: authError } = await callerClient.auth.getUser();
    if (authError || !caller) return new Response(JSON.stringify({ error: "Sesi tidak valid" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const { data: allowed, error: roleError } = await callerClient.rpc("has_role", { _user_id: caller.id, _role: "admin" });
    if (roleError || allowed !== true) return new Response(JSON.stringify({ error: "Hanya admin" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return new Response(JSON.stringify({ error: "Nomor atau password tidak valid" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const { phone, password } = parsed.data;
    const cleanPhone = String(phone).replace(/[^0-9]/g, "");
    const email = `${cleanPhone}@wa.investpro.id`;

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Try create user
    let userId: string | null = null;
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { phone: cleanPhone, name: cleanPhone },
    });

    if (createErr) {
      // Maybe user exists - find it
      const { data: list } = await admin.auth.admin.listUsers();
      const existing = list?.users?.find((u: any) => u.email === email);
      if (!existing) throw createErr;
      userId = existing.id;
      // Update password
      await admin.auth.admin.updateUserById(userId, { password });
    } else {
      userId = created.user!.id;
    }

    // Assign admin role
    await admin.from("user_roles").upsert({ user_id: userId, role: "admin" });

    return new Response(JSON.stringify({ success: true, user_id: userId, email }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
