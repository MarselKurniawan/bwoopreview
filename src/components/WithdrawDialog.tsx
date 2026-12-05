import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { createTransaction, updateProfile, getBankAccounts, formatCurrency, BankAccount } from "@/lib/database";
import { supabase } from "@/integrations/supabase/client";
import { cn, userFriendlyError } from "@/lib/utils";
import { ArrowUpFromLine, Wallet, Landmark, Check, Clock, AlertCircle } from "@/lib/icons";
import { getWithdrawalQuote, WITHDRAWAL_MINIMUM } from "@/lib/withdrawal";

interface WithdrawDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
  onSuccess: () => void;
}

const withdrawalOptions = [
  {
    tier: "regular",
    title: "WD Rp50.000–Rp200.000",
    description: "Pajak 12%",
    amount: 50_000,
  },
  {
    tier: "large",
    title: "WD di atas Rp200.000",
    description: "Pajak 10%",
    amount: 200_001,
  },
] as const;

const WithdrawDialog = ({ open, onOpenChange, balance, onSuccess }: WithdrawDialogProps) => {
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const [amount, setAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null);

  useEffect(() => {
    const loadAccounts = async () => {
      if (open && user) {
        const savedAccounts = await getBankAccounts(user.id);
        setAccounts(savedAccounts);
        if (savedAccounts.length > 0 && !selectedAccount) setSelectedAccount(savedAccounts[0]);
      }
    };
    loadAccounts();
  }, [open, user]);

  const amountNum = parseInt(amount, 10) || 0;
  const quote = getWithdrawalQuote(amountNum);
  const { taxFee, netAmount, taxRate } = quote;
  const activeTier = amountNum >= WITHDRAWAL_MINIMUM ? quote.tier : "regular";

  const handleSubmit = async () => {
    if (!amountNum || amountNum < WITHDRAWAL_MINIMUM) {
      toast({ title: "Nominal Terlalu Kecil", description: "Minimum penarikan Rp50.000.", variant: "destructive" });
      return;
    }
    if (amountNum > balance) {
      toast({ title: "Saldo Tidak Cukup", description: "Saldo Anda kurang untuk penarikan ini.", variant: "destructive" });
      return;
    }
    if (!selectedAccount) {
      toast({ title: "Rekening Tujuan Belum Dipilih", description: "Pilih rekening bank atau e-wallet tujuan penarikan.", variant: "destructive" });
      return;
    }
    if (!user || !profile) return;
    setIsLoading(true);
    try {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const { count: todayWd } = await supabase
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("type", "withdraw")
        .in("status", ["pending", "success"])
        .gte("created_at", startOfToday.toISOString());
      if ((todayWd ?? 0) >= 1) {
        toast({
          title: "Sudah Tarik Hari Ini",
          description: "Penarikan hanya bisa 1 kali per hari. Coba lagi besok.",
          variant: "destructive",
        });
        return;
      }

      const { count } = await supabase
        .from("investments")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "active")
        .gt("days_remaining", 0);
      if (!count || count < 1) {
        toast({
          title: "Produk Aktif Diperlukan",
          description: "Penarikan bisa dilakukan jika Anda memiliki minimal 1 produk yang masih aktif.",
          variant: "destructive",
        });
        return;
      }

      const providerRaw = selectedAccount.provider || "";
      const [providerCode, providerLabel] = providerRaw.includes("|") ? providerRaw.split("|") : [providerRaw, providerRaw];
      const tx = await createTransaction({
        user_id: user.id,
        type: "withdraw",
        amount: netAmount,
        status: "pending",
        description: `Penarikan ${formatCurrency(amountNum)} - pajak ${taxRate * 100}% ${formatCurrency(taxFee)} = diterima ${formatCurrency(netAmount)} ke ${providerLabel} - ${selectedAccount.account_number} (${selectedAccount.account_name})`,
        payment_metadata: {
          bank_code: providerCode,
          bank_label: providerLabel,
          account_number: selectedAccount.account_number,
          account_name: selectedAccount.account_name,
          account_type: selectedAccount.account_type,
          gross_amount: amountNum,
          tax_fee: taxFee,
          tax_rate: taxRate,
          net_amount: netAmount,
        },
      });
      if (!tx) {
        toast({ title: "Penarikan Gagal", description: "Gagal mencatat penarikan. Saldo Anda tidak berubah, coba lagi.", variant: "destructive" });
        return;
      }
      await updateProfile(user.id, { balance: profile.balance - amountNum });
      toast({ title: "Permintaan Dikirim", description: `Anda menerima ${formatCurrency(netAmount)} setelah pajak ${taxRate * 100}%.` });
      setAmount("");
      onOpenChange(false);
      onSuccess();
    } catch (e) {
      const friendly = userFriendlyError(e, "Penarikan");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-md max-h-[90vh] p-0 overflow-hidden flex flex-col">
        <div className="modal-heading">
          <DialogHeader className="relative text-left space-y-1">
            <p className="text-[9px] uppercase tracking-normal font-semibold">Pencairan saldo</p>
            <DialogTitle className="font-heading text-xl font-bold flex items-center gap-2">
              <ArrowUpFromLine className="w-5 h-5 text-primary" /> Tarik dana
            </DialogTitle>
            <p>Pilih rentang penarikan, lalu masukkan nominal yang diinginkan.</p>
          </DialogHeader>

          <div className="relative mt-4 rounded-2xl bg-card border border-border px-4 py-3">
            <p className="text-[10px] text-muted-foreground">Saldo tersedia</p>
            <p className="text-foreground text-xl font-heading font-bold break-all leading-tight">{formatCurrency(balance)}</p>
          </div>
        </div>

        <ScrollArea className="modal-section flex-1 min-h-0">
          <div className="modal-flat-panel space-y-5">
            <div>
              <p className="text-[11px] font-semibold text-foreground mb-2">Pilih jenis penarikan</p>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Jenis penarikan">
                {withdrawalOptions.map((option) => {
                  const active = activeTier === option.tier;
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      key={option.tier}
                      onClick={() => setAmount(String(option.amount))}
                      className={cn(
                        "relative min-h-24 rounded-2xl border p-3 text-left transition-colors",
                        active ? "border-primary bg-secondary" : "border-border bg-card hover:border-primary/40",
                      )}
                    >
                      <span className={cn("mb-2 flex h-6 w-6 items-center justify-center rounded-full border", active ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent")}>
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span className="block text-[11px] font-heading font-bold leading-snug text-foreground">{option.title}</span>
                      <span className="mt-1 block text-[11px] font-semibold text-primary">{option.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/40 p-4">
              <label htmlFor="withdraw-amount" className="text-[11px] font-semibold text-foreground">Nominal penarikan</label>
              <div className="mt-2 flex h-14 items-center gap-2 rounded-xl border border-border bg-card px-4 focus-within:border-primary">
                <span className="text-primary text-base font-heading font-bold">Rp</span>
                <input
                  id="withdraw-amount"
                  type="number"
                  min={WITHDRAWAL_MINIMUM}
                  step={1000}
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="h-full flex-1 min-w-0 border-0 bg-transparent text-foreground text-2xl font-heading font-bold outline-none placeholder:text-muted-foreground/40"
                />
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">Minimum Rp50.000. Pajak dihitung otomatis berdasarkan nominal.</p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-foreground mb-2">Rekening tujuan</p>
              {accounts.length > 0 ? (
                <div className="space-y-2">
                  {accounts.map((acc) => {
                    const active = selectedAccount?.id === acc.id;
                    return (
                      <button
                        type="button"
                        key={acc.id}
                        onClick={() => setSelectedAccount(acc)}
                        className={cn(
                          "w-full flex items-center gap-3 rounded-2xl border px-3 py-3 text-left transition-colors",
                          active ? "border-primary bg-secondary" : "border-border bg-card hover:border-primary/40",
                        )}
                      >
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", active ? "bg-primary text-primary-foreground" : "bg-muted text-primary")}>
                          {acc.account_type === "bank" ? <Landmark className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-heading font-bold text-foreground truncate">{acc.provider.split("|").pop()}</p>
                          <p className="text-[10px] text-muted-foreground break-all">{acc.account_number} · {acc.account_name}</p>
                        </div>
                        {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-2xl bg-destructive/10 border border-destructive/20 p-3">
                  <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-[11px] text-muted-foreground">Belum ada rekening. Tambahkan di Pusat pribadi, lalu pilih Akun Bank.</p>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 rounded-2xl bg-secondary border border-border p-3">
              <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <p className="text-[10px] text-muted-foreground leading-relaxed">Wajib memiliki produk aktif. Penarikan dibatasi 1 kali per hari dan diproses dalam 1–24 jam.</p>
            </div>
          </div>
          <div className="h-4" />
        </ScrollArea>

        <div className="modal-footer space-y-3">
          {amountNum > 0 && (
            <div className="rounded-2xl bg-secondary border border-border p-3 space-y-2 text-[11px]">
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Jumlah penarikan</span><span className="font-semibold break-all">{formatCurrency(amountNum)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Pajak {taxRate * 100}%</span><span className="font-semibold text-destructive break-all">-{formatCurrency(taxFee)}</span></div>
              <div className="flex justify-between gap-3 border-t border-border pt-2"><span className="font-semibold">Diterima</span><span className="font-heading text-base font-bold text-primary break-all">{formatCurrency(netAmount)}</span></div>
            </div>
          )}
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !amount || !selectedAccount}
            className="w-full h-12 rounded-xl text-sm font-bold"
          >
            {isLoading ? "Memproses..." : "Ajukan Penarikan"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WithdrawDialog;
