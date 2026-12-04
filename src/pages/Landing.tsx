import { Link, useNavigate } from "react-router-dom";
import {
  User, Menu, Bot, Ticket, Users, UserPlus, CreditCard, ClipboardList,
  ClipboardCheck, ShieldCheck, Building2, Headphones, Settings, Home, Newspaper,
} from "lucide-react";

const tiles = [
  { icon: Bot, label: "Alat Saya", to: "/auth" },
  { icon: Ticket, label: "Kode Voucher", to: "/auth" },
  { icon: Users, label: "Mitra Saya", to: "/auth" },
  { icon: UserPlus, label: "Undang Teman", to: "/auth" },
  { icon: CreditCard, label: "Kartu bank", to: "/auth" },
  { icon: ClipboardList, label: "Pesanan Saya", to: "/auth" },
  { icon: ClipboardCheck, label: "Pusat Tugas", to: "/auth" },
  { icon: ShieldCheck, label: "Kebijakan Privasi", to: "/privacy-policy" },
  { icon: Building2, label: "Tentang Kami", to: "/about" },
  { icon: Headphones, label: "Layanan", to: "/contact" },
  { icon: Settings, label: "Pengaturan", to: "/auth" },
];
const tints = [
  "text-success bg-success/10", "text-accent-foreground bg-accent", "text-primary bg-secondary",
  "text-destructive bg-destructive/10", "text-primary bg-secondary", "text-destructive bg-destructive/10",
  "text-primary bg-secondary", "text-primary bg-secondary", "text-primary bg-secondary",
  "text-primary bg-secondary", "text-accent-foreground bg-accent",
];
const nav = [
  { icon: Home, label: "Beranda", to: "/" },
  { icon: Bot, label: "Perangkat", to: "/auth" },
  { icon: User, label: "Mitra", to: "/auth" },
  { icon: Newspaper, label: "Berita", to: "/about" },
];

const Landing = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen pb-24">
      <main className="mx-auto max-w-[620px] px-4 pt-6">
        <header className="flex items-center gap-3 rounded-2xl border border-card/70 bg-card/40 p-3 shadow-card backdrop-blur-md">
          <Link to="/auth" className="flex flex-1 items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
              <User className="h-6 w-6" />
            </span>
            <span className="font-heading text-[18px] text-foreground">Masuk</span>
          </Link>
          <button onClick={() => navigate("/auth")} aria-label="Menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <div className="mt-7 mb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-heading text-[18px] text-foreground">Akses cepat</h2>
            <span className="h-[3px] w-10 rounded-full bg-primary" />
          </div>
          <span className="font-heading text-[14px] tracking-tight text-foreground">
            <span className="text-primary">TERRA</span>CYCLE
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {tiles.map((t, i) => (
            <Link key={t.label} to={t.to}
              className="relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl bg-card px-2 pb-3 pt-5 shadow-card transition-transform hover:-translate-y-0.5">
              <span className={`absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-[10px] ${tints[i]}`}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                <t.icon className="h-5 w-5" />
              </span>
              <span className="text-center text-[12px] leading-tight text-foreground">{t.label}</span>
            </Link>
          ))}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 rounded-t-2xl bg-card shadow-card">
        <div className="mx-auto flex max-w-[620px] justify-around py-2">
          {nav.map((n, i) => (
            <Link key={n.label} to={n.to}
              className={`flex w-20 flex-col items-center gap-0.5 text-[12px] ${i === 0 ? "text-primary" : "text-muted-foreground"}`}>
              <n.icon className="h-5 w-5" />
              {n.label}
              <span className={`mt-1 h-[3px] w-10 rounded-full ${i === 0 ? "bg-primary" : "bg-transparent"}`} />
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default Landing;
