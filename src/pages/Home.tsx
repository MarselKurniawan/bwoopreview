import QuickActionGrid from "@/components/QuickActionGrid";
import { useState, useEffect } from "react";
import { Ticket, Share2, ChevronRight, TrendingUp, ArrowUpFromLine, Newspaper, Calendar } from "@/lib/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import RechargeDialog from "@/components/RechargeDialog";
import WithdrawDialog from "@/components/WithdrawDialog";
import DailyCheckinDialog from "@/components/DailyCheckinDialog";
import SpinWheelDialog from "@/components/SpinWheelDialog";
import CouponDialog from "@/components/CouponDialog";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type NewsItem = { id: string; title: string; summary: string; body: string; image_url: string | null; published_at: string };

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
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsOpen, setNewsOpen] = useState<NewsItem | null>(null);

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

  useEffect(() => {
    supabase.from("news_articles").select("id,title,summary,body,image_url,published_at").eq("is_active", true).order("published_at", { ascending: false }).order("id").then(({ data }) => setNews((data ?? []) as NewsItem[]));
  }, []);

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

      <div className="mb-2.5 mt-6 flex items-center gap-2"><h2 className="font-heading text-[16px] text-foreground">Berita & pembaruan</h2><span className="h-[3px] w-10 rounded-full bg-primary" /></div>
      {news.length === 0 ? (
        <div className="glass p-6 text-center"><Newspaper className="mx-auto mb-2 h-8 w-8 text-primary/50" /><p className="text-[12px] text-foreground">Belum ada berita</p></div>
      ) : (
        <div className="space-y-2.5">
          {news.map((item, index) => (
            <button key={item.id} onClick={() => setNewsOpen(item)} className="flex w-full items-center gap-3 rounded-2xl bg-card p-2.5 text-left shadow-card">
              <div className="flex h-[72px] w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary">{item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-cover" loading="lazy" /> : <Newspaper className="h-7 w-7 text-primary/60" />}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2"><span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 font-heading text-[11px] text-primary">{String(index + 1).padStart(2, "0")}</span><p className="line-clamp-2 text-[13px] leading-snug text-foreground">{item.title}</p></div>
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground"><Calendar className="h-3 w-3" />{new Date(item.published_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "medium" })}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}

      <Dialog open={!!newsOpen} onOpenChange={(open) => !open && setNewsOpen(null)}>
        <DialogContent>
          <div className="modal-heading"><DialogTitle>{newsOpen?.title}</DialogTitle></div>
          <div className="modal-section space-y-3">{newsOpen?.image_url && <img src={newsOpen.image_url} alt="" className="w-full rounded-lg" />}<p className="whitespace-pre-line text-[13px] text-foreground">{newsOpen?.body || newsOpen?.summary}</p></div>
        </DialogContent>
      </Dialog>

      <RechargeDialog open={rechargeOpen} onOpenChange={setRechargeOpen} onSuccess={loadData} />
      <WithdrawDialog open={withdrawOpen} onOpenChange={setWithdrawOpen} balance={profile?.balance || 0} onSuccess={loadData} />
      <DailyCheckinDialog open={checkinOpen} onOpenChange={setCheckinOpen} onSuccess={loadData} />
      <SpinWheelDialog open={spinOpen} onOpenChange={setSpinOpen} onSuccess={loadData} />
      <CouponDialog open={couponOpen} onOpenChange={setCouponOpen} onSuccess={loadData} prefillCode={couponPrefill} />
    </div>
  );
};

export default Home;
