import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Bot, Gem, Users, UserRound, Menu, MessageSquare } from "@/lib/icons";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Moon, Sun } from "@/lib/icons";
import brandLogo from "@/assets/logo.png";
import { cn } from "@/lib/utils";
import SideMenu from "@/components/SideMenu";
import AnnouncementModal from "@/components/AnnouncementModal";

const Layout = ({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);

  useEffect(() => {
    setShowAnnouncement(true);
  }, []);

  const closeAnnouncement = () => {
    setShowAnnouncement(false);
  };

  const { profile } = useAuth();
  const items = [
    { to: "/home", icon: Home, label: "Beranda" },
    { to: "/product", icon: Bot, label: "Produk" },
    { to: "/account", icon: Gem, label: "Aset" },
    { to: "/team", icon: Users, label: "Mitra" },
    { to: "/profile", icon: UserRound, label: "Akun" },
  ];

  const { theme, toggleTheme } = useTheme();
  const w = wide ? "max-w-4xl" : "max-w-md";

  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className={`mx-auto ${w} glass px-3 h-16 flex items-center gap-3`}>
          <button onClick={() => navigate("/profile")} className="w-11 h-11 rounded-2xl bg-card shadow-card flex items-center justify-center text-primary shrink-0" aria-label="Akun">
            <img src={brandLogo} alt="Terracycle" className="w-7 h-7 object-contain" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-heading text-[15px] text-foreground truncate">Hai, {profile?.name || "Tamu"}</p>
          </div>
          <div className="hidden min-[360px]:flex items-center gap-2 rounded-2xl border border-border bg-card pl-3 pr-1 py-1">
            <div className="leading-tight">
              <p className="flex items-center gap-1 text-[9px] text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-success" />Saldo aktif</p>
              <p className="font-heading text-[12px] text-primary">Rp {Number(profile?.balance ?? 0).toLocaleString("id-ID")}</p>
            </div>
          </div>
          <button onClick={toggleTheme} className="w-10 h-10 rounded-xl border border-border bg-card text-foreground flex items-center justify-center" aria-label="Ganti tema">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button onClick={() => navigate("/notifications")} className="relative w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center" aria-label="Pesan">
            <MessageSquare className="w-4 h-4" />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-destructive" />
          </button>
          <button onClick={() => setMenuOpen(true)} className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center" aria-label="Menu">
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className={`mx-auto ${w} relative z-10`}>{children}</main>

      <nav className="fixed bottom-0 inset-x-0 z-40">
        <div className="bg-card/95 backdrop-blur rounded-t-3xl shadow-elegant border-t border-border">
          <div className="mx-auto max-w-md grid grid-cols-5 px-2 pt-2 pb-3">
            {items.map((item) => {
              const active = pathname === item.to;
              return (
                <Link key={item.to} to={item.to} className={cn("flex flex-col items-center gap-0.5 py-1 transition-colors", active ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
                  <item.icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.7} />
                  <span className="text-[10px] font-heading">{item.label}</span>
                  <span className={cn("h-[3px] rounded-full mt-0.5 transition-all", active ? "w-8 bg-primary" : "w-0 bg-transparent")} />
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <SideMenu open={menuOpen} onOpenChange={setMenuOpen} />
      <AnnouncementModal open={showAnnouncement} onClose={closeAnnouncement} />
    </div>
  );
};

export default Layout;
