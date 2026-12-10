import { useState, useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Gift, PartyPopper, Coins, CalendarCheck, Ticket, Download, Share2, BookOpen,
  ChevronRight, TrendingUp, ShoppingBag, Wallet, ArrowUpFromLine, Zap, RotateCw,
} from "@/lib/icons";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getProducts, getInvestments, formatCurrency, canClaimToday, processReferralRabat, Product, Investment } from "@/lib/database";
import { userFriendlyError } from "@/lib/utils";
import RechargeDialog from "@/components/RechargeDialog";
import WithdrawDialog from "@/components/WithdrawDialog";
import InvestDialog from "@/components/InvestDialog";
import DailyCheckinDialog from "@/components/DailyCheckinDialog";
import SpinWheelDialog from "@/components/SpinWheelDialog";
import CouponDialog from "@/components/CouponDialog";
import DownloadAppDialog from "@/components/DownloadAppDialog";
import { Newspaper, Calendar } from "@/lib/icons";
import { supabase } from "@/integrations/supabase/client";
type NewsItem = { id: string; title: string; summary: string; body: string; image_url: string | null; published_at: string };
import ProductDetailDialog from "@/components/ProductDetailDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const NightCountdown = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const end = new Date(now); end.setHours(20, 0, 0, 0); if (end.getTime() <= now) end.setDate(end.getDate() + 1);
  const l = Math.floor((end.getTime() - now) / 1000); const f = (n: number) => String(n).padStart(2, "0");
  return <>{f(Math.floor(l / 3600))}:{f(Math.floor(l % 3600 / 60))}:{f(l % 60)}</>;
};

const Home = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, profile, refreshProfile } = useAuth();

  const [investments, setInvestments] = useState<Investment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [investOpen, setInvestOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [spinOpen, setSpinOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponPrefill, setCouponPrefill] = useState<string>("");

  useEffect(() => {
    const action = searchParams.get("action");
    const couponParam = searchParams.get("coupon");
    if (couponParam) {
      setCouponPrefill(couponParam.toUpperCase());
      setCouponOpen(true);
      searchParams.delete("coupon");
      setSearchParams(searchParams, { replace: true });
      return;
    }
    if (!action) return;
    if (action === "recharge") setRechargeOpen(true);
    else if (action === "withdraw") setWithdrawOpen(true);
    else if (action === "checkin") setCheckinOpen(true);
    else if (action === "spin") setSpinOpen(true);
    else if (action === "coupon") setCouponOpen(true);
    searchParams.delete("action");
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const loadData = async () => {
    if (user) {
      const [investmentsData, productsData] = await Promise.all([
        getInvestments(user.id),
        getProducts(),
      ]);
      setInvestments(investmentsData);
      setProducts(productsData);
    }
    await refreshProfile();
  };

  useEffect(() => { loadData(); }, [user]);


  const balance = profile?.balance || 0;
  const activeInvestments = investments.filter(i => i.status === 'active');
  const claimableInvestments = activeInvestments.filter(inv => canClaimToday(inv.last_claimed_at, inv.created_at));
  const totalClaimable = claimableInvestments.reduce((sum, inv) => sum + inv.daily_income, 0);

  const handleInvest = (product: Product) => { setSelectedProduct(product); setInvestOpen(true); };
  const handleViewDetail = (product: Product) => { setSelectedProduct(product); setDetailOpen(true); };
  const handleInvestFromDetail = () => { if (selectedProduct) { setDetailOpen(false); setTimeout(() => setInvestOpen(true), 200); } };
  const handleOpenClaimDialog = () => { setClaimed(false); setClaimDialogOpen(true); };

  // Auto-claim due profits once per visit; the atomic RPC prevents double payouts.
  const autoClaimRan = useRef(false);
  useEffect(() => {
    if (autoClaimRan.current || !user || !profile || claimableInvestments.length === 0) return;
    autoClaimRan.current = true;
    handleClaimAll(true);
  }, [user, profile, claimableInvestments.length]);

  const handleClaimAll = async (auto = false) => {
    if (!user || !profile || claimableInvestments.length === 0 || isClaiming) return;
    setIsClaiming(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      let totalClaimed = 0, claimedCount = 0;
      let firstError: unknown = null;
      let failedCount = 0;
      for (const investment of claimableInvestments) {
        const { data, error } = await supabase.rpc('claim_investment_atomic' as any, { _investment_id: investment.id });
        if (error) { firstError ??= error; failedCount++; continue; }
        const res = data as any;
        if (!res?.claimed) continue;
        totalClaimed += Number(res.amount); claimedCount += 1;
        if (Number(res.amount) > 0) await processReferralRabat(user.id, Number(res.amount));
      }
      await loadData();
      if (claimedCount === 0) {
        if (auto) return;
        if (firstError) throw firstError;
        toast({ title: 'Belum ada profit yang bisa diklaim', description: 'Jadwal klaim belum tiba atau siklus ini sudah diproses.' });
        return;
      }
      if (!auto) setClaimed(true);
      toast({ title: auto ? "🎉 Profit otomatis masuk!" : "🎉 Klaim Berhasil!", description: `Anda mendapatkan ${formatCurrency(totalClaimed)} dari ${claimedCount} produk` });
      if (failedCount > 0) toast({ title: 'Sebagian klaim belum berhasil', description: `${failedCount} produk belum diproses. Saldo dari klaim berhasil sudah masuk; coba lagi untuk sisanya.`, variant: 'destructive' });
      setTimeout(() => setClaimDialogOpen(false), 2200);
    } catch (error) {
      if (auto) return;
      const friendly = userFriendlyError(error, "Klaim Profit");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally { setIsClaiming(false); }
  };

  const productList = products.filter(p => p.is_active).slice(0, 8);

  const [downloadOpen, setDownloadOpen] = useState(false);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsOpen, setNewsOpen] = useState<NewsItem | null>(null);
  useEffect(() => {
    supabase.from("news_articles").select("id,title,summary,body,image_url,published_at").eq("is_active", true).order("published_at", { ascending: false }).order("id").then(({ data }) => setNews((data ?? []) as NewsItem[]));
  }, []);

  const quickActions = [
    { icon: CalendarCheck, label: "Check-in Harian", action: () => setCheckinOpen(true) },
    { icon: RotateCw, label: "Roda Hadiah", action: () => setSpinOpen(true) },
    { icon: Ticket, label: "Kode Voucher", action: () => setCouponOpen(true) },
    { icon: Share2, label: "Undang Teman", action: () => navigate("/team") },
    { icon: Wallet, label: "Deposit", action: () => setRechargeOpen(true) },
    { icon: ArrowUpFromLine, label: "Tarik Dana", action: () => setWithdrawOpen(true) },
    { icon: Download, label: "Unduh App", action: () => setDownloadOpen(true) },
    { icon: WhatsAppIcon, label: "Layanan", action: () => window.open("https://wa.me/6281234567890", "_blank") },
    { icon: BookOpen, label: "Tentang Kami", action: () => navigate("/profile?action=company") },
  ];
  const numTint = ["text-success bg-success-light", "text-primary bg-secondary", "text-destructive bg-destructive/10"];

  return (
    <div className="pb-8 px-3">
      {/* BONUS NIGHT CARD */}
      <section className="mt-4 rounded-3xl bg-[image:var(--gradient-night)] p-5 text-primary-foreground shadow-elegant relative overflow-hidden">
        <Gift className="absolute right-4 top-4 w-16 h-16 text-primary-glow" />
        <p className="font-heading text-[12px] text-[hsl(var(--highlight))]">Bonus Malam · putaran harian</p>
        <p className="font-heading text-[22px] leading-tight mt-1">Bonus spin tiap malam</p>
        <p className="text-[12px] opacity-80 mt-1">Undian pukul 20:00 WIB · dalam <span className="font-heading text-[hsl(var(--highlight))] tabular-nums"><NightCountdown /></span></p>
        <p className="font-heading text-[12px] mt-2 pr-16">Check-in tiap hari · putar roda hadiah · kumpulkan bonus</p>
      </section>

      {/* ACTIVATE CARD */}
      <section className="mt-3 rounded-3xl bg-[image:var(--gradient-ink)] p-5 text-primary-foreground relative overflow-hidden">
        <div className="flex gap-3">
          <Gift className="w-10 h-10 text-destructive shrink-0" />
          <div>
            <p className="font-heading text-[16px]">Undang teman, raih bonus</p>
            <p className="text-[12px] opacity-75">Dapatkan komisi setiap teman yang kamu undang aktif berinvestasi.</p>
          </div>
        </div>
        <button onClick={() => navigate("/team")} className="mt-4 h-11 px-5 rounded-2xl bg-primary-glow text-foreground font-heading text-[13px] inline-flex items-center gap-2">
          <Share2 className="w-4 h-4" /> Undang sekarang
        </button>
      </section>

      {/* BALANCE HERO */}
      <section className="mt-3 rounded-3xl bg-hero p-5 text-primary-foreground shadow-elegant relative overflow-hidden">
        <div className="absolute -right-10 -top-16 w-48 h-48 rounded-full bg-primary-foreground/10" />
        <div className="absolute right-6 bottom-4 w-20 h-20 rounded-full bg-primary-foreground/5" />
        <div className="relative flex items-start justify-between gap-2">
          <p className="text-[12px] opacity-80">Saldo aktif</p>
          <span className="px-3 py-1 rounded-full bg-primary-foreground/15 text-[10px] font-heading">VIP {profile?.vip_level ?? 0}</span>
        </div>
        <p className="relative font-heading text-[30px] leading-tight mt-1 break-all">{formatCurrency(balance)}</p>
        <div className="relative flex gap-2 mt-4">
          <button onClick={() => setRechargeOpen(true)} className="h-11 px-5 rounded-2xl bg-primary-foreground text-primary font-heading text-[13px] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" /> Isi saldo
          </button>
          <button onClick={() => setWithdrawOpen(true)} className="h-11 px-5 rounded-2xl bg-primary-foreground/15 font-heading text-[13px] flex items-center gap-1.5">
            <Zap className="w-4 h-4" /> Tarik
          </button>
        </div>
      </section>

      {/* CLAIM BANNER */}
      {claimableInvestments.length > 0 && (
        <button onClick={handleOpenClaimDialog} className="mt-3 w-full glass p-3 flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0"><Coins className="w-5 h-5" /></div>
          <div className="flex-1 min-w-0">
            <p className="font-heading text-[13px] text-foreground">Klaim pendapatan hari ini</p>
            <p className="text-[10px] text-muted-foreground">{claimableInvestments.length} produk siap diklaim</p>
          </div>
          <p className="font-heading text-[13px] text-primary break-all">+{formatCurrency(totalClaimable)}</p>
        </button>
      )}

      {/* QUICK ACCESS */}
      <div className="mt-5 flex items-center gap-2 mb-2.5">
        <h2 className="font-heading text-[16px] text-foreground">Akses cepat</h2>
        <span className="h-[3px] w-10 rounded-full bg-primary" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {quickActions.map((a) => (
          <button key={a.label} onClick={a.action} className="rounded-2xl bg-card shadow-card p-3 flex items-center gap-3 text-left hover:-translate-y-0.5 transition-transform">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-secondary text-primary flex items-center justify-center"><a.icon className="w-5 h-5" /></div>
            <span className="flex-1 min-w-0 text-[13px] text-foreground leading-tight">{a.label}</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>

      {/* NEWS */}
      <div className="mt-6 flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <h2 className="font-heading text-[16px] text-foreground">Berita & pembaruan</h2>
          <span className="h-[3px] w-10 rounded-full bg-primary" />
        </div>
      </div>
      {news.length === 0 ? (
        <div className="glass p-6 text-center">
          <Newspaper className="w-8 h-8 text-primary/50 mx-auto mb-2" />
          <p className="text-[12px] text-foreground">Belum ada berita</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {news.map((n, i) => (
            <button key={n.id} onClick={() => setNewsOpen(n)} className="w-full rounded-2xl bg-card shadow-card p-2.5 flex items-center gap-3 text-left">
              <div className="w-24 h-[72px] shrink-0 rounded-xl overflow-hidden bg-secondary flex items-center justify-center">
                {n.image_url ? <img src={n.image_url} alt="" className="w-full h-full object-cover" loading="lazy" /> : <Newspaper className="w-7 h-7 text-primary/60" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2">
                  <span className="text-[11px] font-heading px-1.5 py-0.5 rounded-md bg-secondary text-primary shrink-0">{String(i + 1).padStart(2, "0")}</span>
                  <p className="text-[13px] text-foreground leading-snug line-clamp-2">{n.title}</p>
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(n.published_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "medium" })}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      )}

      <Dialog open={!!newsOpen} onOpenChange={(o) => !o && setNewsOpen(null)}>
        <DialogContent>
          <div className="modal-heading"><DialogTitle>{newsOpen?.title}</DialogTitle></div>
          <div className="modal-section space-y-3">
            {newsOpen?.image_url && <img src={newsOpen.image_url} alt="" className="w-full rounded-lg" />}
            <p className="text-[13px] text-foreground whitespace-pre-line">{newsOpen?.body || newsOpen?.summary}</p>
          </div>
        </DialogContent>
      </Dialog>
      <DownloadAppDialog open={downloadOpen} onOpenChange={setDownloadOpen} />

      {/* Dialogs */}
      <RechargeDialog open={rechargeOpen} onOpenChange={setRechargeOpen} onSuccess={loadData} />
      <WithdrawDialog open={withdrawOpen} onOpenChange={setWithdrawOpen} balance={balance} onSuccess={loadData} />
      <DailyCheckinDialog open={checkinOpen} onOpenChange={setCheckinOpen} onSuccess={loadData} />
      <SpinWheelDialog open={spinOpen} onOpenChange={setSpinOpen} onSuccess={loadData} />
      <CouponDialog open={couponOpen} onOpenChange={setCouponOpen} onSuccess={loadData} prefillCode={couponPrefill} />
      <InvestDialog open={investOpen} onOpenChange={setInvestOpen} product={selectedProduct} balance={balance} onSuccess={loadData} />
      <ProductDetailDialog open={detailOpen} onOpenChange={setDetailOpen} product={selectedProduct} userName={profile?.name} onInvest={handleInvestFromDetail} />

      <Dialog open={claimDialogOpen} onOpenChange={setClaimDialogOpen}>
        <DialogContent className="max-w-md p-0 gap-0 overflow-hidden shadow-2xl">
          <div className="modal-heading">
            <div className="relative">
              <p className="text-[9px] uppercase tracking-[0.32em] text-primary/70 font-semibold">Pendapatan</p>
              <h2 className="text-lg font-heading font-bold mt-0.5">
                {claimed ? "Klaim Berhasil" : "Klaim Pendapatan"}
              </h2>
              <p className="text-[10px] text-primary/70 mt-0.5">
                {claimableInvestments.length} produk investasi aktif
              </p>
            </div>
          </div>

          <div className="bg-card px-5 pt-6 pb-6 mt-0 relative">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 mx-auto rounded-lg bg-secondary flex items-center justify-center shadow-none">
                {claimed ? <PartyPopper className="w-10 h-10 text-primary" /> : <Gift className="w-10 h-10 text-primary" />}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {claimed ? "Dana masuk ke saldo kamu" : "Total pendapatan siap diklaim"}
              </p>
              <p className="text-2xl font-heading font-bold text-primary break-all">
                {claimed ? "+" : ""}{formatCurrency(totalClaimable)}
              </p>
            </div>

            <div className="mt-5">
              {claimed ? (
                <Button onClick={() => setClaimDialogOpen(false)} variant="outline" className="w-full h-11 rounded-lg text-sm font-semibold">
                  Tutup
                </Button>
              ) : (
                <Button
                  onClick={() => handleClaimAll()}
                  disabled={isClaiming}
                  className="w-full h-11 text-sm font-semibold rounded-lg bg-secondary text-primary hover:opacity-95 shadow-none"
                >
                  <Coins className="w-4 h-4 mr-2" />
                  {isClaiming ? "Memproses..." : "Klaim Sekarang"}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Home;
