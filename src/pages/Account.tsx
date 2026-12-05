import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ClaimRewardDialog from "@/components/ClaimRewardDialog";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { userFriendlyError } from "@/lib/utils";
import { isCreditTransaction } from "@/lib/transactionDirection";
import {
  canClaimToday,
  formatCurrency,
  getInvestments,
  getNextClaimDelayMs,
  getTransactions,
  Investment,
  processReferralRabat,
  Transaction,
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
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [selectedInvestment, setSelectedInvestment] = useState<Investment | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    const [txData, invData] = await Promise.all([getTransactions(user.id), getInvestments(user.id)]);
    setTransactions(txData);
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

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "recharge": return <ArrowUpRight className="h-4 w-4" />;
      case "withdraw": return <ArrowDownRight className="h-4 w-4" />;
      case "income": return <TrendingUp className="h-4 w-4" />;
      case "commission":
      case "rabat": return <Users className="h-4 w-4" />;
      case "invest": return <Recycle className="h-4 w-4" />;
      default: return <Wallet className="h-4 w-4" />;
    }
  };

  const getTransactionLabel = (type: string) => {
    const labels: Record<string, string> = {
      recharge: "Isi Ulang",
      withdraw: "Penarikan",
      invest: "Pembelian Produk",
      income: "Pendapatan Harian",
      commission: "Komisi Tim",
      rabat: "Rabat Harian",
      admin_credit: "Penambahan Saldo Admin",
      admin_debit: "Pengurangan Saldo Admin",
    };
    return labels[type] || type;
  };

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
      <section className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Portofolio</p>
          <h1 className="mt-1 font-heading text-[30px] leading-tight text-foreground">Aset saya</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">Semua produk dan catatan dana dalam satu tempat.</p>
        </div>
        <Button variant="outline" size="icon" onClick={refreshData} disabled={refreshing} className="h-11 w-11 shrink-0 rounded-2xl bg-card" aria-label="Muat ulang aset">
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
        </Button>
      </section>

      <section className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-card">
        <div className="relative p-5">
          <div className="absolute right-5 top-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary"><Wallet className="h-6 w-6" /></div>
          <p className="text-[11px] text-muted-foreground">Nilai produk aktif</p>
          <p className="mt-2 max-w-[75%] break-all font-heading text-[30px] leading-tight text-foreground">{formatCurrency(activePrincipal)}</p>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-[10px] font-semibold text-primary">
            <Package className="h-3.5 w-3.5" />{activeInvestments.length} produk berjalan
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-border bg-secondary/40">
          {[
            { label: "Pendapatan", value: profile?.total_income || 0 },
            { label: "Isi ulang", value: profile?.total_recharge || 0 },
            { label: "Penarikan", value: profile?.total_withdraw || 0 },
          ].map((item, index) => (
            <div key={item.label} className={`min-w-0 p-3 ${index > 0 ? "border-l border-border" : ""}`}>
              <p className="text-[9px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
              <p className="mt-1 break-all font-heading text-[12px] leading-tight text-foreground">{formatCurrency(item.value)}</p>
            </div>
          ))}
        </div>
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
                <article key={investment.id} className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-card">
                  <div className="flex items-center gap-3 p-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary font-heading text-lg text-primary">{String(index + 1).padStart(2, "0")}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-heading text-[15px] text-foreground">{investment.product_name}</h3>
                      <p className="mt-1 text-[10px] text-muted-foreground">Berakhir dalam {investment.days_remaining} hari</p>
                    </div>
                    <span className="rounded-full bg-success-light px-2.5 py-1 text-[9px] font-bold text-success">Aktif</span>
                  </div>

                  <div className="grid grid-cols-3 border-y border-border bg-muted/35">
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

      <TransactionLog transactions={transactions} getIcon={getTransactionIcon} getLabel={getTransactionLabel} />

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

const PAGE_SIZE = 8;

const TransactionLog = ({
  transactions,
  getIcon,
  getLabel,
}: {
  transactions: Transaction[];
  getIcon: (type: string) => JSX.Element;
  getLabel: (type: string) => string;
}) => {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const filtered = useMemo(() => {
    if (filter === "all") return transactions;
    if (filter === "in") return transactions.filter((transaction) => isCreditTransaction(transaction.type));
    return transactions.filter((transaction) => !isCreditTransaction(transaction.type));
  }, [transactions, filter]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const statusClass = (status: string) => {
    if (status === "success") return "bg-success-light text-success";
    if (status === "rejected") return "bg-destructive/10 text-destructive";
    return "bg-secondary text-primary";
  };
  const statusLabel = (status: string) => ({ success: "Berhasil", pending: "Diproses", rejected: "Ditolak" }[status] || status);

  return (
    <section className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-card">
      <div className="p-4 pb-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Aktivitas dana</p>
        <h2 className="mt-1 font-heading text-xl text-foreground">Riwayat transaksi</h2>
        <div className="mt-3 grid grid-cols-3 border-b border-border">
          {([
            { key: "all", label: "Semua" },
            { key: "in", label: "Masuk" },
            { key: "out", label: "Keluar" },
          ] as const).map((item) => (
            <button
              key={item.key}
              onClick={() => { setFilter(item.key); setPage(1); }}
              className={`border-b-[3px] py-2.5 text-[11px] font-semibold transition-colors ${filter === item.key ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
            >{item.label}</button>
          ))}
        </div>
      </div>

      <div className="p-3">
        {pageItems.length === 0 ? (
          <div className="py-10 text-center">
            <Wallet className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-3 text-xs font-semibold text-foreground">Belum ada transaksi</p>
            <p className="mt-1 text-[10px] text-muted-foreground">Aktivitas dana Anda akan tampil di sini.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {pageItems.map((transaction) => {
              const isPositive = isCreditTransaction(transaction.type);
              const date = new Date(transaction.created_at);
              return (
                <div key={transaction.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isPositive ? "bg-success-light text-success" : "bg-destructive/10 text-destructive"}`}>{getIcon(transaction.type)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-foreground">{getLabel(transaction.type)}</p>
                    <p className="mt-0.5 text-[9px] text-muted-foreground">{date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })} · {date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`break-all font-heading text-[12px] ${isPositive ? "text-success" : "text-destructive"}`}>{isPositive ? "+" : "-"}{formatCurrency(transaction.amount)}</p>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[8px] font-bold ${statusClass(transaction.status)}`}>{statusLabel(transaction.status)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
            <p className="text-[10px] text-muted-foreground">Halaman {currentPage} dari {totalPages}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} aria-label="Halaman sebelumnya"><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} aria-label="Halaman berikutnya"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Account;
