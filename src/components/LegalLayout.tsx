import { Link, NavLink } from "react-router-dom";
import { ArrowLeft, Headphones, ShieldCheck, FileText } from "@/lib/icons";
import appLogo from "@/assets/logo.png";

interface LegalLayoutProps {
  title: string;
  updated?: string;
  children: React.ReactNode;
}

const tabs = [
  { to: "/contact", label: "Layanan", icon: Headphones },
  { to: "/privacy-policy", label: "Privasi", icon: ShieldCheck },
  { to: "/terms-of-service", label: "Ketentuan", icon: FileText },
];

const LegalLayout = ({ title, updated = "11 Juni 2026", children }: LegalLayoutProps) => (
  <div className="min-h-screen bg-background text-foreground flex flex-col">
    <section className="relative overflow-hidden bg-gradient-night text-primary-foreground">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-0 h-72 w-72 rounded-full bg-primary-glow/25 blur-3xl" />
      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Link to="/" className="flex items-center gap-2 font-heading">
          <img src={appLogo} alt="" className="h-8 w-8 rounded-lg bg-primary-foreground p-0.5" />TerraCycle
        </Link>
        <Link to="/" className="inline-flex items-center gap-1 rounded-full border border-primary-foreground/25 px-4 py-1.5 text-xs hover:bg-primary-foreground/10">
          <ArrowLeft className="h-3.5 w-3.5" /> Beranda
        </Link>
      </header>
      <div className="relative mx-auto max-w-5xl px-5 pb-28 pt-8">
        <p className="text-xs tracking-widest opacity-70">PUSAT INFORMASI</p>
        <h1 className="mt-3 text-4xl md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm opacity-70">Terakhir diperbarui: {updated}</p>
      </div>
    </section>

    <main className="relative z-10 mx-auto -mt-16 w-full max-w-5xl flex-1 px-5 pb-16">
      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <nav aria-label="Halaman informasi" className="flex gap-2 overflow-x-auto rounded-3xl bg-card p-2 shadow-card md:sticky md:top-6 md:h-fit md:flex-col">
          {tabs.map(t => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm transition ${isActive ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
              <t.icon className="h-5 w-5" />{t.label}
            </NavLink>
          ))}
        </nav>
        <article className="rounded-[2rem] border border-border bg-card p-6 shadow-card md:p-10 text-sm leading-relaxed space-y-4 [&_h2]:mt-8 [&_h2]:flex [&_h2]:items-center [&_h2]:gap-3 [&_h2]:border-l-4 [&_h2]:border-primary [&_h2]:pl-3 [&_h2]:text-lg [&_h2]:text-foreground [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:space-y-2 [&_ul]:pl-1 [&_li]:relative [&_li]:pl-5 [&_li]:text-muted-foreground [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-2 [&_li]:before:h-2 [&_li]:before:w-2 [&_li]:before:rounded-full [&_li]:before:bg-primary [&_p]:text-muted-foreground [&_strong]:text-foreground">
          {children}
        </article>
      </div>
    </main>

    <footer className="bg-gradient-night text-primary-foreground">
      <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-3 px-5 py-6 text-xs opacity-80">
        <span>© {new Date().getFullYear()} TerraCycle. Hak cipta dilindungi.</span>
        <nav className="flex gap-4"><Link to="/about">Tentang</Link><Link to="/contact">Layanan</Link><Link to="/privacy-policy">Privasi</Link><Link to="/terms-of-service">Ketentuan</Link></nav>
      </div>
    </footer>
  </div>
);

export default LegalLayout;
