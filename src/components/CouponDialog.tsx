import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCoupon, formatCurrency } from "@/lib/database";
import { Ticket, Gift, X, Sparkles } from "@/lib/icons";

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
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden shadow-none">
        <div className="modal-heading">
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[9px] uppercase tracking-normal text-foreground font-semibold">Bonus</p>
              <DialogTitle className="mt-2">Redeem Code</DialogTitle>
              <p className="text-[10px] text-foreground mt-0.5">Masukkan kode angka dari admin</p>
            </div>
            <Button variant="ghost" onClick={handleClose} className="w-8 h-8 rounded-lg bg-card hover:bg-card flex items-center justify-center">
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="bg-card px-5 pt-6 pb-6 mt-0 rounded-none relative">
          {showReward && reward ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-20 h-20 mx-auto bg-secondary   rounded-lg flex items-center justify-center animate-bounce shadow-none shadow-card">
                <Gift className="w-10 h-10 text-foreground" />
              </div>
              <h3 className="text-lg font-heading font-bold text-foreground">Selamat!</h3>
              <p className="text-[11px] text-muted-foreground">Kamu mendapatkan hadiah</p>
              <p className="text-2xl font-heading font-bold text-primary break-all">{formatCurrency(reward)}</p>
              <Button className="w-full h-11 rounded-lg bg-secondary   text-foreground text-xs font-bold" onClick={handleClose}>
                Klaim Sekarang
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="mx-auto w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mt-0 border-4 border-border shadow-sm">
                <Ticket className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground text-center mb-2">Kode Angka</p>
                <Input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="• • • • • • • •"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.replace(/\D/g, ""))}
                  className="text-center text-xl font-mono tracking-normal h-14 rounded-lg border-border focus-visible:ring-primary bg-secondary"
                />
              </div>
              <div className="flex items-start gap-2 p-3 rounded-lg bg-secondary   border border-border">
                <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <p className="text-[10px] text-muted-foreground leading-relaxed">Redeem code diberikan admin sebagai bonus loyalitas member.</p>
              </div>
              <Button className="w-full h-11 rounded-lg bg-secondary   text-foreground text-xs font-bold shadow-none shadow-card" onClick={handleSubmit} disabled={isLoading || !couponCode.trim()}>
                {isLoading ? "Memproses..." : "Klaim Hadiah"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CouponDialog;
