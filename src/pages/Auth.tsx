import { normalizeNationalPhone, generateVerificationCode, matchesVerification } from "@/lib/authVerification";
import { accountPasswordSchema } from "@/lib/passwordRules";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import LiveClock from "@/components/LiveClock";
import ForgotPasswordFlow from "@/components/ForgotPasswordFlow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { userFriendlyError } from "@/lib/utils";
import {
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Gift,
  Loader2,
  Lock,
  Phone,
  ShieldCheck,
  TrendingUp,
  Users,
} from "@/lib/icons";
import { z } from "zod";
import brandLogo from "@/assets/bwoo-logo-blue.png.asset.json";
import authHero from "@/assets/bwoo-exhibition-booth.png.asset.json";

const phoneSchema = z
  .string()
  .min(9, "Nomor WhatsApp minimal 9 digit tanpa kode negara")
  .regex(/^[0-9+]+$/, "Format nomor tidak valid");
const passwordSchema = accountPasswordSchema;
const registerPasswordSchema = accountPasswordSchema;

type AuthView = "login" | "register";

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, loading, signIn, signUp } = useAuth();
  const [view, setView] = useState<AuthView>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState((searchParams.get("ref") || "").toUpperCase());
  const [verificationCode, setVerificationCode] = useState(generateVerificationCode);
  const [verificationInput, setVerificationInput] = useState("");
  const refreshVerification = () => {
    setVerificationCode(generateVerificationCode());
    setVerificationInput("");
  };
  const lockedReferral = !!searchParams.get("ref");

  useEffect(() => {
    if (!loading && user) navigate("/home");
  }, [loading, user, navigate]);

  const switchView = (nextView: AuthView) => {
    setView(nextView);
    setShowForgotPassword(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      phoneSchema.parse(loginPhone);
      passwordSchema.parse(loginPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const isPhoneError = error.errors.some((issue) => issue.path.length === 0) && !loginPhone;
        toast({
          title: isPhoneError || loginPhone.length < 9 ? "Nomor Tidak Valid" : "Password Tidak Valid",
          description: error.errors[0].message,
          variant: "destructive",
        });
        return;
      }
    }

    setIsLoading(true);
    try {
      const { error } = await signIn(loginPhone, loginPassword);
      if (error) {
        const friendly = userFriendlyError(error, "Login");
        toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
        return;
      }
      toast({ title: "Login Berhasil", description: "Selamat datang kembali di BWOO." });
      navigate("/home");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      phoneSchema.parse(registerPhone);
      registerPasswordSchema.parse(registerPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({ title: "Data Pendaftaran Tidak Valid", description: error.errors[0].message, variant: "destructive" });
        return;
      }
    }

    if (registerPassword !== registerConfirmPassword) {
      toast({
        title: "Konfirmasi Password Berbeda",
        description: "Ulangi password yang sama pada kolom konfirmasi.",
        variant: "destructive",
      });
      return;
    }

    if (!matchesVerification(verificationInput, verificationCode)) {
      toast({
        title: "Kode Verifikasi Salah",
        description: "Masukkan empat karakter yang ditampilkan. Kode baru dapat dimuat ulang.",
        variant: "destructive",
      });
      refreshVerification();
      return;
    }

    const refCode = referralCode.trim().toUpperCase();
    if (!refCode) {
      toast({
        title: "Kode Undangan Wajib",
        description: "Pendaftaran hanya bisa dengan kode undangan dari member lain.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const { data: isValid, error: refError } = await supabase.rpc("validate_referral_code", { _code: refCode });
    if (refError || !isValid) {
      setIsLoading(false);
      toast({
        title: "Kode Undangan Tidak Valid",
        description: "Kode undangan tidak ditemukan. Periksa kembali kodenya.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await signUp(registerPhone, registerPassword, registerPhone, refCode);
      if (error) {
        const friendly = userFriendlyError(error, "Registrasi");
        toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
        return;
      }
      toast({ title: "Registrasi Berhasil", description: "Akun Anda telah dibuat. Selamat bergabung!" });
      navigate("/home");
    } catch (err) {
      const friendly = userFriendlyError(err, "Registrasi");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary text-xs">Memuat...</div>
      </div>
    );
  }

  const pageTitle = showForgotPassword ? "Pulihkan akun" : view === "login" ? "Masuk" : "Daftar akun";
  const pageDescription = showForgotPassword
    ? "Ikuti langkah berikut untuk mengatur ulang password."
    : view === "login"
      ? "Masuk untuk memantau produk dan pendapatan Anda."
      : "Bergabung dengan BWOO dan mulai perjalanan baru.";

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <img src={authHero.url} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-b from-primary/75 via-background/35 to-background" />
      <div className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-r from-background/75 via-background/20 to-transparent" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-5 sm:justify-center">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-card/60 bg-card/80 px-3 py-2 shadow-card backdrop-blur-md">
            <img src={brandLogo.url} alt="BWOO" className="h-7 w-28 object-contain" />
            <div>
              <p className="font-heading text-[15px] tracking-[0.08em] text-foreground">BWOO</p>
              <p className="text-[8px] tracking-[0.18em] text-primary">INNOVATE · AUTOMATE · GROW</p>
            </div>
          </div>
          <LiveClock className="!bg-card/80 text-primary shadow-card backdrop-blur-md" />
        </div>

        <section className="flex min-h-[170px] flex-col justify-end pb-4 pt-6">
          {view === "register" && !showForgotPassword && (
            <button
              type="button"
              onClick={() => switchView("login")}
              className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl border border-card/70 bg-card/80 text-primary shadow-card backdrop-blur-md"
              aria-label="Kembali ke halaman masuk"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          {view === "login" && !showForgotPassword && <p className="text-xs text-muted-foreground">Selamat datang</p>}
          <h1 className="mt-1 font-heading text-xl leading-tight text-foreground sm:text-2xl">{pageTitle}</h1>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">{pageDescription}</p>
        </section>

        <section className="rounded-[2rem] border border-card/80 bg-card/90 p-4 shadow-elegant backdrop-blur-xl sm:p-5">
          {showForgotPassword ? (
            <ForgotPasswordFlow onBack={() => setShowForgotPassword(false)} />
          ) : view === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="login-phone" className="text-[11px] font-semibold text-foreground">
                  Ponsel
                </Label>
                <div className="mt-2 flex h-11 items-center rounded-xl border border-border bg-card p-1.5 focus-within:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Phone className="h-4 w-4" />
                  </span>
                  <span className="ml-2 shrink-0 border-r border-border px-2 text-xs font-semibold text-foreground">
                    +62
                  </span>
                  <Input
                    id="login-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="8123456789"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(normalizeNationalPhone(e.target.value))}
                    required
                    className="h-8 border-0 bg-transparent px-3 text-xs shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="login-password" className="text-[11px] font-semibold text-foreground">
                  Kata sandi
                </Label>
                <div className="mt-2 flex h-11 items-center rounded-xl border border-border bg-card p-1.5 focus-within:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Lock className="h-4 w-4" />
                  </span>
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    className="h-8 border-0 bg-transparent px-3 text-xs shadow-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-muted-foreground"
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-1">
                <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Akses aman
                </span>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-xs font-semibold text-primary"
                >
                  Lupa kata sandi?
                </button>
              </div>

              <Button
                type="submit"
                className="h-11 w-full rounded-full bg-hero text-xs font-bold text-primary-foreground shadow-glow"
                disabled={isLoading}
              >
                <span className="flex-1">{isLoading ? "Memproses..." : "Masuk"}</span>
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground/15">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                atau
                <span className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                onClick={() => switchView("register")}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-primary/30 bg-card text-xs text-foreground"
              >
                Belum punya akun? <span className="font-bold text-primary">Daftar</span>
                <ArrowRight className="h-4 w-4 text-primary" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="register-phone" className="text-[11px] font-semibold text-foreground">
                  Nomor ponsel
                </Label>
                <div className="mt-2 flex items-center rounded-xl border border-border bg-card p-1.5 focus-within:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Phone className="h-4 w-4" />
                  </span>
                  <span className="ml-2 shrink-0 border-r border-border px-2 text-xs font-semibold text-foreground">
                    +62
                  </span>
                  <Input
                    id="register-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="8123456789"
                    value={registerPhone}
                    onChange={(e) => setRegisterPhone(normalizeNationalPhone(e.target.value))}
                    required
                    className="h-8 border-0 bg-transparent px-3 text-xs shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="register-password" className="text-[11px] font-semibold text-foreground">
                  Kata sandi
                </Label>
                <div className="mt-2 flex items-center rounded-xl border border-border bg-card p-1.5 focus-within:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Lock className="h-4 w-4" />
                  </span>
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter, angka saja boleh"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    required
                    className="h-8 border-0 bg-transparent px-3 text-xs shadow-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-muted-foreground"
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="register-confirm-password" className="text-[11px] font-semibold text-foreground">
                  Konfirmasi kata sandi
                </Label>
                <div className="mt-2 flex items-center rounded-xl border border-border bg-card p-1.5 focus-within:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Lock className="h-4 w-4" />
                  </span>
                  <Input
                    id="register-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi"
                    value={registerConfirmPassword}
                    onChange={(e) => setRegisterConfirmPassword(e.target.value)}
                    required
                    className="h-8 border-0 bg-transparent px-3 text-xs shadow-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-muted-foreground"
                    aria-label={
                      showConfirmPassword ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"
                    }
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="verification-code" className="text-[11px] font-semibold text-foreground">
                  Kode verifikasi
                </Label>
                <div className="mt-2 flex items-center gap-2">
                  <Input
                    id="verification-code"
                    value={verificationInput}
                    onChange={(e) => setVerificationInput(e.target.value.toUpperCase().slice(0, 4))}
                    placeholder="4 karakter"
                    autoComplete="off"
                    required
                    maxLength={4}
                    className="h-9 min-w-0 text-xs uppercase"
                  />
                  <span
                    data-testid="verification-challenge"
                    className="verification-challenge shrink-0 rounded-xl px-3 py-2 font-mono text-base font-bold italic tracking-[0.25em] text-primary"
                    aria-label={`Kode verifikasi: ${verificationCode}`}
                  >
                    {verificationCode}
                  </span>
                  <button
                    type="button"
                    onClick={refreshVerification}
                    aria-label="Muat ulang kode verifikasi"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-secondary/60 p-3">
                <Label htmlFor="referral-code" className="text-[11px] font-semibold text-foreground">
                  Kode undangan
                </Label>
                <div className="mt-2 flex items-center rounded-xl border border-border bg-card p-1.5 focus-within:border-primary">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Gift className="h-4 w-4" />
                  </span>
                  <Input
                    id="referral-code"
                    type="text"
                    required
                    readOnly={lockedReferral}
                    placeholder="Masukkan kode undangan"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    className={`h-8 border-0 bg-transparent px-3 text-xs shadow-none focus-visible:ring-0 ${lockedReferral ? "cursor-not-allowed opacity-80" : ""}`}
                  />
                </div>
                {lockedReferral && (
                  <p className="mt-2 text-[10px] text-primary">Kode dari tautan undangan tidak dapat diubah.</p>
                )}
              </div>

              <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
                Dengan mendaftar, Anda menyetujui{" "}
                <a href="/terms-of-service" className="font-semibold text-primary">
                  Syarat Layanan
                </a>{" "}
                dan{" "}
                <a href="/privacy-policy" className="font-semibold text-primary">
                  Kebijakan Privasi
                </a>
                .
              </p>
              <Button
                type="submit"
                className="h-11 w-full rounded-full bg-hero text-xs font-bold text-primary-foreground shadow-glow"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    Daftar
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
              <button
                type="button"
                onClick={() => switchView("login")}
                className="w-full py-2 text-center text-xs text-muted-foreground"
              >
                Sudah punya akun? <span className="font-bold text-primary">Masuk</span>
              </button>
            </form>
          )}
        </section>

        {!showForgotPassword && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { icon: ShieldCheck, label: "Aman & terpercaya" },
              { icon: TrendingUp, label: "Pantau pendapatan" },
              { icon: Users, label: "Mitra terhubung" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-card/70 bg-card/75 p-3 shadow-card backdrop-blur-md"
              >
                <item.icon className="h-4 w-4 text-primary" />
                <p className="mt-2 text-[10px] font-semibold leading-snug text-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 text-center text-[10px] text-muted-foreground">
          <a href="/about" className="hover:text-primary">
            Tentang
          </a>
          <span className="mx-2">·</span>
          <a href="/contact" className="hover:text-primary">
            Kontak
          </a>
          <span className="mx-2">·</span>
          <a href="/privacy-policy" className="hover:text-primary">
            Privasi
          </a>
        </div>
      </div>
    </div>
  );
};

export default Auth;
