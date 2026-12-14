import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, LayoutGrid, Gem, Users, UserRound } from "@/lib/icons";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Moon, Sun } from "@/lib/icons";
import brandLogo from "@/assets/bwoo-logo-blue.png.asset.json";
import { cn } from "@/lib/utils";
import AnnouncementModal from "@/components/AnnouncementModal";
import { useAutoProfit } from "@/hooks/useAutoProfit";
import { useVipLevelSync } from "@/hooks/useVipLevelSync";

const Layout = ({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [showAnnouncement, setShowAnnouncement] = useState(false);

  useEffect(() => {
    setShowAnnouncement(true);
  }, []);

  const { profile } = useAuth();
  useAutoProfit();
  useVipLevelSync();
  const items = [
    { to: "/home", icon: Home, label: "Beranda", tone: "home" },
    { to: "/product", icon: LayoutGrid, label: "Produk", tone: "product" },
    { to: "/account", icon: Gem, label: "Aset", tone: "asset" },
    { to: "/team", icon: Users, label: "Mitra", tone: "team" },
    { to: "/profile", icon: UserRound, label: "Akun", tone: "profile" },
  ];

  const { theme, toggleTheme } = useTheme();
  const w = wide ? "max-w-4xl" : "max-w-md";

  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className={`mx-auto ${w} glass px-3 h-16 flex items-center gap-3`}>
          <button onClick={() => navigate("/profile")} className="w-11 h-11 rounded-2xl bg-card shadow-card flex items-center justify-center text-primary shrink-0" aria-label="Akun">
            <img src={brandLogo.url} alt="BWOO" className="h-7 w-28 object-contain" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-heading text-[15px] text-foreground truncate">Hai, {profile?.name || "Tamu"}</p>
          </div>
          {pathname !== "/home" && <div className="hidden min-[360px]:flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2">
            <div className="leading-tight">
              <p className="flex items-center gap-1 text-[9px] text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-success" />Saldo aktif</p>
              <p className="font-heading text-[12px] text-primary">Rp {Number(profile?.balance ?? 0).toLocaleString("id-ID")}</p>
            </div>
          </div>}
          <button onClick={toggleTheme} className="w-10 h-10 rounded-xl border border-border bg-card text-foreground flex items-center justify-center" aria-label="Ganti tema">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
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
                <Link key={item.to} to={item.to} data-tone={item.tone} aria-current={active ? "page" : undefined} className="color-nav flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors">
                  <span className="nav-symbol flex h-8 w-10 items-center justify-center rounded-xl"><item.icon className="h-5 w-5" /></span>
                  <span className="text-[10px] font-semibold font-['Plus_Jakarta_Sans',sans-serif]">{item.label}</span>
                  <span className={cn("h-[3px] rounded-full mt-0.5 transition-all", active ? "nav-marker w-5" : "w-0 bg-transparent")} />
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <AnnouncementModal open={showAnnouncement} onClose={() => setShowAnnouncement(false)} />
    </div>
  );
};

export default Layout;
