import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import SheetHero from "@/components/SheetHero";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/database";
import { CalendarCheck, Coins, Lock, Check, Flame, Zap } from "@/lib/icons";
import { cn } from "@/lib/utils";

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

const getTodayDayNumber = (): number => {
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 7 : jsDay;
};

const getStartOfWeek = (): Date => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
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

  useEffect(() => {
    if (open && user) loadCheckins();
  }, [open, user]);

  const loadCheckins = async () => {
    if (!user) return;
    const startOfWeek = getStartOfWeek();
    const { data } = await supabase
      .from("daily_checkins")
      .select("day_number, reward_amount, checked_in_at")
      .eq("user_id", user.id)
      .gte("checked_in_at", startOfWeek.toISOString())
      .order("checked_in_at", { ascending: true });

    const records = (data || []) as CheckinRecord[];
    setCheckins(records);

    const today = new Date().toDateString();
    const checkedToday = records.some(
      (r) => new Date(r.checked_in_at).toDateString() === today
    );
    setCanCheckin(!checkedToday);
    setShowReward(false);
  };

  const handleCheckin = async () => {
    if (!user || !profile || !canCheckin || isChecking) return;
    setIsChecking(true);

    try {
      const reward = Math.floor(Math.random() * 900) + 100;
      setRewardAmount(reward);

      await supabase.from("daily_checkins").insert({
        user_id: user.id,
        day_number: todayDayNumber,
        reward_amount: reward,
      });

      await supabase
        .from("profiles")
        .update({ balance: profile.balance + reward })
        .eq("user_id", user.id);

      setCanCheckin(false);
      setShowReward(true);
      await refreshProfile();
      onSuccess?.();

      toast({
        title: "Absen berhasil",
        description: `+${formatCurrency(reward)} masuk ke saldo`,
      });
    } catch (error) {
      console.error("Checkin error:", error);
      toast({
        title: "Gagal Absen",
        description: "Terjadi kesalahan, coba lagi nanti.",
        variant: "destructive",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const checkedDaysMap = new Map<number, CheckinRecord>();
  checkins.forEach((c) => checkedDaysMap.set(c.day_number, c));
  const streak = checkins.length;
  const weekTotal = checkins.reduce((s, c) => s + Number(c.reward_amount || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <SheetHero icon={CalendarCheck} kicker="Bonus harian" title="Check-in" subtitle="Datang tiap hari, kumpulkan saldo bonus.">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-primary-foreground/10 px-4 py-3">
              <p className="flex items-center gap-1 text-[11px] opacity-80"><Flame className="h-3.5 w-3.5" /> Beruntun</p>
              <p className="font-heading text-[22px] text-[hsl(var(--highlight))]">{streak} <span className="text-[12px] text-primary-foreground/80">hari</span></p>
            </div>
            <div className="rounded-2xl bg-primary-foreground/10 px-4 py-3">
              <p className="flex items-center gap-1 text-[11px] opacity-80"><Coins className="h-3.5 w-3.5" /> Minggu ini</p>
              <p className="font-heading text-[18px] break-all">{formatCurrency(weekTotal)}</p>
            </div>
          </div>
        </SheetHero>
        <div className="space-y-4 p-5">
          <div className="flex items-end justify-between gap-1.5">
            {DAY_LABELS.map((label, i) => {
              const dayNum = i + 1;
              const isChecked = checkedDaysMap.has(dayNum);
              const isToday = dayNum === todayDayNumber;
              const isFuture = dayNum > todayDayNumber;
              const isMissed = !isChecked && !isToday && !isFuture;
              return (
                <div key={dayNum} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className={cn("flex w-full items-center justify-center rounded-full transition-all",
                    isToday ? "h-16" : "h-12",
                    isChecked && "bg-hero text-primary-foreground shadow-glow",
                    isToday && !isChecked && "bg-card text-primary ring-2 ring-primary",
                    isMissed && "bg-destructive/10 text-destructive",
                    isFuture && "bg-secondary text-muted-foreground")}>
                    {isChecked ? <Check className="h-4 w-4" /> : isMissed ? <Lock className="h-3.5 w-3.5" /> : isToday ? <Zap className="h-5 w-5" /> : <span className="text-[11px] font-heading">{dayNum}</span>}
                  </div>
                  <span className={cn("text-[10px] font-heading", isToday ? "text-primary" : "text-muted-foreground")}>{label}</span>
                </div>
              );
            })}
          </div>
          {showReward ? (
            <div className="rounded-3xl bg-hero p-5 text-center text-primary-foreground shadow-glow">
              <p className="text-[11px] uppercase tracking-[0.18em] opacity-80">Hadiah hari ini</p>
              <p className="mt-1 font-heading text-[28px] break-all">+{formatCurrency(rewardAmount)}</p>
              <p className="text-[12px] opacity-80">Sudah masuk ke saldo</p>
            </div>
          ) : (
            <p className="rounded-2xl bg-secondary px-4 py-3 text-center text-[12px] text-muted-foreground">
              {canCheckin ? "Bonus acak Rp 100 – Rp 1.000 menunggumu hari ini." : "Check-in hari ini selesai. Kembali besok ya!"}
            </p>
          )}
          <Button onClick={handleCheckin} disabled={!canCheckin || isChecking} className="h-12 w-full rounded-2xl text-[14px]">
            {isChecking ? "Memproses..." : canCheckin ? "Check-in sekarang" : "Sudah check-in"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DailyCheckinDialog;
