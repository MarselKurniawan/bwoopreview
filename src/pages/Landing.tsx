import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Recycle, Users, ShieldCheck, Moon, Sun, Globe } from "@/lib/icons";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import brandLogo from "@/assets/bwoo-wordmark.png.asset.json";
import boothPhoto from "@/assets/bwoo-exhibition-booth.png.asset.json";
import teamPhoto from "@/assets/bwoo-exhibition-team.png.asset.json";
import displayPhoto from "@/assets/bwoo-product-display.png.asset.json";

const stats = [
  { v: "20+", l: "Negara jangkauan program" },
  { v: "200+", l: "Jenis limbah sulit didaur ulang" },
  { v: "2001", l: "Tahun BWOO berdiri" },
];

const steps = [
  { t: "Kumpulkan", d: "Limbah yang sulit terurai dikumpulkan melalui program dan mitra." },
  { t: "Pilah & olah", d: "Material dipisahkan per jenis lalu diolah menjadi bahan baku baru." },
  { t: "Gunakan kembali", d: "Bahan baku kembali ke industri sebagai produk yang bermanfaat." },
];

const Landing = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const cta = user ? "/home" : "/auth";
  return (
    <div className="min-h-screen bg-background">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-night text-primary-foreground">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-10 h-96 w-96 rounded-full bg-primary-glow/30 blur-3xl" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-10">
          <Link to="/" className="flex items-center gap-2 font-heading text-lg"><img src={brandLogo.url} alt="" className="h-7 w-28 object-contain" />BWOO</Link>
          <nav className="flex items-center gap-2 md:gap-5" aria-label="Navigasi utama">
            <Link to="/about" className="hidden text-sm opacity-80 hover:opacity-100 sm:block">Tentang kami</Link>
            <Link to="/contact" className="hidden text-sm opacity-80 hover:opacity-100 sm:block">Layanan</Link>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Ganti tema" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">{theme === "dark" ? <Sun /> : <Moon />}</Button>
            <Button asChild size="sm" className="rounded-full bg-primary-foreground text-primary normal-case tracking-normal hover:bg-primary-foreground/90"><Link to={cta}>{user ? "Akun saya" : "Masuk"}<ArrowUpRight /></Link></Button>
          </nav>
        </header>
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 pt-8 md:grid-cols-2 md:px-10 md:pb-28 md:pt-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1 text-xs"><Recycle className="h-4 w-4" />Eliminating the idea of waste</span>
            <h1 className="mt-6 text-4xl leading-[1.05] md:text-6xl">Limbah hari ini,<br /><span className="text-primary-glow">bahan baku</span> esok hari.</h1>
            <p className="mt-5 max-w-md text-base opacity-80">BWOO mengolah sampah yang dianggap tak bisa didaur ulang menjadi material baru — bersama komunitas, brand, dan mitra di seluruh dunia.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full normal-case tracking-normal"><Link to={cta}>Bergabung sekarang<ArrowUpRight /></Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-primary-foreground/30 bg-transparent text-primary-foreground normal-case tracking-normal hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/about">Kenali kami</Link></Button>
            </div>
          </div>
          <div className="relative h-80 md:h-[440px]">
            <img src={boothPhoto.url} alt="Stan BWOO di pameran aksesori ponsel" className="absolute right-0 top-0 h-[78%] w-[78%] rounded-[2rem] object-cover shadow-2xl" />
            <img src={teamPhoto.url} alt="Tim BWOO di pameran" className="absolute bottom-0 left-0 h-[48%] w-[52%] rounded-[1.5rem] border-4 border-primary-foreground/80 object-cover shadow-2xl" />
            <div className="absolute bottom-6 right-4 rounded-2xl bg-card px-4 py-3 text-foreground shadow-card"><p className="text-2xl text-primary">100%</p><p className="text-xs text-muted-foreground">Fokus ekonomi sirkular</p></div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="relative z-10 mx-auto -mt-10 max-w-5xl px-5">
        <div className="grid gap-px overflow-hidden rounded-3xl bg-border shadow-card sm:grid-cols-3">
          {stats.map(s => <div key={s.l} className="bg-card p-6 text-center"><p className="text-3xl text-primary">{s.v}</p><p className="mt-1 text-sm text-muted-foreground">{s.l}</p></div>)}
        </div>
      </section>

      {/* VALUES */}
      <section className="mx-auto max-w-6xl px-5 py-20 md:px-10">
        <p className="text-xs tracking-widest text-primary">KENAPA BWOO</p>
        <h2 className="mt-3 max-w-xl text-3xl leading-tight md:text-4xl">Daur ulang untuk yang tadinya mustahil.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[{ icon: Recycle, t: "Nilai baru untuk limbah", d: "Kemasan, puntung rokok, hingga sachet diolah jadi bahan baku." }, { icon: Users, t: "Gerakan komunitas", d: "Jutaan orang ikut mengumpulkan limbah lewat program kolektif." }, { icon: Globe, t: "Jangkauan global", d: "Bermitra dengan brand dan pemerintah di berbagai negara." }].map(v => (
            <div key={v.t} className="group rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-card">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground"><v.icon className="h-6 w-6" /></span>
              <h3 className="mt-5 text-xl">{v.t}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PROCESS */}
      <section className="bg-gradient-primary text-primary-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[1fr_1.3fr] md:px-10">
          <div>
            <p className="text-xs tracking-widest opacity-80">CARA KERJA</p>
            <h2 className="mt-3 text-3xl leading-tight md:text-4xl">Tiga langkah menuju ekonomi sirkular.</h2>
            <img src={displayPhoto.url} alt="Etalase produk BWOO" className="mt-8 h-56 w-full rounded-3xl object-cover" />
          </div>
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li key={s.t} className="flex gap-5 rounded-3xl bg-primary-foreground/10 p-6 backdrop-blur">
                <span className="text-4xl opacity-60">0{i + 1}</span>
                <div><h3 className="text-xl">{s.t}</h3><p className="mt-1 text-sm opacity-85">{s.d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 md:px-10">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-ink p-10 text-primary-foreground md:p-14">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/40 blur-3xl" />
          <ShieldCheck className="h-10 w-10 text-primary-glow" />
          <h2 className="relative mt-4 max-w-lg text-3xl md:text-4xl">Siap jadi bagian dari gerakan ini?</h2>
          <p className="relative mt-3 max-w-lg text-sm opacity-80">Pelajari ketentuan dan risiko setiap program sebelum bergabung. Tidak ada jaminan hasil.</p>
          <Button asChild size="lg" className="relative mt-7 rounded-full bg-primary-foreground text-primary normal-case tracking-normal hover:bg-primary-foreground/90"><Link to={cta}>Mulai sekarang<ArrowUpRight /></Link></Button>
        </div>
      </section>

      <footer className="bg-gradient-night text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm">
          <span className="flex items-center gap-2"><img src={brandLogo.url} alt="" className="h-7 w-28 object-contain" />BWOO · Daur ulang untuk masa depan</span>
          <div className="flex flex-wrap gap-5 opacity-80"><Link to="/contact">Layanan</Link><Link to="/privacy-policy">Privasi</Link><Link to="/terms-of-service">Ketentuan</Link></div>
        </div>
      </footer>
    </div>
  );
};
export default Landing;
