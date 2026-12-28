import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/database";
import { CalendarCheck, Check, Coins, Flame, Lock, Sparkles } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useDialogViewport } from "@/hooks/useDialogViewport";

interface CheckinRecord {
  day_number: number;
  reward_amount: number;
  checked_in_at: string;
}

interface DailyCheckinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const getTodayDayNumber = () => new Date().getDay() === 0 ? 7 : new Date().getDay();
const getStartOfWeek = () => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() + (dayOfWeek === 0 ? -6 : 1 - dayOfWeek));
  monday.setHours(0, 0, 0, 0);
  return monday;
};

const DailyCheckinDialog = ({ open, onOpenChange, onSuccess }: DailyCheckinDialogProps) => {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [checkins, setCheckins] = useState<CheckinRecord[]>([]);
  const [canCheckin, setCanCheckin] = useState(false);
  const [showReward, setShowReward] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const todayDayNumber = getTodayDayNumber();
  const viewportStyle = useDialogViewport(open);

  useEffect(() => {
    if (open && user) void loadCheckins();
  }, [open, user]);

  const loadCheckins = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("daily_checkins")
      .select("day_number, reward_amount, checked_in_at")
      .eq("user_id", user.id)
      .gte("checked_in_at", getStartOfWeek().toISOString())
      .order("checked_in_at", { ascending: true });
    const records = (data || []) as CheckinRecord[];
    setCheckins(records);
    const today = new Date().toDateString();
    setCanCheckin(!records.some((record) => new Date(record.checked_in_at).toDateString() === today));
    setShowReward(false);
  };

  const handleCheckin = async () => {
    if (!user || !profile || !canCheckin || isChecking) return;
    setIsChecking(true);
    try {
      const { data, error } = await supabase.rpc("claim_daily_checkin");
      if (error) throw error;
      const reward = (data as { reward_amount: number }).reward_amount;
      setRewardAmount(reward);
      setCanCheckin(false);
      setShowReward(true);
      await refreshProfile();
      onSuccess?.();
      toast({ title: "Absen berhasil", description: `+${formatCurrency(reward)} masuk ke saldo` });
    } catch (error) {
      console.error("Checkin error:", error);
      toast({ title: "Check-in belum berhasil", description: (error as { message?: string }).message || "Check-in belum tersimpan. Coba lagi.", variant: "destructive" });
    } finally {
      setIsChecking(false);
    }
  };

  const checkedDaysMap = new Map<number, CheckinRecord>();
  checkins.forEach((checkin) => checkedDaysMap.set(checkin.day_number, checkin));
  const weekTotal = checkins.reduce((sum, checkin) => sum + Number(checkin.reward_amount || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={viewportStyle} className="flex max-w-md flex-col gap-0 overflow-y-auto overscroll-contain p-0">
        <header className="relative shrink-0 overflow-hidden bg-[image:var(--gradient-night)] px-5 pb-7 pt-4 text-primary-foreground">
          <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full border-[22px] border-primary-foreground/10" />
          <div className="relative flex items-start justify-between gap-4 pr-8">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-primary-glow">Rutinitas mingguan</p>
              <DialogTitle className="mt-2 text-3xl text-primary-foreground">Satu ketuk.<br />Bonus tiap hari.</DialogTitle>
              <DialogDescription className="mt-2 text-xs text-primary-foreground/70">Jaga ritme check-in selama sepekan.</DialogDescription>
            </div>
            <CalendarCheck className="mt-2 h-9 w-9 shrink-0 text-primary-glow" />
          </div>
          <div className="relative mt-6 flex items-end justify-between border-t border-primary-foreground/15 pt-4">
            <div><p className="text-[10px] text-primary-foreground/60">Bonus terkumpul</p><p className="mt-1 break-all font-heading text-xl">{formatCurrency(weekTotal)}</p></div>
            <div className="flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-2 text-xs"><Flame className="h-4 w-4 text-primary-glow" /> {checkins.length} hari beruntun</div>
          </div>
        </header>

        <div className="shrink-0 p-5">
          {showReward && (
            <div className="mb-5 flex items-center gap-4 rounded-2xl border border-primary/20 bg-secondary p-4" role="status">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Sparkles className="h-6 w-6" /></span>
              <div><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Bonus hari ini</p><p className="mt-1 break-all font-heading text-xl text-primary">+{formatCurrency(rewardAmount)}</p></div>
            </div>
          )}

          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm">Kalender pekan ini</h3>
            <span className="text-[10px] text-muted-foreground">Senin — Minggu</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {DAY_LABELS.map((label, index) => {
              const dayNumber = index + 1;
              const isChecked = checkedDaysMap.has(dayNumber);
              const isToday = dayNumber === todayDayNumber;
              const isFuture = dayNumber > todayDayNumber;
              const isMissed = !isChecked && !isToday && !isFuture;
              return (
                <div key={dayNumber} className={cn(
                  "relative min-h-24 rounded-2xl border p-2 text-center",
                  isChecked && "border-primary bg-secondary",
                  isToday && !isChecked && "border-primary bg-card shadow-card",
                  isMissed && "border-border bg-muted/50 opacity-60",
                  isFuture && "border-dashed border-border bg-card",
                  isToday && "row-span-2",
                )}>
                  <p className={cn("text-[10px] font-semibold", isToday ? "text-primary" : "text-muted-foreground")}>{label}</p>
                  <div className={cn("mx-auto mt-3 flex h-8 w-8 items-center justify-center rounded-full", isChecked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                    {isChecked ? <Check className="h-4 w-4" /> : isMissed ? <Lock className="h-3 w-3" /> : <span className="text-[11px] font-heading">{dayNumber}</span>}
                  </div>
                  <p className="mt-2 text-[9px] text-muted-foreground">{isChecked ? "Selesai" : isToday ? "Hari ini" : isFuture ? "Nanti" : "Terlewat"}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-3 text-[11px] text-muted-foreground">
            <Coins className="h-4 w-4 shrink-0 text-primary" />
            {canCheckin ? "Bonus acak Rp100–Rp499 menunggumu hari ini." : "Check-in hari ini selesai. Kembali lagi besok."}
          </div>
        </div>
        <footer className="modal-footer sticky bottom-0 z-10">
          <Button onClick={() => void handleCheckin()} disabled={!canCheckin || isChecking} className="h-12 w-full rounded-xl text-sm">
            {isChecking ? "Menyimpan check-in..." : canCheckin ? "Check-in hari ini" : "Sampai jumpa besok"}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
};

export default DailyCheckinDialog;
