import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import SheetHero from "@/components/SheetHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCoupon, formatCurrency } from "@/lib/database";
import { Ticket, Gift, Sparkles } from "@/lib/icons";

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

  useEffect(() => {
    if (open && prefillCode) setCouponCode(prefillCode.replace(/\D/g, ""));
  }, [open, prefillCode]);

  const handleSubmit = async () => {
    if (!couponCode.trim()) {
      toast({ title: "Kode Kosong", description: "Masukkan kode redeem", variant: "destructive" });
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
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <SheetHero icon={Ticket} kicker="Hadiah member" title="Kode Kupon" subtitle="Tukar kode angka dari admin jadi saldo." />
        <div className="p-5">
          {showReward && reward ? (
            <div className="space-y-4 rounded-3xl bg-hero p-6 text-center text-primary-foreground shadow-glow">
              <Gift className="mx-auto h-14 w-14 animate-bounce" />
              <p className="text-[12px] uppercase tracking-[0.18em] opacity-80">Selamat, kamu dapat</p>
              <p className="font-heading text-[32px] leading-none break-all">{formatCurrency(reward)}</p>
              <Button variant="secondary" className="h-12 w-full rounded-2xl" onClick={handleClose}>Masukkan ke saldo</Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-3xl border-2 border-dashed border-primary/40 bg-secondary p-5">
                <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-card" />
                <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-card" />
                <p className="mb-3 text-center text-[12px] font-heading text-primary">Masukkan kode angka</p>
                <Input inputMode="numeric" pattern="[0-9]*" placeholder="0000 0000" aria-label="Kode kupon"
                  value={couponCode} onChange={(e) => setCouponCode(e.target.value.replace(/\D/g, ""))}
                  className="h-16 rounded-2xl border-0 bg-card text-center font-heading text-2xl tracking-[0.3em] shadow-card" />
              </div>
              <div className="flex items-start gap-2 text-[12px] text-muted-foreground">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> Kode dibagikan admin di grup resmi sebagai bonus loyalitas.
              </div>
              <Button className="h-12 w-full rounded-2xl text-[14px]" onClick={handleSubmit} disabled={isLoading || !couponCode.trim()}>
                {isLoading ? "Memproses..." : "Tukar kode"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CouponDialog;
