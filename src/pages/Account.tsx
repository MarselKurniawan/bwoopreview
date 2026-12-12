import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SquaresFour } from "@phosphor-icons/react";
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
  ChevronRight,
  Clock,
  Gift,
  Lock,
  RefreshCw,
  TrendingUp,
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
    <div className="px-4 pb-8 pt-6">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">Ringkasan keuangan</p>
          <h1 className="mt-1 font-heading text-2xl text-foreground">Aset saya</h1>
          <p className="mt-1 text-xs text-muted-foreground">Saldo, pendapatan, dan produk dalam satu tempat.</p>
        </div>
        <Button variant="outline" size="icon" onClick={refreshData} disabled={refreshing} className="h-10 w-10 shrink-0 rounded-full bg-card" aria-label="Muat ulang aset"><RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /></Button>
      </header>

      <section aria-label="Ringkasan aset" className="overflow-hidden rounded-[1.75rem] border border-primary/20 bg-card shadow-card">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3">
          <Wallet className="h-4 w-4 text-primary" />
          <p className="text-xs font-semibold text-foreground">Dompet BWOO</p>
          <span className="ml-auto rounded-full bg-success-light px-2 py-1 text-[9px] font-semibold text-success">Saldo tersedia</span>
        </div>
        <div className="px-5 py-6">
          <p className="text-[11px] text-muted-foreground">Saldo yang dapat digunakan</p>
          <p className="mt-2 break-all font-heading text-3xl text-primary">{formatCurrency(profile?.balance || 0)}</p>
          <div className="mt-5 flex gap-2">
            <Button asChild className="h-10 flex-1 rounded-xl text-xs"><Link to="/home?action=recharge"><ArrowDownRight className="mr-1.5 h-4 w-4" />Isi saldo</Link></Button>
            <Button asChild variant="outline" className="h-10 flex-1 rounded-xl border-primary/25 text-xs text-primary hover:bg-secondary hover:text-primary"><Link to="/home?action=withdraw"><ArrowUpRight className="mr-1.5 h-4 w-4" />Tarik Dana</Link></Button>
          </div>
        </div>
        <div className="grid grid-cols-2 bg-primary text-primary-foreground">
          <div className="min-w-0 px-4 py-4">
            <p className="flex items-center gap-1.5 text-[10px] text-primary-foreground/75"><SquaresFour weight="duotone" className="h-3.5 w-3.5" />Nilai produk aktif</p>
            <p className="mt-2 break-all font-heading text-base">{formatCurrency(activePrincipal)}</p>
          </div>
          <div className="min-w-0 border-l border-primary-foreground/20 px-4 py-4">
            <p className="flex items-center gap-1.5 text-[10px] text-primary-foreground/75"><TrendingUp className="h-3.5 w-3.5" />Pendapatan total</p>
            <p className="mt-2 break-all font-heading text-base">{formatCurrency(profile?.total_income || 0)}</p>
          </div>
        </div>
      </section>

      {claimableInvestments.length > 0 && (
        <section className="mt-4 flex items-center gap-3 rounded-xl border border-success/25 bg-success-light p-3">
          <Gift className="h-6 w-6 shrink-0 text-success" />
          <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-success">{claimableInvestments.length} pendapatan siap diklaim</p><p className="mt-1 text-[11px] text-foreground">Total {formatCurrency(totalClaimable)}</p></div>
        </section>
      )}

      <section className="mt-7">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2"><h2 className="font-heading text-lg text-foreground">Produk saya</h2><span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-secondary px-1.5 text-[10px] font-semibold text-primary">{activeInvestments.length}</span></div>
          <Link to="/product" className="flex items-center gap-1 text-[11px] font-semibold text-primary">Katalog<ChevronRight className="h-3.5 w-3.5" /></Link>
        </div>

        {activeInvestments.length === 0 ? (
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-4 bg-secondary/60 px-5 py-6">
              <span className="flex h-14 w-14 shrink-0 rotate-[-8deg] items-center justify-center rounded-2xl bg-card text-primary shadow-card"><SquaresFour weight="duotone" className="h-7 w-7" /></span>
              <div><h3 className="font-heading text-sm text-foreground">Belum ada produk aktif</h3><p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Produk yang kamu miliki akan tampil di sini.</p></div>
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-4"><p className="text-[11px] text-muted-foreground">Temukan pilihan perangkat BWOO.</p><Button asChild size="sm" className="shrink-0 rounded-lg text-[11px]"><Link to="/product">Jelajahi produk<ChevronRight className="ml-1 h-3 w-3" /></Link></Button></div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeInvestments.map((investment) => {
              const isLocked = (investment as any).profit_mode === "locked";
              const canClaim = !isLocked && canClaimToday(investment.last_claimed_at, investment.created_at);
              const accruedTotal = investment.daily_income * Math.max(0, investment.validity - investment.days_remaining);
              return (
                <article key={investment.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
                  <div className="flex items-center justify-between gap-2 bg-secondary/60 px-4 py-2.5"><span className="flex items-center gap-1.5 text-[10px] font-semibold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-success" />Produk aktif</span><span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Clock className="h-3 w-3" />{investment.days_remaining} hari tersisa</span></div>
                  <div className="flex gap-3 px-4 pb-3 pt-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-secondary text-primary"><SquaresFour weight="duotone" className="h-7 w-7" /></span>
                    <div className="min-w-0"><h3 className="font-heading text-[15px] text-foreground">{investment.product_name}</h3><p className="mt-1 text-[10px] text-muted-foreground">Nilai produk</p><p className="mt-0.5 break-all text-sm font-semibold text-primary">{formatCurrency(investment.amount)}</p></div>
                  </div>
                  <dl className="mx-4 mb-4 divide-y divide-dashed divide-border">
                    {[{ label: isLocked ? "Pendapatan terakumulasi" : "Pendapatan harian", value: isLocked ? accruedTotal : investment.daily_income }, { label: isLocked ? "Payout akhir kontrak" : "Pendapatan diperoleh", value: isLocked ? investment.total_income : investment.total_earned }].map((item) => <div key={item.label} className="flex items-center justify-between gap-3 py-2.5"><dt className="text-[11px] text-muted-foreground">{item.label}</dt><dd className="break-all text-right text-xs font-semibold text-foreground">{formatCurrency(item.value)}</dd></div>)}
                  </dl>
                  <div className="border-t border-dashed border-border p-3">
                    {isLocked ? (
                      <div className="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-muted text-[11px] font-semibold text-muted-foreground"><Lock className="h-4 w-4 shrink-0" />Payout otomatis di akhir kontrak</div>
                    ) : canClaim ? (
                      <Button onClick={() => handleOpenClaimDialog(investment)} className="h-11 w-full rounded-xl text-xs font-bold"><Gift className="mr-2 h-4 w-4" />Klaim {formatCurrency(investment.daily_income)}</Button>
                    ) : (
                      <div className="flex min-h-10 flex-wrap items-center justify-center gap-2 rounded-xl bg-secondary text-[11px] font-semibold text-primary"><Clock className="h-4 w-4" />Klaim berikutnya <ProfitCountdown lastClaimedAt={investment.last_claimed_at} createdAt={investment.created_at} /></div>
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
