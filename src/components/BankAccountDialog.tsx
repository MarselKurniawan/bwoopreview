import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { getBankAccounts, createBankAccount, deleteBankAccount, BankAccount } from "@/lib/database";
import { ArrowLeft, Check, ChevronsUpDown, Landmark, Plus, Trash2, Wallet } from "@/lib/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

interface BankAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const BANKS = [
  { value: "BCA", label: "BCA (Bank Central Asia)" },
  { value: "BRI", label: "BRI (Bank Rakyat Indonesia)" },
  { value: "MANDIRI", label: "Bank Mandiri" },
  { value: "BNI", label: "BNI (Bank Negara Indonesia)" },
  { value: "PERMATA", label: "Bank Permata" },
  { value: "CIMB", label: "CIMB Niaga" },
  { value: "DANAMON", label: "Bank Danamon" },
];

const EWALLETS = [
  { value: "DANA", label: "DANA" },
  { value: "OVO", label: "OVO" },
  { value: "GOPAY", label: "GoPay" },
];

const BankAccountDialog = ({ open, onOpenChange, onSuccess }: BankAccountDialogProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [accountType, setAccountType] = useState<"bank" | "ewallet">("bank");
  const [provider, setProvider] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [providerOpen, setProviderOpen] = useState(false);

  const loadAccounts = async () => {
    if (user) setAccounts(await getBankAccounts(user.id));
  };

  useEffect(() => {
    if (open) {
      void loadAccounts();
      resetForm();
    }
  }, [open, user]);

  const resetForm = () => {
    setIsAdding(false);
    setAccountType("bank");
    setProvider("");
    setAccountNumber("");
    setAccountName("");
    setProviderOpen(false);
  };

  const providers = accountType === "bank" ? BANKS : EWALLETS;
  const selectedProviderLabel = useMemo(
    () => providers.find((item) => item.value === provider)?.label || "",
    [provider, providers],
  );

  const handleAddAccount = async () => {
    if (!user || !provider || !accountNumber.trim() || !accountName.trim()) {
      toast({ title: "Data Belum Lengkap", description: "Pilih penyedia, lalu isi nomor dan nama pemilik.", variant: "destructive" });
      return;
    }

    const result = await createBankAccount({
      user_id: user.id,
      account_type: accountType,
      provider: `${provider}|${selectedProviderLabel}`,
      account_number: accountNumber.trim(),
      account_name: accountName.trim(),
    });

    if (result) {
      toast({ title: "Rekening Disimpan", description: `${selectedProviderLabel} siap dipakai untuk penarikan.` });
      await loadAccounts();
      resetForm();
      onSuccess();
    } else {
      toast({ title: "Gagal Menyimpan", description: "Rekening tidak bisa ditambahkan. Coba lagi.", variant: "destructive" });
    }
  };

  const handleDeleteAccount = async (id: string) => {
    const success = await deleteBankAccount(id);
    if (success) {
      toast({ title: "Rekening Dihapus", description: "Tujuan penarikan berhasil dihapus." });
      await loadAccounts();
      onSuccess();
    } else {
      toast({ title: "Gagal Menghapus", description: "Rekening tidak bisa dihapus. Coba lagi.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(88dvh,720px)] w-[95vw] max-w-md flex-col gap-0 overflow-hidden p-0">
        <header className="shrink-0 border-b border-border bg-card px-5 pb-5 pt-2">
          <div className="flex items-start justify-between gap-4 pr-10">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Dompet tujuan</p>
              <DialogTitle className="mt-2 text-2xl">{isAdding ? "Tambah tujuan baru" : "Rekening & e-wallet"}</DialogTitle>
              <DialogDescription className="mt-1 text-xs">
                {isAdding ? "Tiga langkah singkat, lalu siap untuk penarikan." : `${accounts.length} tujuan tersimpan di akunmu.`}
              </DialogDescription>
            </div>
            {!isAdding && (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                <Wallet className="h-6 w-6" />
              </span>
            )}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {isAdding ? (
            <div className="space-y-6">
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <span className="font-heading text-xs text-primary">01</span>
                  <Label className="text-xs text-foreground">Pilih jenis tujuan</Label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    { id: "bank" as const, label: "Bank", note: "Transfer rekening", icon: Landmark },
                    { id: "ewallet" as const, label: "E-Wallet", note: "Saldo digital", icon: Wallet },
                  ]).map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      aria-pressed={accountType === type.id}
                      onClick={() => { setAccountType(type.id); setProvider(""); }}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-colors",
                        accountType === type.id ? "border-primary bg-secondary" : "border-border bg-card hover:border-primary/40",
                      )}
                    >
                      <type.icon className={cn("h-6 w-6", accountType === type.id ? "text-primary" : "text-muted-foreground")} />
                      <span className="mt-4 block font-heading text-sm">{type.label}</span>
                      <span className="mt-1 block text-[10px] text-muted-foreground">{type.note}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-center gap-2">
                  <span className="font-heading text-xs text-primary">02</span>
                  <Label className="text-xs text-foreground">{accountType === "bank" ? "Pilih bank" : "Pilih e-wallet"}</Label>
                </div>
                <Popover open={providerOpen} onOpenChange={setProviderOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-12 w-full justify-between rounded-xl px-4 text-xs font-normal">
                      {provider ? selectedProviderLabel : `Cari ${accountType === "bank" ? "bank" : "e-wallet"}`}
                      <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="z-[100] w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Ketik nama penyedia..." />
                      <CommandList>
                        <CommandEmpty>Penyedia tidak ditemukan.</CommandEmpty>
                        <CommandGroup>
                          {providers.map((item) => (
                            <CommandItem key={item.value} value={item.label} onSelect={() => { setProvider(item.value); setProviderOpen(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", provider === item.value ? "opacity-100" : "opacity-0")} />
                              {item.label}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </section>

              <section>
                <div className="mb-3 flex items-center gap-2">
                  <span className="font-heading text-xs text-primary">03</span>
                  <Label className="text-xs text-foreground">Detail pemilik</Label>
                </div>
                <div className="space-y-4 rounded-2xl bg-secondary/60 p-4">
                  <div>
                    <Label htmlFor="bank-account-number" className="text-[11px] text-muted-foreground">
                      {accountType === "bank" ? "Nomor rekening" : "Nomor HP / ID e-wallet"}
                    </Label>
                    <Input
                      id="bank-account-number"
                      inputMode="numeric"
                      value={accountNumber}
                      onChange={(event) => setAccountNumber(event.target.value)}
                      placeholder="Masukkan nomor tanpa spasi"
                      className="mt-2 h-11 bg-card text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bank-account-name" className="text-[11px] text-muted-foreground">Nama pemilik</Label>
                    <Input
                      id="bank-account-name"
                      value={accountName}
                      onChange={(event) => setAccountName(event.target.value)}
                      placeholder="Sesuai nama di akun tujuan"
                      className="mt-2 h-11 bg-card text-sm"
                    />
                  </div>
                </div>
              </section>
            </div>
          ) : accounts.length === 0 ? (
            <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-secondary">
                <Landmark className="h-9 w-9 text-primary" />
                <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-card">
                  <Plus className="h-4 w-4" />
                </span>
              </div>
              <h3 className="mt-5 text-lg">Belum ada tujuan pencairan</h3>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">Simpan rekening bank atau e-wallet agar penarikan berikutnya lebih cepat.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Tersimpan</p>
              {accounts.map((account, index) => (
                <article key={account.id} className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-card">
                  <span className="absolute inset-y-0 left-0 w-1 bg-primary" />
                  <div className="flex items-center gap-3 pl-2">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                      {account.account_type === "bank" ? <Landmark className="h-5 w-5" /> : <Wallet className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-heading text-sm">{account.provider.includes("|") ? account.provider.split("|")[1] : account.provider}</p>
                      <p className="mt-1 break-all text-[11px] text-muted-foreground">{account.account_number}</p>
                      <p className="mt-1 truncate text-[10px] uppercase tracking-wide text-muted-foreground">{account.account_name}</p>
                    </div>
                    <span className="self-start text-[10px] font-heading text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                    <Button variant="ghost" size="icon" aria-label={`Hapus ${account.account_name}`} className="h-9 w-9 shrink-0 text-destructive hover:bg-destructive/10" onClick={() => void handleDeleteAccount(account.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <footer className="modal-footer">
          {isAdding ? (
            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="h-12 w-12 shrink-0 rounded-xl" onClick={resetForm} aria-label="Kembali ke daftar rekening">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button className="h-12 flex-1 rounded-xl text-sm" onClick={() => void handleAddAccount()}>
                <Check className="mr-2 h-4 w-4" /> Simpan tujuan penarikan
              </Button>
            </div>
          ) : (
            <Button className="h-12 w-full rounded-xl text-sm" onClick={() => setIsAdding(true)}>
              <Plus className="mr-2 h-5 w-5" /> Tambah bank atau e-wallet
            </Button>
          )}
        </footer>
      </DialogContent>
    </Dialog>
  );
};

export default BankAccountDialog;
