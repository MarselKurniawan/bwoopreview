import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Product, formatCurrency, createInvestment, createTransaction, updateProfile, getUserProductInvestmentCount } from "@/lib/database";
import { useAuth } from "@/hooks/useAuth";
import { userFriendlyError } from "@/lib/utils";
import { CheckCircle2, Minus, Plus, Lock, Zap } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import { Receipt, Lightning, SquaresFour, CalendarBlank, TrendUp, Wallet, ArrowRight } from "@phosphor-icons/react";
import { useVipTitles } from "@/hooks/useVipTitles";

interface InvestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  balance: number;
  onSuccess: () => void;
}

const InvestDialog = ({ open, onOpenChange, product, balance, onSuccess }: InvestDialogProps) => {
  const { toast } = useToast();
  const { titleFor } = useVipTitles();
  const { user, profile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [ownedCount, setOwnedCount] = useState(0);

  useEffect(() => {
    if (!open || !product || !user) return;
    setQuantity(1);
    const termType = (product as Product & { term_type?: string }).term_type === "short" ? "short" : "long";
    getUserProductInvestmentCount(user.id, product.id, termType).then(setOwnedCount);
  }, [open, product, user]);

  if (!product) return null;

  const isShortTerm = (product as Product & { term_type?: string }).term_type === "short";
  const limit = isShortTerm ? 1 : (product.max_per_user && product.max_per_user > 0 ? product.max_per_user : null);
  const remaining = limit == null ? 99 : Math.max(0, limit - ownedCount);
  const stock = product.stock;
  const outOfStock = stock != null && stock <= 0;
  const stockCap = stock == null ? 99 : Math.max(0, stock);
  const maxBuyable = Math.min(99, remaining, stockCap);
  const limitReached = (limit != null && remaining <= 0) || outOfStock;

  const totalPrice = product.price * quantity;
  const totalDailyIncome = product.daily_income * quantity;
  const totalIncome = product.total_income * quantity;
  const canInvest = balance >= totalPrice && !limitReached && quantity <= maxBuyable;

  const handleInvest = async () => {
    if (outOfStock) {
      toast({ title: "Stok Habis", description: "Produk ini sudah habis dan tidak dapat dibeli.", variant: "destructive" });
      return;
    }
    if (limitReached) {
      toast({ title: "Batas Pembelian Tercapai", description: `Anda sudah membeli produk ini sebanyak ${ownedCount}x (maks. ${limit}).`, variant: "destructive" });
      return;
    }
    if (stock != null && quantity > stock) {
      toast({ title: "Stok Tidak Cukup", description: `Sisa stok hanya ${stock} unit.`, variant: "destructive" });
      return;
    }
    if (limit != null && quantity > remaining) {
      toast({ title: "Melebihi Batas", description: `Anda hanya bisa membeli ${remaining} unit lagi (maks. ${limit} per user).`, variant: "destructive" });
      return;
    }
    if (balance < totalPrice) {
      toast({ title: "Saldo Tidak Cukup", description: `Anda membutuhkan ${formatCurrency(totalPrice - balance)} lagi.`, variant: "destructive" });
      return;
    }
    if (!user || !profile) {
      toast({ title: "Silakan Login", description: "Anda perlu masuk akun terlebih dahulu untuk membeli produk.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      if (stock != null) {
        const { supabase } = await import("@/integrations/supabase/client");
        const { data: stockOk, error: stockErr } = await supabase.rpc("decrement_product_stock" as never, {
          _product_id: product.id,
          _qty: quantity,
        } as never);
        if (stockErr || !stockOk) {
          setIsLoading(false);
          toast({ title: "Stok Habis", description: "Produk ini baru saja habis. Silakan pilih produk lain.", variant: "destructive" });
          onSuccess();
          return;
        }
      }

      await updateProfile(user.id, { balance: profile.balance - totalPrice });
      await createInvestment({
        user_id: user.id,
        product_id: product.id,
        product_name: quantity > 1 ? `${product.name} (x${quantity})` : product.name,
        amount: totalPrice,
        daily_income: totalDailyIncome,
        total_income: totalIncome,
        validity: product.validity,
        days_remaining: product.validity,
        total_earned: 0,
        status: "active",
        term_type: (product as Product & { term_type?: string }).term_type === "short" ? "short" : "long",
        profit_mode: (product as Product & { profit_mode?: string }).profit_mode === "locked" ? "locked" : "daily",
      } as never);
      await createTransaction({
        user_id: user.id,
        type: "invest",
        amount: totalPrice,
        status: "success",
        description: `Pembelian Produk${quantity > 1 ? ` (x${quantity})` : ""}`,
      });

      setIsLoading(false);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setQuantity(1);
        onOpenChange(false);
        onSuccess();
      }, 2000);
    } catch (error) {
      setIsLoading(false);
      const friendly = userFriendlyError(error, "Pembelian Produk");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    }
  };

  const close = () => {
    if (isLoading) return;
    setSuccess(false);
    setQuantity(1);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!isLoading) { setSuccess(false); setQuantity(1); onOpenChange(nextOpen); } }}>
      <DialogContent className="modal-shell max-h-[92dvh] w-[95vw] gap-0 overflow-y-auto overscroll-contain p-0 sm:max-w-lg">
        {success ? (
          <div className="bg-card px-6 py-12 text-center">
            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-elegant">
              <CheckCircle2 className="h-10 w-10" />
              <span className="absolute inset-0 animate-ping rounded-full border border-primary/40" />
            </div>
            <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">Pesanan dikonfirmasi</p>
            <h3 className="mt-2 font-heading text-2xl text-foreground">Pembelian berhasil</h3>
            <p className="mt-2 text-sm font-semibold text-foreground">{product.name}</p>
            <div className="mt-5 rounded-2xl bg-secondary p-4"><p className="text-xs text-muted-foreground">Total dibayar</p><p className="mt-1 font-heading text-xl text-primary">{formatCurrency(totalPrice)}</p></div>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Zap className="h-4 w-4 text-primary" />Profit harian akan masuk ke saldo secara otomatis.</p>
          </div>
        ) : (
          <>
            <div className="modal-heading overflow-hidden !border-0 !bg-primary !p-5 !text-primary-foreground">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-primary-foreground/10" />
              <div aria-hidden className="pointer-events-none absolute bottom-0 right-12 h-20 w-20 rounded-full bg-primary-foreground/10 blur-xl" />
              <div className="relative flex items-center gap-3 pr-9">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary-foreground/25 bg-primary-foreground/15"><Receipt weight="duotone" className="h-6 w-6" /></div>
                <div><p className="!text-[9px] font-semibold uppercase tracking-[0.2em] !text-primary-foreground/75">BWOO · Checkout</p><DialogTitle className="mt-1 !text-xl">Konfirmasi pembelian</DialogTitle></div>
              </div>
              <DialogDescription className="relative mt-3 !text-xs !text-primary-foreground/80">Pilihanmu hari ini, langkah baru untuk asetmu.</DialogDescription>
            </div>

            <div className="modal-section space-y-4 !p-5">
              <section className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-secondary/60 p-3.5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary/10 bg-card p-2 shadow-sm">
                  {product.image ? <img src={product.image} alt={product.name} className="h-full w-full object-contain" /> : <SquaresFour weight="duotone" className="h-10 w-10 text-primary" />}
                </div>
                <div className="min-w-0 flex-1"><span className="inline-flex rounded-full border border-primary/15 bg-card px-2 py-0.5 text-[9px] font-semibold text-primary">{titleFor(product.vip_level)} · BWOO Collection</span><h3 className="mt-2 break-words text-sm font-semibold leading-snug text-foreground">{product.name}</h3><p className="mt-1.5 text-sm font-semibold text-primary">{formatCurrency(product.price)} <span className="text-[10px] font-normal text-muted-foreground">/ unit</span></p></div>
              </section>

              <section className="flex items-center justify-between gap-3">
                <div><label htmlFor="purchase-quantity" className="text-xs font-semibold text-foreground">Jumlah produk</label><p className="mt-1 text-[10px] text-muted-foreground">{limit != null ? `Maks. ${limit}/user · dimiliki ${ownedCount}` : "Sesuai stok tersedia"}</p></div>
                <div className="flex shrink-0 items-center rounded-xl border border-primary/20 bg-secondary/50 p-0.5">
                  <Button variant="ghost" type="button" aria-label="Kurangi jumlah" onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1} className="h-11 w-9 p-0 text-primary"><Minus className="h-3.5 w-3.5" /></Button>
                  <Input id="purchase-quantity" aria-label="Jumlah produk" type="number" min={1} max={maxBuyable} value={quantity} onChange={(event) => { const value = parseInt(event.target.value) || 1; setQuantity(Math.max(1, Math.min(maxBuyable || 1, value))); }} disabled={limitReached} className="h-9 w-10 rounded-none border-0 !bg-transparent p-0 text-center text-xs font-semibold shadow-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                  <Button variant="ghost" type="button" aria-label="Tambah jumlah" onClick={() => setQuantity(Math.min(maxBuyable, quantity + 1))} disabled={quantity >= maxBuyable || limitReached} className="h-11 w-9 p-0 text-primary"><Plus className="h-3.5 w-3.5" /></Button>
                </div>
              </section>

              <section aria-label="Ringkasan profit" className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-primary/15 bg-primary/5 p-3"><Lightning weight="duotone" className="mb-2 h-5 w-5 text-primary" /><p className="text-[10px] text-muted-foreground">Profit harian</p><p className="mt-1 break-words text-sm font-semibold text-primary">{formatCurrency(totalDailyIncome)}</p></div>
                <div className="rounded-xl border border-border bg-secondary/60 p-3"><CalendarBlank weight="duotone" className="mb-2 h-5 w-5 text-primary" /><p className="text-[10px] text-muted-foreground">Masa sewa</p><p className="mt-1 text-sm font-semibold text-foreground">{product.validity} hari</p></div>
                <div className="col-span-2 flex items-center gap-3 rounded-xl border border-border px-3 py-2.5"><TrendUp weight="duotone" className="h-5 w-5 shrink-0 text-primary" /><p className="flex-1 text-[10px] text-muted-foreground">Total potensi pendapatan</p><p className="text-right text-sm font-semibold text-foreground">{formatCurrency(totalIncome)}</p></div>
              </section>

              <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 to-secondary p-4">
                <div className="flex items-center justify-between gap-3"><span className="text-xs font-medium text-foreground">Total pembayaran</span><span className="break-words text-right text-2xl font-semibold tracking-tight text-primary">{formatCurrency(totalPrice)}</span></div>
                <div className="mt-3 flex items-center gap-2 border-t border-primary/15 pt-3 text-[11px]"><Wallet weight="duotone" className="h-4 w-4 text-primary" /><span className="flex-1 text-muted-foreground">Saldo tersedia</span><span className="font-semibold text-foreground">{formatCurrency(balance)}</span></div>
              </section>
              {balance < totalPrice && <p className="mb-3 text-xs text-destructive">Tambahkan {formatCurrency(totalPrice - balance)} untuk menyelesaikan pembelian.</p>}
              {limitReached && <div className="mb-3 flex items-center gap-2 rounded-lg bg-destructive/10 p-2.5"><Lock className="h-4 w-4 shrink-0 text-destructive" /><p className="text-[11px] text-destructive">{outOfStock ? "Stok produk ini sudah habis." : isShortTerm ? "Produk uji coba ini hanya bisa dibeli 1x seumur hidup dan tidak bisa dibeli ulang." : `Batas pembelian produk ini sudah tercapai (${limit}/user).`}</p></div>}
              <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground"><Lightning weight="duotone" className="h-4 w-4 shrink-0 text-primary" />Profit masuk otomatis setiap 24 jam. Tidak perlu klaim manual.</p>
            </div>

            <div className="modal-footer sticky bottom-0 z-10 flex items-center gap-3">
              <Button type="button" variant="outline" onClick={close} disabled={isLoading} className="h-11 flex-1 rounded-lg border-border text-primary">Batal</Button>
              <Button type="button" onClick={handleInvest} disabled={isLoading || !canInvest} className="h-12 flex-[2] rounded-xl text-xs font-semibold">{isLoading ? "Memproses pembelian..." : outOfStock ? "Stok habis" : limitReached ? "Batas tercapai" : `Beli · ${formatCurrency(totalPrice)}`}<ArrowRight weight="bold" className="ml-1 h-4 w-4 shrink-0" /></Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default InvestDialog;
