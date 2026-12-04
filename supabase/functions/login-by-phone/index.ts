import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { phone, password } = await req.json();

    if (!phone || !password) {
      return new Response(
        JSON.stringify({ success: false, error: "Nomor WhatsApp dan password wajib diisi" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);

    // Clean phone number
    const cleanPhone = phone.replace(/[^0-9]/g, "");

    // Strategy 1: Try dummy email login
    const dummyEmail = `${cleanPhone}@wa.investpro.id`;
    console.log("Trying dummy email:", dummyEmail);
    const { data: dummyData, error: dummyError } = await supabaseAuth.auth.signInWithPassword({
      email: dummyEmail,
      password,
    });

    if (!dummyError && dummyData.session) {
      console.log("Login success with dummy email");
      return new Response(
        JSON.stringify({ 
          success: true, 
          session: dummyData.session,
          user: dummyData.user 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    console.log("Dummy email failed:", dummyError?.message);

    // Strategy 2: Look up the profile by phone (service role) to give a precise reason
    const fail = (code: string, error: string) =>
      new Response(JSON.stringify({ success: false, code, error }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    const variants = Array.from(new Set([phone, cleanPhone, cleanPhone.replace(/^62/, "0"), cleanPhone.replace(/^0/, "62")]));
    const { data: profile } = await supabaseAdmin
      .from("profiles").select("id, user_id, email").in("phone", variants).limit(1).maybeSingle();

    if (!profile) return fail("phone_not_found", "Nomor WhatsApp ini belum terdaftar. Silakan daftar dulu.");

    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(profile.user_id ?? profile.id);
    if (!authUser?.user) {
      return fail("account_incomplete", "Akun dengan nomor ini belum aktif (data tidak lengkap). Silakan daftar ulang lewat tombol Daftar.");
    }

    const loginEmail = authUser.user.email || profile.email;
    if (!loginEmail) return fail("account_incomplete", "Akun ini belum punya data login. Hubungi admin.");

    const { data: realData, error: realError } = await supabaseAuth.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (realError) {
      const m = realError.message.toLowerCase();
      if (m.includes("email not confirmed")) return fail("not_confirmed", "Akun belum diverifikasi. Cek email kamu atau hubungi admin.");
      if (m.includes("banned")) return fail("banned", "Akun ini sedang diblokir. Hubungi layanan pelanggan.");
      return fail("wrong_password", "Password salah. Periksa lagi password kamu.");
    }

    console.log("Login success with real email");
    return new Response(
      JSON.stringify({ 
        success: true, 
        session: realData.session,
        user: realData.user 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Login by phone error:", error);
    return new Response(
      JSON.stringify({ error: "Terjadi kesalahan server" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
