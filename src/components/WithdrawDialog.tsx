import BankAccountDialog from "@/components/BankAccountDialog";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { createTransaction, updateProfile, getBankAccounts, formatCurrency, BankAccount } from "@/lib/database";
import { supabase } from "@/integrations/supabase/client";
import { cn, userFriendlyError } from "@/lib/utils";
import { AlertCircle, ArrowUpFromLine, Check, Clock, Landmark, Plus, Wallet } from "@/lib/icons";
import { getWithdrawalQuote, isWithdrawalTierValid, WithdrawalTier, WITHDRAWAL_MINIMUM } from "@/lib/withdrawal";

interface WithdrawDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
  onSuccess: () => void;
}

const WithdrawDialog = ({ open, onOpenChange, balance, onSuccess }: WithdrawDialogProps) => {
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const [bankOpen, setBankOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [selectedTier, setSelectedTier] = useState<WithdrawalTier | null>(null);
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
    void loadAccounts();
  }, [open, user]);

  const amountNum = parseInt(amount, 10) || 0;
  const quote = getWithdrawalQuote(amountNum, selectedTier ?? undefined);
  const { taxFee, netAmount, taxRate } = quote;

  const handleSubmit = async () => {
    if (!amountNum || amountNum < WITHDRAWAL_MINIMUM) {
      toast({ title: "Nominal Terlalu Kecil", description: "Minimum penarikan Rp50.000.", variant: "destructive" });
      return;
    }
    if (!isWithdrawalTierValid(amountNum, selectedTier)) {
      toast({ title: "Pilihan Pajak Belum Sesuai", description: "Pilih pajak 12% untuk Rp50.000–Rp200.000 atau 8% untuk nominal di atas Rp200.000.", variant: "destructive" });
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
      const { count: todayWd } = await supabase.from("transactions").select("id", { count: "exact", head: true })
        .eq("user_id", user.id).eq("type", "withdraw").in("status", ["pending", "success"]).gte("created_at", startOfToday.toISOString());
      if ((todayWd ?? 0) >= 1) {
        toast({ title: "Sudah Tarik Hari Ini", description: "Penarikan hanya bisa 1 kali per hari. Coba lagi besok.", variant: "destructive" });
        return;
      }
      const { count } = await supabase.from("investments").select("id", { count: "exact", head: true })
        .eq("user_id", user.id).eq("status", "active").gt("days_remaining", 0);
      if (!count || count < 1) {
        toast({ title: "Produk Aktif Diperlukan", description: "Penarikan bisa dilakukan jika Anda memiliki minimal 1 produk yang masih aktif.", variant: "destructive" });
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
      setSelectedTier(null);
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      const friendly = userFriendlyError(error, "Penarikan");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex h-[min(90dvh,760px)] w-[95vw] max-w-md flex-col gap-0 overflow-hidden p-0">
          <header className="shrink-0 border-b border-border px-5 pb-5 pt-2">
            <div className="flex items-start justify-between gap-4 pr-10">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Pencairan saldo</p>
                <DialogTitle className="mt-2 text-2xl">Ke mana dana dikirim?</DialogTitle>
                <DialogDescription className="mt-1 text-xs">Pilih tujuan, kemudian masukkan nominal.</DialogDescription>
              </div>
              <ArrowUpFromLine className="mt-1 h-7 w-7 shrink-0 text-primary" />
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-secondary px-4 py-3">
              <span className="text-[11px] text-muted-foreground">Saldo tersedia</span>
              <span className="break-all font-heading text-lg text-primary">{formatCurrency(balance)}</span>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2"><span className="font-heading text-xs text-primary">01</span><h3 className="text-xs">Rekening tujuan</h3></div>
                <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-[11px] text-primary" onClick={() => setBankOpen(true)}><Plus className="mr-1 h-3.5 w-3.5" /> Tambah baru</Button>
              </div>
              {accounts.length > 0 ? (
                <div className="grid grid-cols-1 gap-2">
                  {accounts.map((account) => {
                    const active = selectedAccount?.id === account.id;
                    return (
                      <button type="button" key={account.id} onClick={() => setSelectedAccount(account)} className={cn(
                        "flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                        active ? "border-primary bg-secondary" : "border-border bg-card hover:border-primary/40",
                      )}>
                        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", active ? "bg-primary text-primary-foreground" : "bg-muted text-primary")}>
                          {account.account_type === "bank" ? <Landmark className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{account.provider.split("|").pop()}</span><span className="mt-1 block break-all text-[10px] text-muted-foreground">{account.account_number} · {account.account_name}</span></span>
                        <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", active ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{active && <Check className="h-3 w-3" />}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button type="button" onClick={() => setBankOpen(true)} className="flex w-full items-center gap-3 rounded-xl border border-dashed border-primary/40 bg-secondary/60 p-4 text-left">
                  <AlertCircle className="h-5 w-5 shrink-0 text-primary" />
                  <span><span className="block text-xs font-semibold">Belum ada rekening</span><span className="mt-1 block text-[10px] text-muted-foreground">Ketuk untuk menambah bank atau e-wallet.</span></span>
                </button>
              )}
            </section>

            <section className="mt-7">
              <div className="mb-3 flex items-center gap-2"><span className="font-heading text-xs text-primary">02</span><h3 className="text-xs">Nominal penarikan</h3></div>
              <div className="rounded-[1.5rem] bg-[image:var(--gradient-night)] p-5 text-primary-foreground">
                <label htmlFor="withdraw-amount" className="text-[10px] text-primary-foreground/60">Saya ingin menarik</label>
                <div className="mt-2 flex items-center gap-3 border-b border-primary-foreground/20 pb-3 focus-within:border-primary-glow">
                  <span className="font-heading text-lg text-primary-glow">Rp</span>
                  <input id="withdraw-amount" type="number" min={WITHDRAWAL_MINIMUM} step={1000} inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="h-12 min-w-0 flex-1 !rounded-none !border-0 !bg-transparent font-heading text-3xl !text-primary-foreground outline-none placeholder:text-primary-foreground/30 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                </div>
                <p className="mt-3 text-[10px] text-primary-foreground/60">Minimal Rp50.000 · maksimal sesuai saldo tersedia</p>
              </div>
            </section>

            <fieldset className="mt-5">
              <legend className="mb-3 text-xs font-semibold">Pilih jenis penarikan & pajak</legend>
              <div className="grid grid-cols-2 gap-2">
                {([{ tier: "regular", label: "50.000 – 200.000", rate: "12%" }, { tier: "large", label: "Di atas 200.000", rate: "8%" }] as const).map(option => <label key={option.tier} className={cn("cursor-pointer rounded-xl border p-3", selectedTier === option.tier ? "border-primary bg-secondary" : "border-border bg-card")}>
                  <span className="flex items-center justify-between"><span className="text-[10px] text-muted-foreground">Pajak</span><input type="radio" name="withdrawal-tier" value={option.tier} checked={selectedTier === option.tier} onChange={() => setSelectedTier(option.tier)} className="h-4 w-4 accent-primary" aria-label={`${option.label} pajak ${option.rate}`} /></span>
                  <span className="mt-1 block font-heading text-xl text-primary">{option.rate}</span><span className="mt-1 block text-[10px]">{option.label}</span>
                </label>)}
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">Pilih pajak sesuai rentang nominal penarikan.</p>
              {selectedTier && amountNum >= WITHDRAWAL_MINIMUM && !isWithdrawalTierValid(amountNum, selectedTier) && <p role="alert" className="mt-2 text-[11px] text-destructive">Nominal tidak sesuai pilihan pajak. Ubah nominal atau pilih rentang yang sesuai.</p>}
            </fieldset>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-muted/60 p-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-[10px] leading-relaxed text-muted-foreground">Wajib memiliki produk aktif. Penarikan dibatasi 1 kali per hari dan diproses dalam 1–24 jam.</p>
            </div>
          </div>

          <footer className="modal-footer">
            {amountNum > 0 && selectedTier && (
              <div className="mb-3 space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Penarikan</span><span className="break-all font-semibold">{formatCurrency(amountNum)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Pajak {taxRate * 100}%</span><span className="break-all text-destructive">−{formatCurrency(taxFee)}</span></div>
                <div className="flex items-end justify-between gap-3 border-t border-border pt-2"><span className="font-semibold">Dana diterima</span><span className="break-all font-heading text-lg text-primary">{formatCurrency(netAmount)}</span></div>
              </div>
            )}
            <Button onClick={() => void handleSubmit()} disabled={isLoading || !amount || !selectedAccount || !isWithdrawalTierValid(amountNum, selectedTier)} className="h-12 w-full rounded-xl text-sm">
              {isLoading ? "Memproses..." : "Ajukan penarikan"}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
      <BankAccountDialog open={bankOpen} onOpenChange={setBankOpen} onSuccess={() => {
        if (user) void getBankAccounts(user.id).then((saved) => { setAccounts(saved); setSelectedAccount(saved[saved.length - 1] ?? null); });
      }} />
    </>
  );
};

export default WithdrawDialog;
