import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const requestSchema = z.object({
  userId: z.string().uuid(),
  newPassword: z.string().min(6, "Password minimal 6 karakter").max(128),
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Metode tidak diizinkan" }, 405);

  try {
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "User dan password baru tidak valid." }, 400);
    const { userId, newPassword } = parsed.data;

    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sesi admin diperlukan." }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: { user: caller }, error: callerError } = await supabase.auth.getUser(token);
    if (callerError || !caller) return json({ error: "Sesi admin tidak valid." }, 401);

    const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
      _user_id: caller.id,
      _role: "admin",
    });
    if (roleError || isAdmin !== true) return json({ error: "Forbidden: admin only" }, 403);

    const { error: updateError } = await supabase.auth.admin.updateUserById(userId, { password: newPassword });
    if (updateError) {
      console.error("Admin password reset failed", updateError);
      return json({ error: "Gagal mengubah password" }, 500);
    }

    return json({ success: true, message: "Password berhasil diubah" });
  } catch (error) {
    console.error("Admin reset password error", error);
    return json({ error: "Permintaan tidak valid atau server sedang sibuk." }, 400);
  }
});
