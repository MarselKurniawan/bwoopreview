import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/database";
import { supabase } from "@/integrations/supabase/client";
import { cn, userFriendlyError } from "@/lib/utils";
import QRCode from "qrcode";
import { ArrowLeft, ArrowRight, Copy, ExternalLink, Loader2, QrCode, RefreshCw, ShieldCheck, Wallet, Wrench } from "@/lib/icons";

interface RechargeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface QrisSettings {
  image_url: string | null;
  merchant_name: string | null;
  note: string | null;
  active: boolean;
}

interface PaymentResult {
  transaction_id: string;
  tx_id: string;
  reference?: string;
  amount: number;
  total_bayar: number;
  total_fee?: number;
  qr_string?: string;
  checkout_url?: string | null;
  merchant_name?: string | null;
  expired_at?: string | null;
  instruction?: string | null;
}

const RechargeDialog = ({ open, onOpenChange, onSuccess }: RechargeDialogProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [amount, setAmount] = useState("");
  const [settings, setSettings] = useState<QrisSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [payment, setPayment] = useState<PaymentResult | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [checking, setChecking] = useState(false);
  const [zoomQris, setZoomQris] = useState(false);
  const presetAmounts = [100000, 250000, 500000, 1000000, 2500000, 5000000];
  const available = !!settings?.active;

  const loadSettings = useCallback(async () => {
    setLoadingSettings(true);
    const { data } = await supabase.from("qris_settings").select("image_url, merchant_name, note, active").eq("id", true).maybeSingle();
    setSettings((data as unknown as QrisSettings) ?? null);
    setLoadingSettings(false);
  }, []);

  useEffect(() => {
    if (open) void loadSettings();
    else {
      setPayment(null);
      setQrDataUrl("");
      setAmount("");
    }
  }, [open, loadSettings]);

  useEffect(() => {
    if (!payment?.qr_string) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(payment.qr_string, { margin: 1, width: 720, errorCorrectionLevel: "M" })
      .then((url) => { if (!cancelled) setQrDataUrl(url); })
      .catch(() => { if (!cancelled) setQrDataUrl(""); });
    return () => { cancelled = true; };
  }, [payment?.qr_string]);

  const handleSubmit = async () => {
    const amountNum = parseInt(amount);
    if (!amountNum || amountNum < 50000) {
      toast({ title: "Jumlah kurang", description: "Minimum deposit Rp 50.000", variant: "destructive" });
      return;
    }
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("mitepay-create-payment", { body: { amount: amountNum, payment_method: "qris" } });
      if (error) throw new Error(error.message);
      if ((data as any)?.error) throw new Error((data as any).error);
      setPayment(data as PaymentResult);
      onSuccess();
    } catch (error) {
      const friendly = userFriendlyError(error, "Membuat Deposit");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const resolveStatus = useCallback(async (txId: string): Promise<string> => {
    try {
      const { data } = await supabase.functions.invoke("mitepay-check-status", { body: { tx_id: txId } });
      const status = String((data as any)?.status || "").toLowerCase();
      if (status) return status;
    } catch {
      /* Fall through to the transaction record. */
    }
    const { data } = await supabase.from("transactions").select("status").eq("id", txId).maybeSingle();
    return String(data?.status || "pending").toLowerCase();
  }, []);

  const handleCheckStatus = async () => {
    if (!payment) return;
    setChecking(true);
    try {
      const status = await resolveStatus(payment.tx_id);
      if (["success", "completed", "approved"].includes(status)) {
        toast({ title: "Pembayaran berhasil", description: "Saldo kamu sudah bertambah." });
        onSuccess();
        onOpenChange(false);
      } else if (["failed", "rejected", "expired"].includes(status)) {
        toast({ title: "Deposit gagal", description: "Transaksi ditolak atau kedaluwarsa.", variant: "destructive" });
        onSuccess();
        onOpenChange(false);
      } else {
        toast({ title: "Masih Menunggu Pembayaran", description: "Kalau sudah bayar, saldo masuk otomatis begitu pembayaran terverifikasi." });
      }
    } catch (error) {
      const friendly = userFriendlyError(error, "Cek Status Pembayaran");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!open || !payment) return;
    let stopped = false;
    const tick = async () => {
      const status = await resolveStatus(payment.tx_id);
      if (stopped) return;
      if (["success", "completed", "approved"].includes(status)) {
        stopped = true;
        toast({ title: "Pembayaran berhasil", description: "Saldo kamu sudah bertambah." });
        onSuccess();
        onOpenChange(false);
      } else if (["failed", "rejected", "expired"].includes(status)) {
        stopped = true;
        toast({ title: "Deposit gagal", description: "Transaksi ditolak atau kedaluwarsa.", variant: "destructive" });
        onSuccess();
        onOpenChange(false);
      }
    };
    const id = setInterval(tick, 8000);
    return () => { stopped = true; clearInterval(id); };
  }, [open, payment, resolveStatus, onSuccess, onOpenChange, toast]);

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: `${label} disalin` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(90dvh,780px)] w-[95vw] max-w-md flex-col gap-0 overflow-hidden p-0">
        <header className="shrink-0 border-b border-border px-5 pb-4 pt-2">
          <div className="flex items-start justify-between gap-4 pr-10">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Dompet BWOO</p>
              <DialogTitle className="mt-2 text-2xl">{payment ? "Selesaikan pembayaran" : "Isi saldo"}</DialogTitle>
              <DialogDescription className="mt-1 text-xs">{payment ? "Scan QRIS dengan aplikasi pembayaranmu." : "Tentukan nominal, lalu bayar melalui QRIS."}</DialogDescription>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">{payment ? <QrCode className="h-5 w-5" /> : <Wallet className="h-5 w-5" />}</span>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[10px]">
            <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5", !payment ? "bg-primary text-primary-foreground" : "bg-secondary text-primary")}>01 Nominal</span>
            <span className="h-px flex-1 bg-border" />
            <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5", payment ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>02 Bayar</span>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {payment ? (
            <div className="space-y-4">
              <div className="rounded-[1.5rem] bg-[image:var(--gradient-night)] p-5 text-primary-foreground">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[10px] text-primary-foreground/60">Bayar tepat sebesar</p><p className="mt-2 break-all font-heading text-3xl">{formatCurrency(payment.total_bayar)}</p></div>
                  <Button variant="secondary" size="icon" aria-label="Salin nominal pembayaran" onClick={() => void copyText(String(payment.total_bayar), "Nominal")} className="h-9 w-9 shrink-0 rounded-xl"><Copy className="h-4 w-4" /></Button>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-primary-foreground/15 pt-3 text-[10px]"><span className="text-primary-foreground/60">Saldo masuk {formatCurrency(payment.amount)}</span><span>QRIS</span></div>
                {!!payment.total_fee && <p className="mt-2 text-[9px] text-primary-foreground/50">Termasuk biaya layanan {formatCurrency(payment.total_fee)}.</p>}
              </div>

              <div className="rounded-[1.5rem] border border-border bg-card p-4 text-center shadow-card">
                <div className="mb-3 flex items-center justify-between text-left"><div><p className="text-[9px] uppercase tracking-wider text-muted-foreground">ID transaksi</p><p className="mt-1 break-all text-[10px] font-semibold">{payment.transaction_id}</p></div><QrCode className="h-5 w-5 shrink-0 text-primary" /></div>
                {qrDataUrl ? (
                  <Button variant="ghost" type="button" onClick={() => setZoomQris(true)} className="h-auto w-full rounded-xl bg-card p-2 hover:bg-secondary" aria-label="Perbesar kode QRIS">
                    <img src={qrDataUrl} alt={`Kode QRIS untuk deposit ${payment.transaction_id}`} className="mx-auto aspect-square w-full max-w-[290px] object-contain" />
                  </Button>
                ) : (
                  <div className="flex min-h-60 items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Menyiapkan kode QRIS...</div>
                )}
                <p className="mt-2 text-[10px] text-muted-foreground">{payment.merchant_name || "QRIS"} · ketuk kode untuk memperbesar</p>
                {payment.checkout_url && <a href={payment.checkout_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">Buka halaman pembayaran <ExternalLink className="h-3 w-3" /></a>}
              </div>

              {payment.expired_at && <p className="text-center text-[10px] text-muted-foreground">Berlaku sampai <span className="font-semibold text-foreground">{new Date(payment.expired_at).toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" })}</span></p>}
              <div className="flex items-start gap-2 rounded-xl bg-secondary p-3"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p className="whitespace-pre-line text-[10px] leading-relaxed text-muted-foreground">{payment.instruction || "Scan QRIS lalu bayar dengan nominal yang tertera. Saldo masuk otomatis setelah pembayaran terverifikasi."}</p></div>
            </div>
          ) : (
            <div className="space-y-6">
              {loadingSettings ? (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-[11px] text-muted-foreground" role="status">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" /> Memeriksa status pembayaran...
                </div>
              ) : !available ? (
                <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4" role="status">
                  <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                  <div><p className="text-xs font-semibold">Pembayaran sedang maintenance</p><p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">Kamu tetap bisa mengisi nominal. Tombol lanjut aktif kembali saat pembayaran tersedia.</p></div>
                </div>
              ) : null}
              <section className="rounded-[1.5rem] bg-secondary/70 p-5">
                <label htmlFor="recharge-amount" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Nominal deposit</label>
                <div className="mt-3 flex items-center gap-3 border-b border-primary/20 pb-3 focus-within:border-primary">
                  <span className="font-heading text-xl text-primary">Rp</span>
                  <input id="recharge-amount" type="number" aria-label="Jumlah deposit" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" className="h-12 min-w-0 flex-1 !rounded-none !border-0 !bg-transparent font-heading text-3xl text-foreground outline-none placeholder:text-muted-foreground/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                </div>
                <p className="mt-3 text-[10px] text-muted-foreground">Minimum {formatCurrency(50000)}</p>
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between"><h3 className="text-xs">Pilih nominal cepat</h3><span className="text-[9px] text-muted-foreground">6 pilihan</span></div>
                <div className="grid grid-cols-2 gap-2">
                  {presetAmounts.map((preset) => {
                    const active = amount === preset.toString();
                    return (
                      <button key={preset} type="button" aria-pressed={active} onClick={() => setAmount(preset.toString())} className={cn(
                        "flex h-11 items-center justify-between rounded-xl border px-3 text-[11px] font-semibold transition-colors",
                        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/40",
                      )}>
                        {formatCurrency(preset)}{active && <span className="h-2 w-2 rounded-full bg-primary-foreground" />}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-3 text-xs">Metode pembayaran</h3>
                <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-card p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><QrCode className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1"><p className="text-sm font-semibold">QRIS</p><p className="mt-1 text-[10px] text-muted-foreground">Semua e-wallet dan mobile banking</p></div>
                  <span className="rounded-full bg-secondary px-2 py-1 text-[9px] text-primary">Otomatis</span>
                </div>
              </section>
              <div className="flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> QRIS dibuat khusus untuk transaksi ini. Saldo masuk otomatis setelah pembayaran terverifikasi.</div>
            </div>
          )}
        </div>

        <footer className="modal-footer">
          {payment ? (
            <div className="flex gap-2">
              <Button variant="outline" size="icon" aria-label="Kembali ke nominal" onClick={() => setPayment(null)} className="h-12 w-12 shrink-0 rounded-xl"><ArrowLeft className="h-4 w-4" /></Button>
              <Button onClick={() => void handleCheckStatus()} disabled={checking} className="h-12 flex-1 rounded-xl text-xs"><RefreshCw className={cn("mr-2 h-4 w-4", checking && "animate-spin")} />{checking ? "Mengecek..." : "Saya sudah bayar"}</Button>
            </div>
          ) : (
            <>
              {amount && <div className="mb-3 flex items-center justify-between text-[11px]"><span className="text-muted-foreground">Total deposit</span><span className="break-all font-heading text-lg text-primary">{formatCurrency(parseInt(amount) || 0)}</span></div>}
              <Button onClick={() => void handleSubmit()} disabled={isLoading || !amount || loadingSettings || !available} className="h-12 w-full rounded-xl text-sm">
                {loadingSettings ? "Memuat pembayaran..." : !available ? "Pembayaran sedang maintenance" : isLoading ? "Memproses..." : "Lanjut ke QRIS"}
                {!loadingSettings && available && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </>
          )}
        </footer>
      </DialogContent>

      <Dialog open={zoomQris} onOpenChange={setZoomQris}>
        <DialogContent className="w-[96vw] max-w-lg p-4">
          <DialogHeader><DialogTitle className="text-sm font-bold">Kode QRIS {payment?.merchant_name || ""}</DialogTitle></DialogHeader>
          {payment && qrDataUrl && <div className="space-y-3"><img src={qrDataUrl} alt={`Kode QRIS diperbesar untuk deposit ${payment.transaction_id}`} className="w-full rounded-lg bg-card object-contain p-2" /><p className="text-center text-xs">Bayar persis <span className="font-heading font-bold text-primary">{formatCurrency(payment.total_bayar)}</span></p></div>}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};

export default RechargeDialog;
