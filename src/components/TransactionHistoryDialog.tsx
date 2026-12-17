import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarCheck,
  Coins,
  Gift,
  Loader2,
  ReceiptText,
  Ticket,
  TrendingUp,
  Users,
  Wallet,
} from "@/lib/icons";
import { useAuth } from "@/hooks/useAuth";
import { getTransactions, formatCurrency, Transaction } from "@/lib/database";
import {
  earningCategoryOf,
  filterEarnings,
  transactionsForHistory,
  type EarningCategory,
  type EarningFilter,
  type HistoryKind,
} from "@/lib/transactionHistory";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: HistoryKind;
}

const HISTORY_COPY: Record<HistoryKind, {
  eyebrow: string;
  title: string;
  description: string;
  totalLabel: string;
  empty: string;
}> = {
  deposit: {
    eyebrow: "01 · DANA MASUK",
    title: "Isi Ulang",
    description: "Catatan pengisian saldo dan status pembayaranmu.",
    totalLabel: "Isi ulang berhasil",
    empty: "Belum ada isi ulang",
  },
  withdraw: {
    eyebrow: "02 · DANA KELUAR",
    title: "Penarikan",
    description: "Pantau nominal, tujuan, dan status pencairan dana.",
    totalLabel: "Penarikan berhasil",
    empty: "Belum ada penarikan",
  },
  earning: {
    eyebrow: "03 · HASIL & REWARD",
    title: "Pendapatan",
    description: "Profit, kupon, check-in, rabat, dan roda putar.",
    totalLabel: "Pendapatan berhasil",
    empty: "Belum ada pendapatan",
  },
};

const EARNING_LABELS: Record<EarningCategory, string> = {
  profit: "Profit",
  coupon: "Kode Kupon",
  checkin: "Check-in",
  rabat: "Rabat",
  spin: "Roda Putar",
};

const EARNING_FILTERS: { value: EarningFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "profit", label: "Profit" },
  { value: "coupon", label: "Kode Kupon" },
  { value: "checkin", label: "Check-in" },
  { value: "rabat", label: "Rabat" },
  { value: "spin", label: "Roda Putar" },
];

const isSuccessful = (status: string) => ["approved", "completed", "success"].includes(status?.toLowerCase());

const statusWord = (status: string) => {
  const value = status?.toLowerCase();
  if (isSuccessful(value)) return "Berhasil";
  if (["pending", "processing"].includes(value)) return "Diproses";
  if (value === "refunded") return "Refund";
  if (["rejected", "failed"].includes(value)) return "Gagal";
  return status || "—";
};

const StatusBadge = ({ status }: { status: string }) => {
  const value = status?.toLowerCase();
  const style = isSuccessful(value)
    ? "bg-secondary text-primary"
    : ["pending", "processing"].includes(value)
      ? "bg-warning/10 text-warning"
      : "bg-muted text-muted-foreground";
  return <span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${style}`}>{statusWord(status)}</span>;
};

const cleanDeposit = (tx: Transaction) => {
  const raw = tx.description || "";
  const inParens = raw.match(/\(([^)]+)\)/)?.[1];
  const method = (inParens || tx.payment_method || raw.replace(/deposit\s*via\s*/i, "").replace(/wijayapay|paylabs/gi, "").trim())
    .replace(/wijayapay|paylabs/gi, "")
    .replace(/[-–—|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return method ? `Via ${method}` : "Pengisian saldo BWOO";
};

const cleanWithdraw = (tx: Transaction) => {
  const raw = tx.description || "";
  let destination = raw.split(/\bke\s/i).pop() || "";
  destination = destination.replace(/\(.*?\)/g, "").replace(/[-–—|]/g, " ").replace(/\s+/g, " ").trim();
  return destination || tx.payment_method || "Tujuan penarikan belum tercatat";
};

const earningIcon = (category: EarningCategory) => {
  if (category === "profit") return TrendingUp;
  if (category === "coupon") return Ticket;
  if (category === "checkin") return CalendarCheck;
  if (category === "rabat") return Users;
  return Gift;
};

const TransactionCard = ({ tx, kind }: { tx: Transaction; kind: HistoryKind }) => {
  const category = kind === "earning" ? earningCategoryOf(tx.type) : null;
  const Icon = kind === "deposit"
    ? ArrowDownToLine
    : kind === "withdraw"
      ? ArrowUpFromLine
      : category
        ? earningIcon(category)
        : Coins;
  const title = kind === "deposit" ? "Isi Ulang Saldo" : kind === "withdraw" ? "Tarik Dana" : EARNING_LABELS[category || "profit"];
  const detail = kind === "deposit"
    ? cleanDeposit(tx)
    : kind === "withdraw"
      ? cleanWithdraw(tx)
      : tx.description || "Reward BWOO";

  return (
    <article className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-card">
      <span className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-primary" aria-hidden="true" />
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-[13px] font-bold text-foreground">{title}</h3>
              <p className="mt-1 break-words text-[10px] leading-relaxed text-muted-foreground">{detail}</p>
            </div>
            <StatusBadge status={tx.status} />
          </div>
          <div className="mt-3 flex items-end justify-between gap-3 border-t border-dashed border-border pt-3">
            <time className="text-[9px] leading-relaxed text-muted-foreground" dateTime={tx.created_at}>
              {new Date(tx.created_at).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
            <p className={`break-all text-right text-sm font-bold ${kind === "withdraw" ? "text-foreground" : "text-primary"}`}>
              {kind === "withdraw" ? "−" : "+"}{formatCurrency(tx.amount)}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
};

const TransactionHistoryDialog = ({ open, onOpenChange, kind }: Props) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [earningFilter, setEarningFilter] = useState<EarningFilter>("all");
  const copy = HISTORY_COPY[kind];

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    setLoadError(false);
    setEarningFilter("all");
    let active = true;
    getTransactions(user.id)
      .then((rows) => { if (active) setTransactions(rows); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, user, kind]);

  const historyRows = useMemo(
    () => transactionsForHistory(transactions, kind),
    [transactions, kind],
  );
  const visibleRows = useMemo(
    () => kind === "earning" ? filterEarnings(historyRows, earningFilter) : historyRows,
    [historyRows, kind, earningFilter],
  );
  const successfulTotal = visibleRows
    .filter((transaction) => isSuccessful(transaction.status))
    .reduce((total, transaction) => total + Number(transaction.amount || 0), 0);
  const HeroIcon = kind === "deposit" ? ArrowDownToLine : kind === "withdraw" ? ArrowUpFromLine : TrendingUp;

  const listContent = () => {
    if (loadError) {
      return (
        <div className="px-6 py-14 text-center" role="alert">
          <p className="text-xs font-semibold text-primary">Riwayat belum bisa dimuat</p>
          <p className="mt-2 text-[11px] text-muted-foreground">Tutup lalu buka kembali untuk mencoba.</p>
        </div>
      );
    }
    if (loading) {
      return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
    }
    if (visibleRows.length === 0) {
      return (
        <div className="px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-primary">
            <ReceiptText className="h-7 w-7" />
          </span>
          <p className="mt-4 text-sm font-bold text-foreground">
            {kind === "earning" && earningFilter !== "all" ? `Belum ada ${EARNING_LABELS[earningFilter]}` : copy.empty}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">Catatan baru akan muncul otomatis di sini.</p>
        </div>
      );
    }
    return (
      <div className="space-y-3 px-4 pb-6 pt-1">
        {visibleRows.map((transaction) => <TransactionCard key={transaction.id} tx={transaction} kind={kind} />)}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(84dvh,720px)] max-w-md flex-col gap-0 overflow-hidden p-0 shadow-card">
        <header className="relative shrink-0 overflow-hidden bg-primary px-5 pb-6 pt-7 text-primary-foreground">
          <span className="absolute -right-10 -top-16 h-40 w-40 rounded-full border-[22px] border-primary-foreground/10" aria-hidden="true" />
          <span className="absolute -bottom-12 right-24 h-28 w-28 rounded-full bg-primary-glow/30 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-center gap-3 pr-8">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-foreground/15">
              <HeroIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[9px] font-bold tracking-[0.18em] text-primary-foreground/75">BWOO · {copy.eyebrow}</p>
              <DialogTitle className="mt-1 text-2xl text-primary-foreground">{copy.title}</DialogTitle>
            </div>
          </div>
          <DialogDescription className="relative mt-3 max-w-[290px] text-[11px] leading-relaxed text-primary-foreground/80">
            {copy.description}
          </DialogDescription>
        </header>

        <div className="flex min-h-0 flex-1 flex-col bg-background">
          <div className="grid shrink-0 grid-cols-[1fr_auto] gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">{copy.totalLabel}</p>
              <p className="mt-1 break-all text-lg font-bold text-primary">{formatCurrency(successfulTotal)}</p>
            </div>
            <div className="rounded-xl bg-secondary px-3 py-2 text-center">
              <Wallet className="mx-auto h-4 w-4 text-primary" />
              <p className="mt-1 text-sm font-bold text-foreground">{visibleRows.length}</p>
              <p className="text-[8px] text-muted-foreground">catatan</p>
            </div>
          </div>

          {kind === "earning" && (
            <div className="shrink-0 border-b border-border py-3">
              <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="group" aria-label="Kategori pendapatan">
                {EARNING_FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={earningFilter === filter.value}
                    onClick={() => setEarningFilter(filter.value)}
                    className={`shrink-0 rounded-full border px-3 py-2 text-[10px] font-semibold transition-colors ${
                      earningFilter === filter.value
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-4">
            <p className="text-[11px] font-bold text-foreground">Catatan terbaru</p>
            <p className="text-[9px] text-muted-foreground">Yang berhasil masuk ke total</p>
          </div>
          <ScrollArea className="min-h-0 flex-1">
            {listContent()}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TransactionHistoryDialog;
