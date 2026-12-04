import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Users, TrendingUp, Calendar, Percent } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getTransactions, formatCurrency, Transaction } from "@/lib/database";

const CommissionHistory = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (user) {
        setIsLoading(true);
        const txData = await getTransactions(user.id);
        // Filter only commission and rabat transactions
        const referralTx = txData.filter(t => t.type === 'commission' || t.type === 'rabat');
        setTransactions(referralTx);
        setIsLoading(false);
      }
    };
    loadData();
  }, [user]);

  const commissionTransactions = transactions.filter(t => t.type === 'commission');
  const rabatTransactions = transactions.filter(t => t.type === 'rabat');

  const totalCommission = commissionTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalRabat = rabatTransactions.reduce((sum, t) => sum + t.amount, 0);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const TransactionItem = ({ tx }: { tx: Transaction }) => (
    <div className="flex items-center gap-3 rounded-xl bg-card p-3 shadow-card">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
        {tx.type === 'commission' ? <Users className="h-4 w-4" /> : <Percent className="h-4 w-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-foreground">{tx.description}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground"><Calendar className="h-3 w-3" />{formatDate(tx.created_at)}</p>
      </div>
      <div className="text-right">
        <p className="font-heading text-[13px] text-primary">+{formatCurrency(tx.amount)}</p>
        <span className={`rounded-md px-1.5 py-0.5 text-[9px] ${tx.type === 'commission' ? 'bg-success/10 text-success' : 'bg-secondary text-primary'}`}>
          {tx.type === 'commission' ? 'Komisi' : 'Rabat'}
        </span>
      </div>
    </div>
  );

  const [tab, setTab] = useState<'all' | 'commission' | 'rabat'>('all');
  const list = tab === 'all' ? transactions : tab === 'commission' ? commissionTransactions : rabatTransactions;
  const tabs = [
    { key: 'all' as const, label: 'Semua', n: transactions.length },
    { key: 'commission' as const, label: 'Komisi', n: commissionTransactions.length },
    { key: 'rabat' as const, label: 'Rabat', n: rabatTransactions.length },
  ];

  return (
    <div className="min-h-screen space-y-4 px-3 pb-10 pt-4">
      <div className="flex items-center gap-3 rounded-2xl border border-card/70 bg-card/40 p-3 shadow-card backdrop-blur-md">
        <button onClick={() => navigate(-1)} aria-label="Kembali"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-[17px] text-foreground">Komisi & Rabat</h1>
          <p className="text-[11px] text-muted-foreground">Penghasilan dari tim Anda</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-card text-primary shadow-sm"><TrendingUp className="h-5 w-5" /></span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[
          { n: '01', label: 'Total Komisi', v: profile?.team_income || totalCommission, c: commissionTransactions.length, icon: Users, tint: 'text-success bg-success/10' },
          { n: '02', label: 'Total Rabat', v: profile?.rabat_income || totalRabat, c: rabatTransactions.length, icon: Percent, tint: 'text-primary bg-secondary' },
        ].map((k) => (
          <div key={k.n} className="relative rounded-xl bg-card p-3 pt-8 shadow-card">
            <span className={`absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-[9px] ${k.tint}`}>{k.n}</span>
            <k.icon className="absolute right-3 top-3 h-4 w-4 text-primary" />
            <p className="text-[11px] text-muted-foreground">{k.label}</p>
            <p className="break-all font-heading text-[16px] text-primary">{formatCurrency(k.v)}</p>
            <p className="text-[10px] text-muted-foreground">{k.c} transaksi</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-card p-3 text-[11px] leading-relaxed text-muted-foreground shadow-card">
        <p className="mb-1 flex items-center gap-2 font-heading text-[13px] text-foreground">Cara mendapatkan <span className="h-[3px] w-8 rounded-full bg-primary" /></p>
        <p><span className="text-foreground">Komisi:</span> saat bawahan membeli produk (2–10% dari harga).</p>
        <p><span className="text-foreground">Rabat:</span> setiap hari dari profit bawahan (2–5% dari profit harian).</p>
      </div>

      <div>
        <div className="mb-2.5 flex items-center gap-2">
          <h2 className="font-heading text-[16px] text-foreground">Riwayat</h2>
          <span className="h-[3px] w-10 rounded-full bg-primary" />
        </div>
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-card p-1 shadow-card">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`rounded-lg py-2 text-[12px] ${tab === t.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
              {t.label} ({t.n})
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {isLoading ? (
            <div className="py-8 text-center"><div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /><p className="text-sm text-muted-foreground">Memuat data...</p></div>
          ) : list.length === 0 ? (
            <div className="rounded-xl bg-card py-8 text-center shadow-card">
              <Users className="mx-auto mb-2 h-10 w-10 text-primary/30" />
              <p className="text-[13px] text-foreground">Belum ada penghasilan</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Undang teman untuk mulai mendapatkan komisi & rabat</p>
            </div>
          ) : list.map((tx) => <TransactionItem key={tx.id} tx={tx} />)}
        </div>
      </div>
    </div>
  );
};

export default CommissionHistory;
