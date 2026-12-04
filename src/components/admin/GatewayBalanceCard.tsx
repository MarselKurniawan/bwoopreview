import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Landmark, Wallet, Hourglass, Clock, Receipt, ArrowDownRight } from "lucide-react";
import { formatCurrency, Transaction } from "@/lib/database";

const SETTLE_MS = 24 * 60 * 60 * 1000; // T+1: dana masuk dianggap cair setelah 24 jam

const isDeposit = (t: Transaction) => t.type === "recharge" || t.type === "deposit";
const isWithdraw = (t: Transaction) => t.type === "withdraw" || t.type === "withdrawal";
const isSuccess = (s: string) => ["success", "approved", "completed"].includes(s);

// Nilai bersih yang diterima dari gateway (setelah fee).
const netOf = (t: Transaction): number => {
  const meta: any = (t as any).payment_metadata || {};
  const diterima = Number(meta.total_diterima ?? meta?.provider_callback?.data?.amount_received ?? 0);
  if (diterima > 0) return diterima;
  const fee = Number(meta.total_fee ?? meta?.provider_callback?.data?.total_fee ?? 0);
  return Math.max(0, Number(t.amount) - fee);
};

const feeOf = (t: Transaction): number => {
  const meta: any = (t as any).payment_metadata || {};
  return Number(meta.total_fee ?? meta?.provider_callback?.data?.total_fee ?? 0);
};

export interface GatewaySettlement {
  grossIn: number;
  fee: number;
  net: number;
  held: number;
  settled: number;
  pendingIn: number;
  payout: number;
  available: number;
  heldCount: number;
  pendingCount: number;
}

export const computeSettlement = (txs: Transaction[]): GatewaySettlement => {
  const now = Date.now();
  let grossIn = 0, fee = 0, net = 0, held = 0, pendingIn = 0, payout = 0, heldCount = 0, pendingCount = 0;

  for (const t of txs) {
    if (isDeposit(t)) {
      if (isSuccess(t.status)) {
        grossIn += Number(t.amount);
        fee += feeOf(t);
        const n = netOf(t);
        net += n;
        if (now - new Date(t.created_at).getTime() < SETTLE_MS) {
          held += n;
          heldCount += 1;
        }
      } else if (t.status === "pending") {
        pendingIn += Number(t.amount);
        pendingCount += 1;
      }
    } else if (isWithdraw(t) && isSuccess(t.status)) {
      payout += Number(t.amount);
    }
  }

  const settled = Math.max(0, net - held);
  return { grossIn, fee, net, held, settled, pendingIn, payout, available: settled - payout, heldCount, pendingCount };
};

const Row = ({
  icon: Icon,
  label,
  value,
  hint,
  color = "text-foreground",
}: { icon: any; label: string; value: string; hint?: string; color?: string }) => (
  <div className="flex items-start justify-between gap-3 py-2">
    <div className="flex items-start gap-2 min-w-0">
      <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${color}`} />
      <div className="min-w-0">
        <p className="text-[11px] font-medium leading-snug break-words">{label}</p>
        {hint && <p className="text-[10px] text-muted-foreground leading-snug break-words">{hint}</p>}
      </div>
    </div>
    <p className={`text-[11px] font-bold shrink-0 ${color}`}>{value}</p>
  </div>
);

const GatewayBalanceCard = ({ summary }: { summary: GatewaySettlement }) => {
  const s = summary;

  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-primary" /> Saldo Gateway
          </CardTitle>
          <Badge variant="outline" className="text-[9px]">Estimasi T+1</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-border/60">
          <div className="sm:border-r sm:pr-6 sm:divide-y sm:divide-border/60">
            <Row
              icon={Wallet}
              label="Saldo tersedia"
              hint="Sudah cair, siap dipakai payout"
              value={formatCurrency(s.available)}
              color={s.available >= 0 ? "text-success" : "text-destructive"}
            />
            <Row
              icon={Hourglass}
              label="Saldo tertahan"
              hint={`${s.heldCount} deposit belum 24 jam`}
              value={formatCurrency(s.held)}
              color="text-accent"
            />
            <Row
              icon={Clock}
              label="Menunggu dibayar"
              hint={`${s.pendingCount} transaksi pending`}
              value={formatCurrency(s.pendingIn)}
              color="text-muted-foreground"
            />
          </div>
          <div className="sm:divide-y sm:divide-border/60">
            <Row icon={Landmark} label="Total masuk (bruto)" value={formatCurrency(s.grossIn)} />
            <Row icon={Receipt} label="Fee gateway" value={`- ${formatCurrency(s.fee)}`} color="text-destructive" />
            <Row icon={ArrowDownRight} label="Payout terkirim" value={`- ${formatCurrency(s.payout)}`} color="text-destructive" />
          </div>
        </div>
        <p className="text-[9px] text-muted-foreground mt-3 leading-snug">
          Dihitung dari data transaksi aplikasi (deposit bersih setelah fee dikurangi payout). Angka bisa sedikit berbeda dengan dashboard gateway.
        </p>
      </CardContent>
    </Card>
  );
};

export default GatewayBalanceCard;
