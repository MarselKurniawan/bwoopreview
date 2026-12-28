import { normalizeCouponCode } from "@/lib/couponCode";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCoupon, formatCurrency } from "@/lib/database";
import { ArrowRight, Gift, Sparkles, Ticket } from "@/lib/icons";
import ConfettiBurst from "@/components/ConfettiBurst";
import { useDialogViewport } from "@/hooks/useDialogViewport";

interface CouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  prefillCode?: string;
}

const CouponDialog = ({ open, onOpenChange, onSuccess, prefillCode }: CouponDialogProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [couponCode, setCouponCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [reward, setReward] = useState<number | null>(null);
  const [showReward, setShowReward] = useState(false);
  const viewportStyle = useDialogViewport(open);

  useEffect(() => {
    if (open && prefillCode) setCouponCode(normalizeCouponCode(prefillCode));
  }, [open, prefillCode]);

  const handleSubmit = async () => {
    if (!couponCode.trim()) {
      toast({ title: "Kode Kosong", description: "Masukkan kode kupon yang kamu terima.", variant: "destructive" });
      return;
    }
    if (!user) return;
    setIsLoading(true);
    const result = await useCoupon(couponCode, user.id);
    setIsLoading(false);
    if (!result.success) {
      toast({ title: "Kode Tidak Valid", description: result.message, variant: "destructive" });
      return;
    }
    setReward(result.reward || 0);
    setShowReward(true);
  };

  const handleClose = () => {
    setCouponCode("");
    setReward(null);
    setShowReward(false);
    onOpenChange(false);
    if (reward) onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && handleClose()}>
      <DialogContent style={viewportStyle} className="flex max-w-md flex-col gap-0 overflow-y-auto overscroll-contain p-0">
        <ConfettiBurst active={showReward && Boolean(reward)} />
        {showReward && reward ? (
          <>
          <div className="relative flex shrink-0 flex-col items-center justify-center overflow-hidden bg-[image:var(--gradient-night)] px-7 py-8 text-center text-primary-foreground" role="status">
            <div className="absolute left-1/2 top-28 h-52 w-52 -translate-x-1/2 rounded-full border border-primary-foreground/15" />
            <div className="absolute left-1/2 top-36 h-36 w-36 -translate-x-1/2 rounded-full border border-primary-foreground/15" />
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-primary-foreground text-primary shadow-glow">
              <Gift className="h-11 w-11" />
            </span>
            <p className="relative mt-7 text-[11px] uppercase tracking-[0.22em] text-primary-glow">Kupon berhasil ditukar</p>
            <DialogTitle className="relative mt-3 text-3xl text-primary-foreground">Selamat!</DialogTitle>
            <DialogDescription className="relative mt-2 text-sm text-primary-foreground/70">Bonus spesial sudah masuk ke saldomu.</DialogDescription>
            <p className="relative mt-7 break-all font-heading text-4xl">{formatCurrency(reward)}</p>
          </div>
          <footer className="modal-footer sticky bottom-0 z-10">
            <Button variant="secondary" className="h-12 w-full rounded-xl" onClick={handleClose}>
              Lihat saldo saya <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </footer>
          </>
        ) : (
          <>
            <header className="shrink-0 border-b border-border px-5 pb-5 pt-2">
              <div className="flex items-center gap-3 pr-10">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary"><Ticket className="h-6 w-6" /></span>
                <div><p className="text-[10px] uppercase tracking-[0.16em] text-primary">Bonus member</p><DialogTitle className="mt-1 text-2xl">Punya kode kupon?</DialogTitle></div>
              </div>
              <DialogDescription className="mt-3 text-xs leading-relaxed">Masukkan kode huruf dari admin. Saldo bonus langsung dikreditkan setelah kode valid.</DialogDescription>
            </header>

            <div className="shrink-0 p-5">
              <div className="relative overflow-hidden rounded-[1.75rem] bg-secondary px-5 py-7">
                <span className="absolute -left-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-card" />
                <span className="absolute -right-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-card" />
                <div className="border-y border-dashed border-primary/30 py-6">
                  <label htmlFor="coupon-code" className="block text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Kode kupon kamu</label>
                  <Input
                    id="coupon-code"
                    inputMode="text"
                    pattern="[A-Za-z]*"
                    autoCapitalize="characters"
                    placeholder="BWOOBONUS"
                    value={couponCode}
                    onChange={(event) => setCouponCode(normalizeCouponCode(event.target.value))}
                    className="mt-4 h-16 border-0 bg-card text-center font-heading text-xl tracking-[0.15em] shadow-card"
                  />
                </div>
                <p className="mt-5 text-center text-[10px] text-muted-foreground">Hanya huruf · tanpa spasi · sekali pakai sesuai ketentuan</p>
              </div>
              <div className="mt-5 flex items-start gap-3 px-1 text-[11px] leading-relaxed text-muted-foreground">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                Kode dibagikan admin melalui kanal resmi sebagai bonus loyalitas member.
              </div>
            </div>
            <footer className="modal-footer sticky bottom-0 z-10">
              <Button className="h-12 w-full rounded-xl text-sm" onClick={() => void handleSubmit()} disabled={isLoading || !couponCode.trim()}>
                {isLoading ? "Memeriksa kode..." : "Tukar jadi saldo"}<ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CouponDialog;
