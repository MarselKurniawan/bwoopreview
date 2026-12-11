import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ClaimRewardDialog from "@/components/ClaimRewardDialog";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { userFriendlyError } from "@/lib/utils";
import {
  canClaimToday,
  formatCurrency,
  getInvestments,
  getNextClaimDelayMs,
  Investment,
  processReferralRabat,
} from "@/lib/database";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Lock,
  Package,
  Recycle,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from "@/lib/icons";

const Account = () => {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [selectedInvestment, setSelectedInvestment] = useState<Investment | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    const invData = await getInvestments(user.id);
    setInvestments(invData);
    await refreshProfile();
    setRefreshing(false);
  }, [user, refreshProfile]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const activeInvestments = investments.filter((investment) => investment.status === "active");
  const activePrincipal = activeInvestments.reduce((sum, investment) => sum + investment.amount, 0);
  const claimableInvestments = activeInvestments.filter(
    (investment) => (investment as any).profit_mode !== "locked" && canClaimToday(investment.last_claimed_at, investment.created_at),
  );
  const totalClaimable = claimableInvestments.reduce((sum, investment) => sum + investment.daily_income, 0);

  const handleOpenClaimDialog = (investment: Investment) => {
    setSelectedInvestment(investment);
    setClaimDialogOpen(true);
  };

  const handleClaim = async () => {
    if (!selectedInvestment || !user || !profile) return null;
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data, error } = await supabase.rpc("claim_investment_atomic" as any, { _investment_id: selectedInvestment.id });
      if (error) throw error;
      const res = data as any;
      if (!res?.claimed) {
        toast({
          title: res?.reason === "not_active" ? "Produk Tidak Aktif" : "Belum Bisa Diklaim",
          description: res?.reason === "not_active" ? "Produk ini sudah selesai atau tidak aktif." : "Jadwal klaim belum tiba atau siklus ini sudah diproses.",
        });
        await refreshData();
        return null;
      }
      const result = { amount: Number(res.amount) };
      await processReferralRabat(user.id, result.amount);
      await refreshData();
      toast({ title: "Klaim Berhasil", description: `Anda mendapatkan ${formatCurrency(result.amount)} dari ${selectedInvestment.product_name}.` });
      return result.amount;
    } catch (error) {
      const friendly = userFriendlyError(error, "Klaim Profit");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
      return null;
    }
  };

  return (
    <div className="space-y-5 px-4 pb-8 pt-5">
      <section className="rounded-2xl bg-gradient-night p-5 text-primary-foreground">
        <div className="flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-[0.2em] opacity-65">Portofolio BWOO</p><h1 className="mt-1 font-heading text-2xl">Aset saya</h1></div><Button variant="ghost" size="icon" onClick={refreshData} disabled={refreshing} className="h-10 w-10 rounded-xl bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground" aria-label="Muat ulang aset"><RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /></Button></div>
        <div className="mt-6 border-t border-primary-foreground/20 pt-4"><p className="text-[11px] opacity-65">Nilai produk aktif</p><p className="mt-1 break-all font-heading text-3xl">{formatCurrency(activePrincipal)}</p></div>
        <div className="mt-4 flex items-center gap-2 text-[11px]"><Package className="h-4 w-4 text-primary-glow" />{activeInvestments.length} produk berjalan</div>
      </section>
      <section className="grid grid-cols-2 gap-2">
        {[{label: "Saldo tersedia", value: profile?.balance || 0, icon: Wallet}, {label: "Pendapatan total", value: profile?.total_income || 0, icon: TrendingUp}].map(({label, value, icon: Icon}) => <div key={label} className="rounded-xl border border-border bg-card p-3"><Icon className="mb-3 h-5 w-5 text-primary" /><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 break-all font-heading text-base">{formatCurrency(value)}</p></div>)}
      </section>

      {claimableInvestments.length > 0 && (
        <section className="flex items-center gap-3 rounded-2xl bg-primary p-4 text-primary-foreground shadow-elegant">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15"><Gift className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold">{claimableInvestments.length} pendapatan siap diklaim</p>
            <p className="mt-0.5 text-[11px] text-primary-foreground/75">Total {formatCurrency(totalClaimable)}</p>
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Kontrak berjalan</p>
            <h2 className="mt-1 font-heading text-xl text-foreground">Produk saya</h2>
          </div>
          <Link to="/product" className="flex items-center gap-1 text-[11px] font-semibold text-primary">Lihat katalog<ChevronRight className="h-3.5 w-3.5" /></Link>
        </div>

        {activeInvestments.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-primary/30 bg-card/75 px-5 py-9 text-center shadow-card">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-primary"><Package className="h-8 w-8" /></span>
            <h3 className="mt-4 font-heading text-base text-foreground">Belum ada produk aktif</h3>
            <p className="mx-auto mt-1 max-w-xs text-[11px] leading-relaxed text-muted-foreground">Pilih produk dari katalog untuk mulai membangun portofolio Anda.</p>
            <Button asChild className="mt-4 rounded-xl"><Link to="/product">Jelajahi produk</Link></Button>
          </div>
        ) : (
          <div className="space-y-3">
            {activeInvestments.map((investment, index) => {
              const isLocked = (investment as any).profit_mode === "locked";
              const canClaim = !isLocked && canClaimToday(investment.last_claimed_at, investment.created_at);
              const accruedTotal = investment.daily_income * Math.max(0, investment.validity - investment.days_remaining);
              return (
                <article key={investment.id} className="relative overflow-hidden rounded-2xl border-l-4 border-primary bg-card shadow-card">
                  <div className="flex items-center gap-3 p-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Package className="h-6 w-6" /></span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-heading text-[15px] text-foreground">{investment.product_name}</h3>
                      <p className="mt-1 text-[10px] text-muted-foreground">Berakhir dalam {investment.days_remaining} hari</p>
                    </div>
                    <span className="rounded-full bg-success-light px-2.5 py-1 text-[9px] font-bold text-success">Aktif</span>
                  </div>

                  <div className="mx-3 grid grid-cols-3 rounded-xl bg-secondary/40">
                    {[
                      { label: "Modal", value: investment.amount },
                      { label: isLocked ? "Akrual" : "Harian", value: isLocked ? accruedTotal : investment.daily_income },
                      { label: isLocked ? "Payout" : "Diperoleh", value: isLocked ? investment.total_income : investment.total_earned },
                    ].map((item, itemIndex) => (
                      <div key={item.label} className={`min-w-0 p-3 ${itemIndex > 0 ? "border-l border-border" : ""}`}>
                        <p className="text-[9px] text-muted-foreground">{item.label}</p>
                        <p className="mt-1 break-all font-heading text-[11px] leading-tight text-foreground">{formatCurrency(item.value)}</p>
                      </div>
                    ))}
                  </div>

                  <div className="p-3">
                    {isLocked ? (
                      <div className="flex h-10 items-center justify-center gap-2 rounded-xl bg-muted text-[11px] font-semibold text-muted-foreground"><Lock className="h-4 w-4" />Payout otomatis di akhir kontrak</div>
                    ) : canClaim ? (
                      <Button onClick={() => handleOpenClaimDialog(investment)} className="h-11 w-full rounded-xl text-xs font-bold"><Gift className="mr-2 h-4 w-4" />Klaim {formatCurrency(investment.daily_income)}</Button>
                    ) : (
                      <div className="flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary text-[11px] font-semibold text-primary"><Clock className="h-4 w-4" />Klaim berikutnya <ProfitCountdown lastClaimedAt={investment.last_claimed_at} createdAt={investment.created_at} /></div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>


      <ClaimRewardDialog
        open={claimDialogOpen}
        onOpenChange={setClaimDialogOpen}
        amount={selectedInvestment?.daily_income || 0}
        productName={selectedInvestment?.product_name || ""}
        onClaim={handleClaim}
      />
    </div>
  );
};

const formatCountdown = (ms: number) => {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const pad = (value: number) => value.toString().padStart(2, "0");
  return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
};

const ProfitCountdown = ({ lastClaimedAt, createdAt }: { lastClaimedAt: string | null; createdAt: string }) => {
  const [remaining, setRemaining] = useState(() => getNextClaimDelayMs(lastClaimedAt, createdAt));
  useEffect(() => {
    const interval = setInterval(() => setRemaining(getNextClaimDelayMs(lastClaimedAt, createdAt)), 1000);
    return () => clearInterval(interval);
  }, [lastClaimedAt, createdAt]);
  return <span className="font-mono font-bold tabular-nums">{formatCountdown(remaining)}</span>;
};

export default Account;
