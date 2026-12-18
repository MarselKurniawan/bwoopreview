import QuickActionGrid from "@/components/QuickActionGrid";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ticket, Share2, TrendingUp, ArrowUpFromLine } from "@/lib/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import RechargeDialog from "@/components/RechargeDialog";
import WithdrawDialog from "@/components/WithdrawDialog";
import DailyCheckinDialog from "@/components/DailyCheckinDialog";
import SpinWheelDialog from "@/components/SpinWheelDialog";
import CouponDialog from "@/components/CouponDialog";
import { supabase } from "@/integrations/supabase/client";
import HomeNewsroom, { type HomeNewsItem } from "@/components/HomeNewsroom";

type NewsItem = HomeNewsItem;

const NightCountdown = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const end = new Date(now); end.setHours(20, 0, 0, 0); if (end.getTime() <= now) end.setDate(end.getDate() + 1);
  const left = Math.floor((end.getTime() - now) / 1000); const f = (n: number) => String(n).padStart(2, "0");
  return <>{f(Math.floor(left / 3600))}:{f(Math.floor(left % 3600 / 60))}:{f(left % 60)}</>;
};

const Home = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile, refreshProfile } = useAuth();
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [spinOpen, setSpinOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponPrefill, setCouponPrefill] = useState("");
  const { data: news = [], isError: newsError, refetch: reloadNews } = useQuery({ queryKey: ["articles", "home"], queryFn: async () => {
    const { data, error } = await supabase.from("news_articles").select("id,title,summary,body,image_url,published_at").eq("is_active", true).order("published_at", { ascending: false }).order("id").limit(100);
    if (error) throw error; return (data || []) as NewsItem[];
  } });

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

  const loadData = async () => { await refreshProfile(); };

  return (
    <div className="px-3 pb-8">
      <button type="button" onClick={() => setCouponOpen(true)} className="relative mt-4 w-full overflow-hidden rounded-2xl bg-[image:var(--gradient-primary)] p-4 text-left text-primary-foreground shadow-elegant">
        <Ticket className="absolute right-4 top-4 h-11 w-11 text-primary-glow" />
        <p className="font-heading text-[12px] text-[hsl(var(--highlight))]">Kupon Malam · hadiah harian</p>
        <p className="mt-1 font-heading text-[18px] leading-tight">Kode kupon setiap malam</p>
        <p className="mt-1 text-[12px] opacity-80">Kupon baru pukul 20:00 WIB · dalam <span className="font-heading text-[hsl(var(--highlight))] tabular-nums"><NightCountdown /></span></p>
        <p className="mt-2 pr-16 font-heading text-[12px]">Buka kupon · masukkan huruf · klaim bonus</p>
      </button>

      <section className="mt-3 rounded-2xl bg-[image:var(--gradient-primary)] p-4 text-primary-foreground">
        <div className="flex gap-3">
          <Share2 className="h-9 w-9 shrink-0 text-primary-foreground" />
          <div><p className="font-heading text-[16px]">Undang teman, raih bonus</p><p className="text-[12px] opacity-75">Dapatkan rabat harian setiap teman yang kamu undang aktif berinvestasi.</p></div>
        </div>
        <button onClick={() => navigate("/team")} className="mt-3 inline-flex h-9 items-center gap-2 rounded-2xl bg-card px-4 font-heading text-[13px] text-primary"><Share2 className="h-4 w-4" /> Undang sekarang</button>
      </section>

      <section aria-label="Aksi dana" className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => setRechargeOpen(true)} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-card"><TrendingUp className="h-4 w-4" /> Isi saldo</button>
        <button onClick={() => setWithdrawOpen(true)} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-primary/20 bg-card text-xs font-semibold text-primary shadow-card"><ArrowUpFromLine className="h-4 w-4" /> Tarik Dana</button>
      </section>

      <div className="mb-2.5 mt-5 flex items-center gap-2"><h2 className="font-heading text-[16px] text-foreground">Akses cepat</h2><span className="h-[3px] w-10 rounded-full bg-primary" /></div>
      <QuickActionGrid />

      {newsError ? <div className="mt-7 rounded-2xl border p-5 text-sm">Berita belum dapat dimuat. <button className="text-primary" onClick={() => void reloadNews()}>Coba lagi</button></div> : <HomeNewsroom items={news} />}

      <RechargeDialog open={rechargeOpen} onOpenChange={setRechargeOpen} onSuccess={loadData} />
      <WithdrawDialog open={withdrawOpen} onOpenChange={setWithdrawOpen} balance={profile?.balance || 0} onSuccess={loadData} />
      <DailyCheckinDialog open={checkinOpen} onOpenChange={setCheckinOpen} onSuccess={loadData} />
      <SpinWheelDialog open={spinOpen} onOpenChange={setSpinOpen} onSuccess={loadData} />
      <CouponDialog open={couponOpen} onOpenChange={setCouponOpen} onSuccess={loadData} prefillCode={couponPrefill} />
    </div>
  );
};

export default Home;
