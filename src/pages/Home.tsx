import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Gift, PartyPopper, Coins, ChevronRight, TrendingUp, ShoppingBag, Zap,
} from "@/lib/icons";
import { Link, useSearchParams } from "react-router-dom";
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
import ProductCard from "@/components/ProductCard";
import WelcomeHero from "@/components/WelcomeHero";
import ProductDetailDialog from "@/components/ProductDetailDialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const Home = () => {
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


  return (
    <div className="pb-8 px-3">
      <div className="mt-4"><WelcomeHero signedIn /></div>
      <section className="py-6">
        <p className="text-xs text-primary">BERSAMA TERRACYCLE</p>
        <h2 className="mt-2 text-2xl leading-tight">Material bernilai kembali.<br />Komunitas tumbuh bersama.</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Jelajahi perangkat dan program yang tersedia, atau lihat perkembangan komunitas mitra Anda.</p>
        <Link to="/team" className="mt-4 inline-flex items-center gap-2 text-sm text-primary">Kenali tim saya <ChevronRight className="h-4 w-4" /></Link>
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

      {/* CATALOG */}
      <div className="mt-6 flex items-center justify-between mb-2.5">
        <h2 className="font-heading text-[16px] text-foreground">Katalog</h2>
        <Link to="/product" className="px-3 py-1.5 rounded-xl bg-secondary text-[11px] font-heading text-primary flex items-center gap-0.5">
          Semua <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
      {productList.length === 0 ? (
        <div className="glass p-6 text-center">
          <ShoppingBag className="w-8 h-8 text-primary/50 mx-auto mb-2" />
          <p className="text-[12px] text-foreground">Belum ada produk</p>
        </div>
      ) : (
        <div className="space-y-3">
          {productList.map((p) => (
            <ProductCard key={p.id} product={p} onViewDetail={handleViewDetail} onInvest={handleInvest} />
          ))}
        </div>
      )}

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
          <div className="relative bg-gradient-to-br from-[#1e40af] via-[#1d4ed8] to-[#2563eb] text-white px-5 pt-5 pb-8">
            <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
            <div className="absolute -left-6 -bottom-6 w-32 h-32 rounded-full bg-sky-300/15" />
            <div className="relative">
              <p className="text-[9px] uppercase tracking-[0.32em] text-white/70 font-semibold">Pendapatan</p>
              <h2 className="text-lg font-heading font-bold mt-0.5">
                {claimed ? "Klaim Berhasil" : "Klaim Pendapatan"}
              </h2>
              <p className="text-[10px] text-white/70 mt-0.5">
                {claimableInvestments.length} produk investasi aktif
              </p>
            </div>
          </div>

          <div className="bg-card px-5 pt-6 pb-6 -mt-3 rounded-t-3xl relative">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[#2563eb] to-[#1e40af] flex items-center justify-center shadow-lg shadow-blue-500/30">
                {claimed ? <PartyPopper className="w-10 h-10 text-white" /> : <Gift className="w-10 h-10 text-white" />}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {claimed ? "Dana masuk ke saldo kamu" : "Total pendapatan siap diklaim"}
              </p>
              <p className="text-2xl font-heading font-bold text-blue-600 break-all">
                {claimed ? "+" : ""}{formatCurrency(totalClaimable)}
              </p>
            </div>

            <div className="mt-5">
              {claimed ? (
                <Button onClick={() => setClaimDialogOpen(false)} variant="outline" className="w-full h-11 rounded-full text-sm font-semibold">
                  Tutup
                </Button>
              ) : (
                <Button
                  onClick={() => handleClaimAll()}
                  disabled={isClaiming}
                  className="w-full h-11 text-sm font-semibold rounded-full bg-gradient-to-br from-[#2563eb] to-[#1e40af] text-white hover:opacity-95 shadow-md shadow-blue-500/30"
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
