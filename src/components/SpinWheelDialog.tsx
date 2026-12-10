import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import SheetHero from '@/components/SheetHero';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/database';
import { RotateCw, Ticket, Loader2 } from "@/lib/icons";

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
    const { data, count, error } = await supabase.from('spin_tickets').select('id', { count: 'exact' })
      .eq('user_id', user.id).eq('is_used', false).order('created_at').order('id').limit(1);
    if (error) throw error;
    setTicket(data?.[0]?.id ?? null);
    setTicketCount(count ?? 0);
  };
  const load = async () => {
    setLoading(true); setError(false);
    try {
      const [{ data, error }] = await Promise.all([
        supabase.from('spin_rewards').select('id,label,amount,fill').eq('is_active', true).gte('amount', 0).order('sort_order').order('id'),
        loadTickets(),
      ]);
      if (error) throw error;
      setRewards((data ?? []).map(r => ({ ...r, amount: Number(r.amount) })));
    } catch { setError(true); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (open && user) { setResult(null); void load(); } }, [open, user?.id]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const spin = async () => {
    if (!ticket || busy.current || rewards.length === 0) return;
    busy.current = true; setSpinning(true); setResult(null);
    try {
      const { data, error } = await supabase.rpc('spin_lucky_wheel', { _ticket_id: ticket });
      if (error) throw error;
      const outcome = data as { reward_id: string; label: string; amount: number };
      const index = rewards.findIndex(r => r.id === outcome.reward_id);
      const target = index >= 0 ? (360 - index * 360 / rewards.length) % 360 : 0;
      const normalized = ((rotation % 360) + 360) % 360;
      setRotation(rotation + 360 * 5 + (target - normalized + 360) % 360);
      const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 4200;
      timer.current = setTimeout(async () => {
        setResult({ id: outcome.reward_id, label: outcome.label, amount: Number(outcome.amount), fill: '' });
        setSpinning(false); busy.current = false;
        onSuccess();
        try { await loadTickets(); } catch { setError(true); }
      }, delay);
    } catch {
      setSpinning(false); busy.current = false;
      toast({ title: 'Gagal memutar roda', description: 'Silakan muat ulang lalu coba lagi.', variant: 'destructive' });
      void load();
    }
  };
  const slice = 360 / Math.max(rewards.length, 1);
  return (
    <Dialog open={open} onOpenChange={value => { if (!busy.current) onOpenChange(value); }}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-y-auto">
        <SheetHero icon={RotateCw} kicker="Putaran hadiah" title="Roda Hadiah" subtitle="Gunakan tiket dari undangan atau pemberian admin. 1 tiket = 1 putaran.">
          <div className="flex items-center justify-between rounded-2xl bg-primary-foreground/10 px-4 py-3">
            <span className="flex items-center gap-2 text-[12px]"><Ticket className="h-4 w-4" /> Tiket kamu</span>
            <span className="font-heading text-[22px] text-[hsl(var(--highlight))]">{ticketCount}</span>
          </div>
        </SheetHero>
        <div className="p-5">
        {loading ? <Loader2 className="h-8 w-8 animate-spin mx-auto my-16 text-primary" /> : error ? (
          <div className="text-center py-10 space-y-3"><p>Hadiah belum bisa dimuat.</p><Button variant="outline" onClick={() => void load()}>Coba lagi</Button></div>
        ) : rewards.length === 0 ? <p className="text-center py-12 text-muted-foreground">Hadiah belum tersedia.</p> : (
          <>
            <div className="lucky-wheel-stage">
              <div className="lucky-wheel-pointer" aria-hidden="true" />
              <svg viewBox="0 0 320 320" className="lucky-wheel" style={{ transform: `rotate(${rotation}deg)` }} role="img" aria-label="Roda hadiah">
                {rewards.map((reward, i) => {
                  const mid = -90 + i * slice;
                  const start = point(mid - slice / 2, 149);
                  const end = point(mid + slice / 2, 149);
                  const label = reward.amount > 0 ? formatCurrency(reward.amount) : reward.label;
                  return <g key={reward.id}>
                    {rewards.length === 1 ? <circle cx="160" cy="160" r="149" fill={reward.fill} /> : <path d={`M160,160 L${start.join(',')} A149,149 0 ${slice > 180 ? 1 : 0},1 ${end.join(',')} Z`} fill={reward.fill} className="lucky-wheel-sector" />}
                    <text transform={`rotate(${mid + 90},160,160)`} x="160" y="57" textAnchor="middle" className="lucky-wheel-label">{label.length > 20 ? label.slice(0, 18) + '…' : label}</text>
                  </g>;
                })}
                <circle cx="160" cy="160" r="26" className="lucky-wheel-hub" />
              </svg>
              <RotateCw className="lucky-wheel-center" aria-hidden="true" />
            </div>
            <div className="my-3 min-h-16 flex flex-col justify-center rounded-2xl bg-secondary p-3 text-center" aria-live="polite">
              {result ? <><p className="text-xs text-muted-foreground">Hadiah kamu</p><p className="text-xl font-bold text-success break-words">{result.amount > 0 ? formatCurrency(result.amount) : result.label}</p>{result.amount === 0 && <p className="text-xs text-muted-foreground">Hubungi admin untuk klaim.</p>}</> : <p className="text-sm text-muted-foreground">{spinning ? 'Roda sedang berputar…' : ticketCount === 0 ? 'Belum ada putaran tersedia' : 'Semoga beruntung!'}</p>}
            </div>
            <Button className="w-full h-12 rounded-2xl text-[14px]" disabled={spinning || !ticket} onClick={() => void spin()}><RotateCw className={spinning ? 'h-4 w-4 mr-2 animate-spin' : 'h-4 w-4 mr-2'} />{spinning ? 'Berputar…' : result ? 'Putar Lagi' : 'Putar Roda'}</Button>
          </>
        )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
export default SpinWheelDialog;
