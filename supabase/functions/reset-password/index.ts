import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { phoneVariants } from "../_shared/phone.ts";
import {
  isValidPasswordResetCode,
  MAX_PASSWORD_RESET_OTP_ATTEMPTS,
  registerOtpFailure,
} from "../_shared/passwordReset.ts";

const requestSchema = z.object({
  phone: z.string().trim().min(9).max(20).regex(/^[0-9+]+$/, "Format nomor tidak valid"),
  code: z.string().trim().refine(isValidPasswordResetCode, "Kode OTP harus 6 digit"),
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
    if (!parsed.success) {
      return json({ error: "Data reset tidak valid. Periksa nomor, kode OTP 6 digit, dan password baru." }, 400);
    }
    const { phone, code, newPassword } = parsed.data;
    const variants = phoneVariants(phone);
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: otpRecord, error: otpError } = await supabase
      .from("otp_codes")
      .select("id, code, attempts")
      .in("phone", variants)
      .eq("is_verified", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpError) {
      console.error("Password reset OTP lookup failed", otpError);
      return json({ error: "Reset password belum dapat diproses. Coba lagi." }, 500);
    }
    if (!otpRecord) {
      return json({ error: "Kode OTP salah atau sudah kedaluwarsa. Minta kode baru atau hubungi admin." }, 400);
    }

    const currentAttempts = Number(otpRecord.attempts || 0);
    if (currentAttempts >= MAX_PASSWORD_RESET_OTP_ATTEMPTS) {
      return json({ error: "Kode OTP sudah terkunci. Minta kode baru atau hubungi admin." }, 429);
    }

    if (otpRecord.code !== code) {
      const failure = registerOtpFailure(currentAttempts);
      const { error: attemptError } = await supabase
        .from("otp_codes")
        .update({ attempts: failure.attempts, is_verified: failure.exhausted })
        .eq("id", otpRecord.id)
        .eq("is_verified", false)
        .eq("attempts", currentAttempts);
      if (attemptError) console.error("Password reset OTP attempt update failed", attemptError);
      return json({
        error: failure.exhausted
          ? "Kode OTP sudah terkunci setelah terlalu banyak percobaan. Minta kode baru atau hubungi admin."
          : "Kode OTP salah. Periksa kembali kode yang dikirim ke WhatsApp.",
      }, failure.exhausted ? 429 : 400);
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("user_id")
      .in("phone", variants)
      .limit(1)
      .maybeSingle();
    if (profileError) {
      console.error("Password reset profile lookup failed", profileError);
      return json({ error: "Reset password belum dapat diproses. Coba lagi." }, 500);
    }
    if (!profile) return json({ error: "Kode OTP tidak dapat digunakan. Hubungi admin." }, 400);

    // Consume the code once before changing the password; a replay cannot use it again.
    const { data: consumed, error: consumeError } = await supabase
      .from("otp_codes")
      .update({ is_verified: true })
      .eq("id", otpRecord.id)
      .eq("is_verified", false)
      .eq("attempts", currentAttempts)
      .select("id")
      .maybeSingle();
    if (consumeError || !consumed) {
      return json({ error: "Kode OTP sudah digunakan. Minta kode baru atau hubungi admin." }, 409);
    }

    const { error: updateError } = await supabase.auth.admin.updateUserById(
      profile.user_id,
      { password: newPassword },
    );
    if (updateError) {
      console.error("Password reset update failed", updateError);
      return json({ error: "Password belum berhasil diubah. Hubungi admin." }, 500);
    }

    return json({ success: true, message: "Password berhasil diubah" });
  } catch (error) {
    console.error("Reset password error", error);
    return json({ error: "Data reset tidak valid atau server sedang sibuk." }, 400);
  }
});
