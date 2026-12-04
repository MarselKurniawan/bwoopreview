import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Recycle, Users, ShieldCheck, Moon, Sun } from "@/lib/icons";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import WelcomeHero from "@/components/WelcomeHero";
import brandLogo from "@/assets/logo.png";

const Landing = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-card/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 md:px-10">
          <Link to="/" className="flex items-center gap-2 font-heading text-lg"><img src={brandLogo} alt="" className="h-9 w-9 object-contain" />TerraCycle</Link>
          <nav className="flex items-center gap-3 md:gap-6" aria-label="Navigasi utama">
            <Link to="/about" className="hidden text-sm text-muted-foreground sm:block">Tentang kami</Link>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Ganti tema">{theme === "dark" ? <Sun /> : <Moon />}</Button>
            <Button asChild size="sm" className="rounded-lg normal-case tracking-normal"><Link to={user ? "/home" : "/auth"}>{user ? "Akun saya" : "Masuk"}<ArrowUpRight /></Link></Button>
          </nav>
        </div>
      </header>
      <main>
        <WelcomeHero />
        <section className="border-b border-border bg-card/70">
          <div className="mx-auto grid max-w-6xl gap-6 px-6 py-8 md:grid-cols-3 md:px-10">
            {[{ icon: Recycle, title: "Nilai baru untuk limbah", text: "Material sulit terurai diolah menjadi bahan baku yang dapat digunakan kembali." }, { icon: Users, title: "Bersama komunitas mitra", text: "Kenali program yang tersedia dan ajak orang terdekat untuk ikut berpartisipasi." }, { icon: ShieldCheck, title: "Kenali sebelum bergabung", text: "Pelajari ketentuan, durasi, dan risiko setiap program sebelum menentukan pilihan." }].map(item => (
              <div key={item.title} className="flex items-start gap-3"><item.icon className="mt-1 h-6 w-6 shrink-0 text-primary" /><div><h2 className="text-base">{item.title}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p></div></div>
            ))}
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-6 py-12 md:px-10 md:py-16">
          <p className="text-xs text-primary">MENGENAL PROGRAM</p>
          <h2 className="mt-3 max-w-xl text-3xl leading-tight">Langkah kecil menuju masa depan yang lebih sirkular.</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {[{ title: "Kenali TerraCycle", text: "Baca profil perusahaan dan pahami program pengelolaan material.", to: "/about", link: "Tentang kami" }, { title: "Temukan program", text: "Masuk untuk melihat perangkat, biaya, durasi, serta detail program yang tersedia.", to: user ? "/product" : "/auth", link: "Lihat program" }, { title: "Terhubung dengan mitra", text: "Kelola undangan dan lihat perkembangan tim melalui akun Anda.", to: user ? "/team" : "/auth", link: "Bergabung" }].map((item, i) => <article key={item.title} className="border-t border-border pt-5"><span className="text-sm text-primary">0{i + 1}</span><h3 className="mt-3 text-xl">{item.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.text}</p><Link to={item.to} className="mt-5 inline-flex items-center gap-2 text-sm text-primary">{item.link}<ArrowUpRight className="h-4 w-4" /></Link></article>)}
          </div>
          <p className="mt-10 max-w-2xl text-xs leading-relaxed text-muted-foreground">Partisipasi dalam program mengandung risiko dan tidak disertai jaminan hasil. Baca seluruh ketentuan sebelum bergabung.</p>
        </section>
      </main>
      <footer className="border-t border-border bg-card/60"><div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 py-6 text-xs text-muted-foreground"><span>TerraCycle · Daur ulang untuk masa depan</span><div className="flex flex-wrap gap-4"><Link to="/contact">Layanan</Link><Link to="/privacy-policy">Privasi</Link><Link to="/terms-of-service">Ketentuan</Link></div></div></footer>
    </div>
  );
};
export default Landing;
