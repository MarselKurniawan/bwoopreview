import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/database";
import { supabase } from "@/integrations/supabase/client";
import { cn, userFriendlyError } from "@/lib/utils";
import QRCode from "qrcode";
import { Wallet, ShieldCheck, Copy, RefreshCw, ArrowLeft, Loader2, Wrench, QrCode, ExternalLink } from "lucide-react";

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
    const { data } = await supabase
      .from("qris_settings")
      .select("image_url, merchant_name, note, active")
      .eq("id", true)
      .maybeSingle();
    setSettings((data as unknown as QrisSettings) ?? null);
    setLoadingSettings(false);
  }, []);

  useEffect(() => {
    if (open) {
      loadSettings();
    } else {
      setPayment(null);
      setQrDataUrl("");
      setAmount("");
    }
  }, [open, loadSettings]);

  // Render the QRIS payload returned by the gateway into a scannable image.
  useEffect(() => {
    if (!payment?.qr_string) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(payment.qr_string, { margin: 1, width: 720, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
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
      const { data, error } = await supabase.functions.invoke("mitepay-create-payment", {
        body: { amount: amountNum, payment_method: "qris" },
      });
      if (error) throw new Error(error.message);
      if ((data as any)?.error) throw new Error((data as any).error);

      setPayment(data as PaymentResult);
      onSuccess();
    } catch (e) {
      const friendly = userFriendlyError(e, "Membuat Deposit");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const resolveStatus = useCallback(async (txId: string): Promise<string> => {
    try {
      const { data } = await supabase.functions.invoke("mitepay-check-status", { body: { tx_id: txId } });
      const s = String((data as any)?.status || "").toLowerCase();
      if (s) return s;
    } catch {
      /* ignore, fall through to db read */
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
        toast({
          title: "Masih Menunggu Pembayaran",
          description: "Kalau sudah bayar, saldo masuk otomatis begitu pembayaran terverifikasi.",
        });
      }
    } catch (e) {
      const friendly = userFriendlyError(e, "Cek Status Pembayaran");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setChecking(false);
    }
  };

  // Auto-verify while the QRIS is on screen so saldo masuk tanpa perlu ACC admin.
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
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [open, payment, resolveStatus, onSuccess, onOpenChange, toast]);

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: `${label} disalin` });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-md mx-auto h-[90dvh] max-h-[90dvh] p-0 overflow-hidden flex flex-col border-0 rounded-3xl">
        {/* Hero header */}
        <div className="relative overflow-hidden pt-5 pb-14 px-5 bg-gradient-to-br from-[#0b1e5c] via-[#047857] to-[#10b981]">
          <div className="absolute -top-10 -right-8 w-40 h-40 rounded-full bg-lime-300/15 blur-2xl" />
          <div className="absolute bottom-0 -left-10 w-32 h-32 rounded-full bg-white/10 blur-2xl" />

          <DialogHeader className="relative text-left space-y-1">
            <p className="text-[9px] uppercase tracking-[0.3em] text-white/70 font-semibold">Isi Saldo</p>
            <DialogTitle className="text-white font-heading text-xl font-bold flex items-center gap-2">
              <Wallet className="w-5 h-5" /> {payment ? "Scan & Bayar" : "Deposit QRIS"}
            </DialogTitle>
            <p className="text-[11px] text-white/70">QRIS · semua e-wallet & m-banking</p>
          </DialogHeader>

          <div className="relative mt-3 rounded-2xl bg-white/10 border border-white/20 backdrop-blur px-3 py-2.5">
            <p className="text-[10px] text-white/70">Jumlah Deposit</p>
            <div className="flex items-baseline gap-1">
              <span className="text-white/80 text-sm font-semibold">Rp</span>
              {payment ? (
                <span className="text-white text-2xl font-heading font-bold break-all">
                  {payment.amount.toLocaleString("id-ID")}
                </span>
              ) : (
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="flex-1 bg-transparent border-0 outline-none text-white text-2xl font-heading font-bold placeholder:text-white/40 min-w-0"
                />
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 -mt-8 px-5 overflow-y-auto overscroll-contain">
          {payment ? (
            <div className="rounded-2xl bg-white border border-emerald-100 shadow-[0_10px_30px_-15px_rgba(30,64,175,0.35)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                    ID Transaksi
                  </p>
                  <p className="text-[12px] font-heading font-bold text-foreground break-all">
                    {payment.transaction_id}
                  </p>
                </div>
                <span className="text-[9px] font-bold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                  QRIS
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Bayar tepat sebesar</span>
                  <span className="font-heading font-bold text-primary break-all">
                    {formatCurrency(payment.total_bayar)}
                  </span>
                </div>
                {!!payment.total_fee && (
                  <p className="text-[10px] text-muted-foreground">
                    Termasuk biaya layanan{" "}
                    <span className="font-semibold text-foreground">{formatCurrency(payment.total_fee)}</span>. Saldo
                    yang masuk tetap {formatCurrency(payment.amount)}.
                  </p>
                )}
                <Button
                  variant="outline"
                  onClick={() => copyText(String(payment.total_bayar), "Nominal")}
                  className="h-7 rounded-full text-[10px] font-bold border-emerald-200 text-primary"
                >
                  <Copy className="w-3 h-3 mr-1" /> Salin nominal
                </Button>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3 flex flex-col items-center gap-2">
                {qrDataUrl ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setZoomQris(true)}
                      className="w-full rounded-xl bg-white p-2 transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      aria-label="Perbesar kode QRIS"
                    >
                      <img
                        src={qrDataUrl}
                        alt={`Kode QRIS untuk deposit ${payment.transaction_id}`}
                        className="w-full max-w-[340px] aspect-square object-contain mx-auto"
                      />
                    </button>
                    <p className="text-[10px] text-muted-foreground text-center">
                      {payment.merchant_name || "QRIS"} · ketuk QRIS untuk memperbesar
                    </p>
                  </>
                ) : (
                  <div className="py-6 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" /> Menyiapkan kode QRIS...
                  </div>
                )}
                {payment.checkout_url && (
                  <a
                    href={payment.checkout_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold text-primary underline inline-flex items-center gap-1"
                  >
                    Buka halaman pembayaran <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {payment.expired_at && (
                <p className="text-[10px] text-muted-foreground text-center">
                  Berlaku sampai{" "}
                  <span className="font-semibold text-foreground">
                    {new Date(payment.expired_at).toLocaleString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "short",
                    })}
                  </span>
                </p>
              )}

              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                <p className="text-[10px] text-emerald-700 leading-snug whitespace-pre-line">
                  {payment.instruction ||
                    "Scan QRIS lalu bayar dengan nominal yang tertera. Saldo masuk otomatis setelah pembayaran terverifikasi."}
                </p>
              </div>
            </div>
          ) : loadingSettings ? (
            <div className="rounded-2xl bg-white border border-emerald-100 p-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Memuat metode pembayaran...
            </div>
          ) : !available ? (
            <div className="rounded-2xl bg-white border border-amber-200 shadow-[0_10px_30px_-15px_rgba(180,83,9,0.35)] p-6 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                <Wrench className="w-6 h-6 text-amber-600" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-heading font-bold text-foreground">Pilihan pembayaran sedang maintenance</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Metode pembayaran sementara tidak tersedia karena pemeliharaan sistem. Mohon tunggu beberapa saat.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-emerald-100 shadow-[0_10px_30px_-15px_rgba(30,64,175,0.35)] p-4 space-y-4">
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Pilih cepat
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {presetAmounts.map((p) => {
                    const active = amount === p.toString();
                    return (
                      <button
                        key={p}
                        onClick={() => setAmount(p.toString())}
                        className={cn(
                          "h-9 rounded-xl text-[10px] font-bold transition border",
                          active
                            ? "bg-gradient-to-br from-[#10b981] to-[#065f46] text-white border-transparent shadow-md shadow-emerald-500/30"
                            : "bg-emerald-50/50 text-primary border-emerald-100 hover:border-primary/40",
                        )}
                      >
                        {formatCurrency(p)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Metode pembayaran
                </p>
                <div className="w-full flex items-center gap-3 rounded-xl border border-primary bg-gradient-to-r from-emerald-50 to-lime-50 px-3 py-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-emerald-100 flex items-center justify-center shrink-0">
                    <QrCode className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-heading font-bold text-foreground truncate">QRIS</p>
                    <p className="text-[10px] text-muted-foreground">
                      Min {formatCurrency(50000)} · semua e-wallet & bank
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                <p className="text-[10px] text-emerald-700 leading-snug">
                  QRIS dibuat khusus untuk transaksi kamu, saldo masuk otomatis setelah pembayaran terverifikasi.
                </p>
              </div>
            </div>
          )}
          <div className="h-4" />
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-emerald-100 bg-white/95 backdrop-blur">
          {payment ? (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setPayment(null)}
                className="h-11 rounded-2xl border-emerald-200 text-primary text-xs font-bold px-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </Button>
              <Button
                onClick={handleCheckStatus}
                disabled={checking}
                className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#10b981] to-[#065f46] text-white text-xs font-bold shadow-md shadow-emerald-500/30 hover:opacity-95"
              >
                <RefreshCw className={cn("w-3.5 h-3.5 mr-1.5", checking && "animate-spin")} />
                {checking ? "Mengecek..." : "Saya sudah bayar · Cek status"}
              </Button>
            </div>
          ) : !available ? (
            <Button disabled className="w-full h-11 rounded-2xl bg-muted text-muted-foreground text-xs font-bold">
              Sedang Maintenance
            </Button>
          ) : (
            <>
              {amount && (
                <div className="flex items-center justify-between text-[11px] mb-2">
                  <span className="text-muted-foreground">Total deposit</span>
                  <span className="font-heading font-bold text-primary break-all">
                    {formatCurrency(parseInt(amount) || 0)}
                  </span>
                </div>
              )}
              <Button
                onClick={handleSubmit}
                disabled={isLoading || !amount}
                className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#10b981] to-[#065f46] text-white text-xs font-bold shadow-md shadow-emerald-500/30 hover:opacity-95"
              >
                {isLoading ? "Memproses..." : "Tampilkan QRIS"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>

      <Dialog open={zoomQris} onOpenChange={setZoomQris}>
        <DialogContent className="w-[96vw] max-w-lg p-4 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Kode QRIS {payment?.merchant_name || ""}</DialogTitle>
          </DialogHeader>
          {payment && qrDataUrl && (
            <div className="space-y-3">
              <img
                src={qrDataUrl}
                alt={`Kode QRIS diperbesar untuk deposit ${payment.transaction_id}`}
                className="w-full object-contain bg-white rounded-2xl p-2"
              />
              <p className="text-center text-xs">
                Bayar persis{" "}
                <span className="font-heading font-bold text-primary">{formatCurrency(payment.total_bayar)}</span>
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};

export default RechargeDialog;
