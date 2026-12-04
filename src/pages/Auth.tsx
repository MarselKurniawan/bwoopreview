import LiveClock from "@/components/LiveClock";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { userFriendlyError } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Eye, EyeOff, Phone, Lock, Loader2, Leaf, Gift } from "lucide-react";
import { z } from "zod";
import ForgotPasswordFlow from "@/components/ForgotPasswordFlow";
import brandLogo from "@/assets/logo.png";


const phoneSchema = z
  .string()
  .min(10, "Nomor WhatsApp minimal 10 digit")
  .regex(/^[0-9+]+$/, "Format nomor tidak valid");
const passwordSchema = z.string().min(1, "Kata sandi tidak boleh kosong");
const registerPasswordSchema = z
  .string()
  .regex(/^[0-9]+$/, "Kata sandi harus angka semua")
  .min(6, "Kata sandi minimal 6 angka")
  .max(20, "Kata sandi maksimal 20 angka");

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, loading, signIn, signUp } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/home");
  }, [loading, user, navigate]);


  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [registerPhone, setRegisterPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [referralCode, setReferralCode] = useState((searchParams.get("ref") || "").toUpperCase());
  const lockedReferral = !!searchParams.get("ref");



  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      phoneSchema.parse(loginPhone);
    } catch (error) {
    if (error instanceof z.ZodError) {
      toast({ title: "Nomor Tidak Valid", description: error.errors[0].message, variant: "destructive" });
      return;
    }
    }
    try {
      passwordSchema.parse(loginPassword);
    } catch (error) {
    if (error instanceof z.ZodError) {
      toast({ title: "Password Tidak Valid", description: error.errors[0].message, variant: "destructive" });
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
      toast({ title: "Login Berhasil!", description: "Selamat datang kembali di Terracycle" });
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
        toast({ title: "Data Tidak Valid", description: error.errors[0].message, variant: "destructive" });
        return;
      }
    }

    const refCode = referralCode.trim().toUpperCase();
    if (!refCode) {
      toast({ title: "Kode Undangan Wajib", description: "Pendaftaran hanya bisa dengan kode undangan dari member lain.", variant: "destructive" });
      return;
    }

    setIsLoading(true);

    const { data: isValid, error: refError } = await supabase.rpc("validate_referral_code", { _code: refCode });
    if (refError || !isValid) {
      setIsLoading(false);
      toast({ title: "Kode Undangan Tidak Valid", description: "Kode undangan tidak ditemukan. Periksa kembali kodenya.", variant: "destructive" });
      return;
    }

    try {
      const { error } = await signUp(registerPhone, registerPassword, registerPhone, refCode);
      if (error) {
        const friendly = userFriendlyError(error, "Registrasi");
        toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
        setIsLoading(false);
        return;
      }
      toast({ title: "Registrasi Berhasil!", description: "Akun Anda telah dibuat. Selamat bergabung!" });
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
        <div className="animate-pulse text-primary text-sm">Memuat...</div>
      </div>
    );
  }

  return (
      <div className="min-h-screen w-full px-4 pt-6 pb-10">
      <div className="mx-auto w-full max-w-[620px]">
        <h1 className="font-heading text-[28px] leading-tight text-foreground">Masuk</h1>
        <p className="text-[13px] text-muted-foreground">Masuk atau daftar untuk melanjutkan.</p>

        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-card/70 bg-card/40 p-3 shadow-card backdrop-blur-md">
          <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-card p-1.5 shadow-sm">
            <img src={brandLogo} alt="Terracycle" className="h-full w-full object-contain" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-heading text-[17px] text-foreground">Terracycle</p>
            <LiveClock className="mt-1 !bg-secondary text-primary" />
          </div>
        </div>

        <div className="mt-4 mb-2.5 flex items-center gap-2">
          <h2 className="font-heading text-[18px] text-foreground">Akun</h2>
          <span className="h-[3px] w-10 rounded-full bg-primary" />
        </div>
        <div className="rounded-2xl bg-card shadow-card overflow-hidden">
          {/* Body */}
          <div className="p-4">
            {showForgotPassword ? (
              <ForgotPasswordFlow onBack={() => setShowForgotPassword(false)} />
            ) : (
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-5 bg-transparent h-10 gap-2 p-0">
                  <TabsTrigger
                    value="login"
                    className="text-xs h-9 rounded-lg bg-muted/60 text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-primary data-[state=active]:shadow-none"
                  >
                    Masuk
                  </TabsTrigger>
                  <TabsTrigger
                    id="tab-register-trigger"
                    value="register"
                    className="text-xs h-9 rounded-lg bg-muted/60 text-muted-foreground data-[state=active]:bg-secondary data-[state=active]:text-primary data-[state=active]:shadow-none"
                  >
                    Daftar
                  </TabsTrigger>
                </TabsList>

                {/* Login */}
                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="login-phone" className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                        <Phone className="w-3.5 h-3.5" /> Nomor WhatsApp
                      </Label>
                      <Input
                        id="login-phone"
                        type="tel"
                        placeholder="08123456789"
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        required
                        className="bg-card border-border h-12 text-sm rounded-xl px-4 shadow-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="login-password" className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                        <Lock className="w-3.5 h-3.5" /> Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Masukkan password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          required
                          className="bg-card border-border h-12 text-sm rounded-xl px-4 shadow-sm pr-11"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-secondary p-3 flex items-center gap-2.5">
                      <Leaf className="w-4 h-4 text-primary shrink-0" />
                      <p className="text-[11px] text-primary leading-relaxed">
                        Masuk untuk melanjutkan aktivitas daur ulang Anda.
                      </p>
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 text-sm rounded-xl"
                      disabled={isLoading}
                    >
                      {isLoading ? "Memproses..." : "Masuk"}
                    </Button>

                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-xs text-primary hover:underline font-medium"
                      >
                        Lupa Password?
                      </button>
                    </div>
                  </form>
                </TabsContent>

                {/* Register */}
                <TabsContent value="register">
                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="register-phone" className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                        <Phone className="w-3.5 h-3.5" />
                        Nomor WhatsApp
                      </Label>
                      <Input
                        id="register-phone"
                        type="tel"
                        placeholder="08123456789"
                        value={registerPhone}
                        onChange={(e) => setRegisterPhone(e.target.value)}
                        required
                        className="bg-card border-border h-12 text-sm rounded-xl px-4 shadow-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="register-password" className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                        <Lock className="w-3.5 h-3.5" />
                        Kata Sandi (angka saja)
                      </Label>
                      <div className="relative">
                        <Input
                          id="register-password"
                          type={showPassword ? "text" : "password"}
                          inputMode="numeric"
                          autoComplete="new-password"
                          placeholder="Contoh: 123456"
                          value={registerPassword}
                          onChange={(e) => setRegisterPassword(e.target.value.replace(/\D/g, "").slice(0, 20))}
                          required
                          className="bg-card border-border h-12 text-sm rounded-xl px-4 shadow-sm pr-11"
                        />

                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="referral-code" className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                        <Gift className="w-3.5 h-3.5" />
                        Kode Undangan <span className="font-normal text-primary">(wajib)</span>
                      </Label>
                      <Input
                        id="referral-code"
                        type="text"
                        required
                        readOnly={lockedReferral}
                        placeholder="Masukkan kode undangan"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                        className={`bg-card border-border h-12 text-sm rounded-xl px-4 shadow-sm ${lockedReferral ? "opacity-80 cursor-not-allowed" : ""}`}
                      />
                      {lockedReferral && (
                        <p className="text-[11px] text-primary">Kode undangan terkunci dari tautan undangan dan tidak dapat diubah.</p>
                      )}
                    </div>


                    <div className="rounded-xl bg-secondary p-3 flex items-center gap-2.5">
                      <Leaf className="w-4 h-4 text-primary shrink-0" />
                      <p className="text-[11px] text-primary leading-relaxed">
                        Kata sandi wajib angka saja, minimal 6 angka (contoh: 123456).
                      </p>

                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 text-sm rounded-xl"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        "Daftar"
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}
          </div>
        </div>

        <div className="mt-5 text-center text-[11px] text-muted-foreground space-x-3">
          <a href="/about" className="hover:underline">
            Tentang
          </a>
          <span>·</span>
          <a href="/contact" className="hover:underline">
            Kontak
          </a>
          <span>·</span>
          <a href="/privacy-policy" className="hover:underline">
            Kebijakan Privasi
          </a>
          <span>·</span>
          <a href="/terms-of-service" className="hover:underline">
            Syarat
          </a>
        </div>
      </div>
      </div>
  );
};

export default Auth;
