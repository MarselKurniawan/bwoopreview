import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Product, formatCurrency, createInvestment, createTransaction, updateProfile, processReferralCommission, getUserProductInvestmentCount } from "@/lib/database";
import { useAuth } from "@/hooks/useAuth";
import { userFriendlyError } from "@/lib/utils";
import { TrendingUp, CheckCircle2, Minus, Plus, Lock, X, Wallet, Sparkles } from "@/lib/icons";
import { Input } from "@/components/ui/input";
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
    const termType = (product as any).term_type === 'short' ? 'short' : 'long';
    getUserProductInvestmentCount(user.id, product.id, termType).then(setOwnedCount);
  }, [open, product, user]);

  if (!product) return null;

  // Produk jangka pendek: WAJIB hanya bisa dibeli 1x seumur hidup (walau kontrak sudah selesai).
  // Produk jangka panjang: pakai max_per_user (null/0 = unlimited).
  const isShortTerm = (product as any).term_type === 'short';
  const limit = isShortTerm ? 1 : (product.max_per_user && product.max_per_user > 0 ? product.max_per_user : null);
  const remaining = limit == null ? 99 : Math.max(0, limit - ownedCount);
  const stock = (product as any).stock as number | null | undefined;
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
      toast({
        title: "Stok Habis",
        description: "Produk ini sudah habis dan tidak dapat dibeli.",
        variant: "destructive",
      });
      return;
    }
    if (limitReached) {
      toast({
        title: "Batas Pembelian Tercapai",
        description: `Anda sudah membeli produk ini sebanyak ${ownedCount}x (maks. ${limit}).`,
        variant: "destructive",
      });
      return;
    }
    if (stock != null && quantity > stock) {
      toast({
        title: "Stok Tidak Cukup",
        description: `Sisa stok hanya ${stock} unit.`,
        variant: "destructive",
      });
      return;
    }
    if (limit != null && quantity > remaining) {
      toast({
        title: "Melebihi Batas",
        description: `Anda hanya bisa membeli ${remaining} unit lagi (maks. ${limit} per user).`,
        variant: "destructive",
      });
      return;
    }
    if (balance < totalPrice) {
      toast({
        title: "Saldo Tidak Cukup",
        description: `Anda membutuhkan ${formatCurrency(totalPrice - balance)} lagi.`,
        variant: "destructive",
      });
      return;
    }

    if (!user || !profile) {
      toast({
        title: "Silakan Login",
        description: "Anda perlu masuk akun terlebih dahulu untuk membeli produk.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Atomically decrement stock (server-side guarded). Skips if stock is unlimited.
      if (stock != null) {
        const { supabase } = await import('@/integrations/supabase/client');
        const { data: stockOk, error: stockErr } = await supabase.rpc('decrement_product_stock' as any, {
          _product_id: product.id,
          _qty: quantity,
        });
        if (stockErr || !stockOk) {
          setIsLoading(false);
          toast({
            title: "Stok Habis",
            description: "Produk ini baru saja habis. Silakan pilih produk lain.",
            variant: "destructive",
          });
          onSuccess();
          return;
        }
      }

      // Deduct balance
      await updateProfile(user.id, {
        balance: profile.balance - totalPrice,
      });

      // Create investment with quantity multiplied values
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
        status: 'active',
        term_type: (product as any).term_type === 'short' ? 'short' : 'long',
        profit_mode: (product as any).profit_mode === 'locked' ? 'locked' : 'daily',
      } as any);

      // Create transaction record
      await createTransaction({
        user_id: user.id,
        type: 'invest',
        amount: totalPrice,
        status: 'success',
        description: `Pembelian Produk${quantity > 1 ? ` (x${quantity})` : ''}`,
      });

      // Process referral commission for upline (commission on purchase)
      await processReferralCommission(user.id, totalPrice, product.price);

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
      toast({
        title: friendly.title,
        description: friendly.description,
        variant: "destructive",
      });
    }
  };

  const close = () => {
    if (isLoading) return;
    setSuccess(false);
    setQuantity(1);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!isLoading) { setSuccess(false); setQuantity(1); onOpenChange(o); } }}>
      <DialogContent className="w-[95vw] sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain p-0 gap-0">
        {success ? (
          <div className="py-14 px-6 text-center space-y-4 bg-card">
            <div className="w-16 h-16 bg-secondary rounded-lg flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">Investasi Berhasil!</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Anda akan mulai mendapat income harian
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Gradient header */}
            <div className="modal-heading">
              {/* soft decorative circles */}

              <Button variant="ghost"
                type="button"
                onClick={close}
                disabled={isLoading}
                className="absolute top-5 right-5 w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:bg-card transition-colors"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </Button>

              <p className="text-[11px] font-semibold tracking-normal uppercase text-foreground relative z-10">
                Investasi
              </p>
              <h2 className="text-2xl font-bold mt-1 relative z-10">Konfirmasi Pembelian</h2>
              <p className="text-sm text-foreground mt-1 relative z-10">
                Review detail sebelum melanjutkan
              </p>
            </div>

            {/* Body */}
            <div className="modal-section space-y-5">
              {/* Product name + vip badge */}
              <div className="text-center space-y-1">
                <h3 className="font-semibold text-foreground">{product.name}</h3>
                <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-secondary text-primary">
                  {titleFor(product.vip_level)}
                </span>
              </div>

              {/* Quantity selector */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-normal text-primary">
                  Jumlah
                </label>
                {limit != null && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Maks {limit}/user &middot; sudah punya {ownedCount} &middot; sisa {remaining}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <Button variant="ghost"
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="h-11 w-11 shrink-0 rounded-lg border border-border text-primary flex items-center justify-center disabled:opacity-40 hover:bg-secondary transition-colors"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min={1}
                      max={maxBuyable}
                      value={quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 1;
                        setQuantity(Math.max(1, Math.min(maxBuyable || 1, val)));
                      }}
                      disabled={limitReached}
                      className="h-11 text-center rounded-lg border-border bg-secondary focus-visible:ring-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                  <Button variant="ghost"
                    type="button"
                    onClick={() => setQuantity(Math.min(maxBuyable, quantity + 1))}
                    disabled={quantity >= maxBuyable || limitReached}
                    className="h-11 w-11 shrink-0 rounded-lg border border-border text-primary flex items-center justify-center disabled:opacity-40 hover:bg-secondary transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Stats card */}
              <div className="rounded-lg border border-border bg-secondary p-4 space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Harga per unit</span>
                  <span className="font-semibold text-foreground">{formatCurrency(product.price)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Penghasilan Harian</span>
                  <span className="font-semibold text-primary">
                    {formatCurrency(totalDailyIncome)}
                    {quantity > 1 && <span className="text-xs text-muted-foreground ml-1">({quantity}x)</span>}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Masa Berlaku</span>
                  <span className="font-semibold text-foreground">{product.validity} Hari</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Penghasilan</span>
                  <span className="font-bold text-primary">
                    {formatCurrency(totalIncome)}
                    {quantity > 1 && <span className="text-xs text-muted-foreground ml-1">({quantity}x)</span>}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-1 border-t border-border">
                  <span className="text-muted-foreground">ROI</span>
                  <span className="font-bold text-primary">
                    +{((product.total_income / product.price - 1) * 100).toFixed(0)}%
                  </span>
                </div>
              </div>

              {/* Total price */}
              <div className="rounded-lg bg-secondary   p-4 text-foreground flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">Total Investasi</span>
                <span className="text-2xl font-bold">{formatCurrency(totalPrice)}</span>
              </div>

              {/* Balance check */}
              <div className={`rounded-lg p-4 flex items-center justify-between ${canInvest ? 'bg-secondary border border-border' : 'bg-destructive/10 border border-border'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${canInvest ? 'bg-secondary' : 'bg-destructive/10'}`}>
                    <Wallet className={`w-4 h-4 ${canInvest ? 'text-primary' : 'text-destructive'}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Saldo Anda</p>
                    <p className="text-sm font-bold text-foreground">{formatCurrency(balance)}</p>
                  </div>
                </div>
                {!canInvest && balance < totalPrice && (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-destructive/10 text-destructive">
                    Saldo Kurang
                  </span>
                )}
              </div>
              {balance < totalPrice && (
                <p className="text-xs text-destructive -mt-2 px-1">
                  Butuh {formatCurrency(totalPrice - balance)} lagi untuk investasi ini
                </p>
              )}

              {limitReached && (
                <div className="rounded-lg p-3.5 bg-destructive/10 border border-border flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
                    <Lock className="w-3.5 h-3.5 text-destructive" />
                  </div>
                  <p className="text-xs text-destructive leading-relaxed">
                    {outOfStock
                      ? "Stok produk ini sudah habis."
                      : isShortTerm
                        ? "Produk uji coba ini hanya bisa dibeli 1x seumur hidup dan tidak bisa dibeli ulang."
                        : `Anda sudah mencapai batas pembelian produk ini (${limit}/user).`}
                  </p>
                </div>
              )}

              {!limitReached && canInvest && (
                <div className="rounded-lg p-3.5 bg-secondary border border-border flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  <p className="text-xs text-primary leading-relaxed">
                    Income harian mulai dihitung segera setelah pembelian dikonfirmasi.
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={close}
                  disabled={isLoading}
                  className="flex-1 h-12 rounded-lg border-border text-primary hover:bg-secondary font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  onClick={handleInvest}
                  disabled={isLoading || !canInvest}
                  className="flex-[2] h-12 rounded-lg bg-secondary     font-semibold shadow-none shadow-card"
                >
                  {isLoading
                    ? "Memproses..."
                    : outOfStock
                      ? "Stok Habis"
                      : limitReached
                        ? "Batas Tercapai"
                        : `Investasi ${formatCurrency(totalPrice)}`}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default InvestDialog;
