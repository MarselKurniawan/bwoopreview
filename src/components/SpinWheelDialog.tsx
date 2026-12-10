import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/database";
import { Gift, Loader2, RotateCw, Sparkles, Ticket } from "@/lib/icons";
import ConfettiBurst from "@/components/ConfettiBurst";

interface Props { open: boolean; onOpenChange: (open: boolean) => void; onSuccess: () => void; }
interface Reward { id: string; label: string; amount: number; fill: string; }

const point = (angle: number, radius: number) => {
  const radians = angle * Math.PI / 180;
  return [160 + radius * Math.cos(radians), 160 + radius * Math.sin(radians)];
};

const SpinWheelDialog = ({ open, onOpenChange, onSuccess }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [ticket, setTicket] = useState<string | null>(null);
  const [ticketCount, setTicketCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<Reward | null>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const loadTickets = async () => {
    if (!user) return;
    const { data, count, error } = await supabase.from("spin_tickets").select("id", { count: "exact" })
      .eq("user_id", user.id).eq("is_used", false).order("created_at").order("id").limit(1);
    if (error) throw error;
    setTicket(data?.[0]?.id ?? null);
    setTicketCount(count ?? 0);
  };

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data, error }] = await Promise.all([
        supabase.from("spin_rewards").select("id,label,amount,fill").eq("is_active", true).gte("amount", 0).order("sort_order").order("id"),
        loadTickets(),
      ]);
      if (error) throw error;
      setRewards((data ?? []).map((reward) => ({ ...reward, amount: Number(reward.amount) })));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (open && user) { setResult(null); void load(); } }, [open, user?.id]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const spin = async () => {
    if (!ticket || busy.current || rewards.length === 0) return;
    busy.current = true;
    setSpinning(true);
    setResult(null);
    try {
      const { data, error } = await supabase.rpc("spin_lucky_wheel", { _ticket_id: ticket });
      if (error) throw error;
      const outcome = data as { reward_id: string; label: string; amount: number };
      const index = rewards.findIndex((reward) => reward.id === outcome.reward_id);
      const target = index >= 0 ? (360 - index * 360 / rewards.length) % 360 : 0;
      const normalized = ((rotation % 360) + 360) % 360;
      setRotation(rotation + 360 * 5 + (target - normalized + 360) % 360);
      const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 4200;
      timer.current = setTimeout(async () => {
        setResult({ id: outcome.reward_id, label: outcome.label, amount: Number(outcome.amount), fill: "" });
        setSpinning(false);
        busy.current = false;
        onSuccess();
        try { await loadTickets(); } catch { setError(true); }
      }, delay);
    } catch {
      setSpinning(false);
      busy.current = false;
      toast({ title: "Gagal memutar roda", description: "Silakan muat ulang lalu coba lagi.", variant: "destructive" });
      void load();
    }
  };

  const slice = 360 / Math.max(rewards.length, 1);

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!busy.current) onOpenChange(value); }}>
      <DialogContent className="max-w-md gap-0 overflow-y-auto p-0">
        <ConfettiBurst active={Boolean(result)} />
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 pb-5 pt-2 pr-14">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Meja keberuntungan</p>
            <DialogTitle className="mt-2 text-3xl leading-tight">Putar roda.<br />Bawa pulang bonus.</DialogTitle>
            <DialogDescription className="mt-2 text-xs">Satu tiket untuk satu kesempatan.</DialogDescription>
          </div>
          <div className="mt-1 min-w-20 rounded-2xl bg-secondary px-3 py-3 text-center">
            <Ticket className="mx-auto h-5 w-5 text-primary" />
            <p className="mt-1 font-heading text-2xl text-primary">{ticketCount}</p>
            <p className="text-[9px] text-muted-foreground">tiket</p>
          </div>
        </header>

        {result && (
          <section className="relative overflow-hidden bg-[image:var(--gradient-night)] px-5 py-6 text-center text-primary-foreground" aria-live="polite">
            <Sparkles className="absolute left-6 top-5 h-5 w-5 text-primary-glow" />
            <Sparkles className="absolute bottom-5 right-6 h-4 w-4 text-primary-glow" />
            <Gift className="mx-auto h-9 w-9 text-primary-glow" />
            <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-primary-foreground/60">Kamu mendapatkan</p>
            <p className="mt-2 break-words font-heading text-3xl">{result.amount > 0 ? formatCurrency(result.amount) : result.label}</p>
            <p className="mt-2 text-[11px] text-primary-foreground/70">{result.amount === 0 ? "Hubungi admin untuk klaim hadiah." : "Hadiah sudah dikreditkan ke akunmu."}</p>
          </section>
        )}

        <div className="bg-secondary/50 px-5 py-5">
          {loading ? (
            <div className="flex min-h-72 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : error ? (
            <div className="space-y-3 py-16 text-center"><p className="text-sm">Hadiah belum bisa dimuat.</p><Button variant="outline" onClick={() => void load()}>Coba lagi</Button></div>
          ) : rewards.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">Hadiah belum tersedia.</p>
          ) : (
            <div className="relative mx-auto max-w-[330px] rounded-[2rem] bg-[image:var(--gradient-night)] p-4 shadow-card">
              <div className="mb-3 flex items-center justify-between px-2 text-[9px] uppercase tracking-[0.16em] text-primary-foreground/50"><span>BWOO lucky club</span><span>{rewards.length} hadiah aktif</span></div>
              <div className="lucky-wheel-stage mt-0">
                <div className="lucky-wheel-pointer" aria-hidden="true" />
                <svg viewBox="0 0 320 320" className="lucky-wheel" style={{ transform: `rotate(${rotation}deg)` }} role="img" aria-label="Roda hadiah">
                  {rewards.map((reward, index) => {
                    const mid = -90 + index * slice;
                    const start = point(mid - slice / 2, 149);
                    const end = point(mid + slice / 2, 149);
                    const label = reward.amount > 0 ? formatCurrency(reward.amount) : reward.label;
                    return (
                      <g key={reward.id}>
                        {rewards.length === 1 ? <circle cx="160" cy="160" r="149" fill={reward.fill} /> : <path d={`M160,160 L${start.join(",")} A149,149 0 ${slice > 180 ? 1 : 0},1 ${end.join(",")} Z`} fill={reward.fill} className="lucky-wheel-sector" />}
                        <text transform={`rotate(${mid + 90},160,160)`} x="160" y="57" textAnchor="middle" className="lucky-wheel-label">{label.length > 20 ? `${label.slice(0, 18)}…` : label}</text>
                      </g>
                    );
                  })}
                  <circle cx="160" cy="160" r="26" className="lucky-wheel-hub" />
                </svg>
                <RotateCw className="lucky-wheel-center" aria-hidden="true" />
              </div>
              <p className="mt-3 text-center text-[10px] text-primary-foreground/60" aria-live="polite">{spinning ? "Roda sedang berputar…" : ticketCount === 0 ? "Minta tiket melalui admin untuk bermain." : result ? "Masih punya tiket? Coba keberuntungan berikutnya." : "Tekan tombol di bawah dan biarkan roda memilih."}</p>
            </div>
          )}
        </div>
        <footer className="modal-footer">
          <Button className="h-12 w-full rounded-xl text-sm" disabled={spinning || !ticket || loading || rewards.length === 0} onClick={() => void spin()}>
            <RotateCw className={spinning ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />
            {spinning ? "Berputar…" : result ? "Gunakan tiket berikutnya" : "Putar sekarang"}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
};

export default SpinWheelDialog;
