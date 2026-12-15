import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/database";
import { collectAllPages } from "@/lib/pagination";
import { getSpinRewardDetails } from "@/lib/spinRewardRules";
import { Gift, History, Loader2, Package, RotateCw, Sparkles, Ticket, Wallet } from "@/lib/icons";
import ConfettiBurst from "@/components/ConfettiBurst";

interface Props { open: boolean; onOpenChange: (open: boolean) => void; onSuccess: () => void; }
interface Reward { id: string; label: string; amount: number; fill: string; image_url: string | null; is_physical: boolean; }
interface RewardHistoryRow {
  id: string;
  amount: number;
  status: string;
  description: string;
  created_at: string;
  payment_metadata?: unknown;
}

const SpinWheelDialog = ({ open, onOpenChange, onSuccess }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("board");
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [ticket, setTicket] = useState<string | null>(null);
  const [ticketCount, setTicketCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState(false);
  const [activeTile, setActiveTile] = useState(-1);
  const [history, setHistory] = useState<RewardHistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const chase = useRef<ReturnType<typeof setInterval>>();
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

  const loadHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    setHistoryError(false);
    try {
      const rows = await collectAllPages<RewardHistoryRow>(async (from, to) => {
        const { data, error } = await supabase
          .from("transactions")
          .select("id,amount,status,description,created_at,payment_metadata")
          .eq("user_id", user.id)
          .eq("type", "spin_reward")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(from, to);
        if (error) throw error;
        return (data || []) as RewardHistoryRow[];
      });
      setHistory(rows);
    } catch {
      setHistoryError(true);
    } finally {
      setHistoryLoading(false);
    }
  };

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data, error }] = await Promise.all([
        supabase.from("spin_rewards").select("id,label,amount,fill,image_url,is_physical").eq("is_active", true).gte("amount", 0).order("sort_order").order("id"),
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

  useEffect(() => {
    if (open && user) {
      setResult(null);
      setActiveTab("board");
      void load();
      void loadHistory();
    }
  }, [open, user?.id]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); if (chase.current) clearInterval(chase.current); }, []);

  const spin = async () => {
    if (!ticket || busy.current || rewards.length === 0) return;
    busy.current = true;
    setSpinning(true);
    setResult(null);
    let step = 0;
    chase.current = setInterval(() => setActiveTile(step++ % boardSlots.length), 90);
    try {
      const { data, error } = await supabase.rpc("spin_lucky_wheel", { _ticket_id: ticket });
      if (error) throw error;
      const outcome = data as { reward_id: string; label: string; amount: number; is_physical?: boolean };
      const index = rewards.findIndex((reward) => reward.id === outcome.reward_id);
      const matchedReward = rewards[index];
      const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 4200;
      timer.current = setTimeout(async () => {
        if (chase.current) clearInterval(chase.current);
        setActiveTile(index);
        setResult({
          id: outcome.reward_id,
          label: outcome.label,
          amount: Number(outcome.amount),
          fill: matchedReward?.fill ?? "",
          image_url: matchedReward?.image_url ?? null,
          is_physical: outcome.is_physical ?? matchedReward?.is_physical ?? Number(outcome.amount) === 0,
        });
        setSpinning(false);
        busy.current = false;
        onSuccess();
        try { await loadTickets(); } catch { setError(true); }
        void loadHistory();
      }, delay);
    } catch {
      if (chase.current) clearInterval(chase.current);
      setActiveTile(-1);
      setSpinning(false);
      busy.current = false;
      toast({ title: "Gagal memutar roda", description: "Silakan muat ulang lalu coba lagi.", variant: "destructive" });
      void load();
    }
  };

  const rows = Math.max(4, Math.ceil((rewards.length - 4) / 2));
  const boardSlots: { row: number; col: number }[] = [];
  for (let col = 1; col <= 4; col++) boardSlots.push({ row: 1, col });
  for (let row = 2; row <= rows; row++) boardSlots.push({ row, col: 4 });
  for (let col = 3; col >= 1; col--) boardSlots.push({ row: rows, col });
  for (let row = rows - 1; row >= 2; row--) boardSlots.push({ row, col: 1 });

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!busy.current) onOpenChange(value); }}>
      <DialogContent className="flex max-w-md flex-col gap-0 overflow-hidden p-0">
        <ConfettiBurst active={Boolean(result)} />
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 pb-5 pt-2 pr-14">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Meja keberuntungan</p>
            <DialogTitle className="mt-2 text-2xl leading-tight">Papan hadiah<br />BWOO Lucky Club</DialogTitle>
            <DialogDescription className="mt-2 text-xs">Satu tiket untuk satu kesempatan.</DialogDescription>
          </div>
          <div className="mt-1 min-w-20 rounded-2xl bg-secondary px-3 py-3 text-center">
            <Ticket className="mx-auto h-5 w-5 text-primary" />
            <p className="mt-1 font-heading text-2xl text-primary">{ticketCount}</p>
            <p className="text-[9px] text-muted-foreground">tiket</p>
          </div>
        </header>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 flex-1 flex-col">
          <TabsList className="grid shrink-0 grid-cols-2">
            <TabsTrigger value="board"><Gift className="mr-2 h-4 w-4" />Papan</TabsTrigger>
            <TabsTrigger value="history"><History className="mr-2 h-4 w-4" />Riwayat Hadiah</TabsTrigger>
          </TabsList>

          <TabsContent value="board" className="mt-0 min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {result && (
              <section className="relative overflow-hidden bg-[image:var(--gradient-night)] px-5 py-6 text-center text-primary-foreground" aria-live="polite">
                <Sparkles className="absolute left-6 top-5 h-5 w-5 text-primary-glow" />
                <Sparkles className="absolute bottom-5 right-6 h-4 w-4 text-primary-glow" />
                {result.image_url ? <img src={result.image_url} alt={`Hadiah ${result.label}`} className="prize-result-photo" /> : result.is_physical ? <Package className="mx-auto h-9 w-9 text-primary-glow" /> : <Wallet className="mx-auto h-9 w-9 text-primary-glow" />}
                <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-primary-foreground/60">Kamu mendapatkan</p>
                <p className="mt-2 break-words font-heading text-3xl">{result.is_physical ? result.label : formatCurrency(result.amount)}</p>
                <p className="mt-2 text-[11px] text-primary-foreground/70">{result.is_physical ? "Hadiah fisik tercatat di Riwayat Hadiah dengan status menunggu klaim." : "Hadiah saldo sudah masuk ke akunmu."}</p>
                {result.is_physical && <Button variant="outline" className="mt-4 border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => setActiveTab("history")}>Lihat riwayat klaim</Button>}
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
                <div className="prize-machine mx-auto max-w-[350px] p-3">
                  <div className="mb-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-primary-foreground"><span>BWOO lucky club</span><Sparkles className="h-4 w-4" /></div>
                  <div className="prize-board" style={{ gridTemplateRows: `repeat(${rows}, minmax(70px, 1fr))` }} aria-label="Papan hadiah">
                    {boardSlots.map((slot, index) => {
                      const reward = rewards[index % rewards.length];
                      return <div key={index} data-tone={index % 3} data-active={activeTile === index} className="prize-tile" style={{ gridRow: slot.row, gridColumn: slot.col }}>
                        {reward.image_url ? <img src={reward.image_url} alt="" className="prize-photo" /> : reward.is_physical ? <Package weight="fill" className="prize-gift h-8 w-8" /> : <Wallet weight="fill" className="prize-gift h-8 w-8" />}
                        <span className="mt-1 break-words text-center text-[9px] font-bold leading-tight">{reward.is_physical ? reward.label : formatCurrency(reward.amount)}</span>
                      </div>;
                    })}
                    <div className="prize-center" style={{ gridRow: `2 / ${rows}`, gridColumn: "2 / 4" }}>
                      <div className="prize-lights" aria-hidden="true">✦ · ✦ · ✦</div>
                      <Gift weight="fill" className={spinning ? "h-16 w-16 animate-bounce" : "h-16 w-16"} />
                      <span className="mt-2 text-[10px] font-bold">{spinning ? "Memilih hadiah…" : "BONUS SPESIAL"}</span>
                      <div className="prize-lights mt-3" aria-hidden="true">✦ · ✦ · ✦</div>
                    </div>
                  </div>
                  <p className="mt-3 text-center text-xs font-bold text-primary-foreground" aria-live="polite">Kesempatan tersisa: {ticketCount}</p>
                  <p className="mt-2 text-center text-[10px] text-primary-foreground/80">{ticketCount === 0 ? "Minta tiket melalui admin untuk bermain." : "1 putaran menggunakan 1 tiket."}</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-0 min-h-0 flex-1 overflow-y-auto overscroll-contain p-5" data-testid="spin-history-list">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div><h3 className="text-sm">Riwayat hadiahmu</h3><p className="mt-1 text-[11px] text-muted-foreground">Saldo masuk otomatis. Barang fisik diklaim melalui admin.</p></div>
              <Button variant="outline" size="icon" aria-label="Muat ulang riwayat hadiah" disabled={historyLoading} onClick={() => void loadHistory()}><History className={historyLoading ? "animate-spin" : ""} /></Button>
            </div>
            {historyLoading ? (
              <div className="flex min-h-56 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : historyError ? (
              <div className="py-16 text-center"><p className="text-sm">Riwayat belum bisa dimuat.</p><Button variant="outline" className="mt-3" onClick={() => void loadHistory()}>Coba lagi</Button></div>
            ) : history.length === 0 ? (
              <div className="py-16 text-center"><History className="mx-auto h-9 w-9 text-primary" /><p className="mt-3 text-sm font-semibold">Belum ada hadiah</p><p className="mt-1 text-xs text-muted-foreground">Hasil putaranmu akan tercatat di sini.</p></div>
            ) : (
              <div className="space-y-3">
                {history.map((entry) => {
                  const details = getSpinRewardDetails(entry);
                  return (
                    <article key={entry.id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-primary">
                          {details.imageUrl ? <img src={details.imageUrl} alt={details.label} className="h-full w-full object-cover" /> : details.isPhysical ? <Package className="h-6 w-6" /> : <Wallet className="h-6 w-6" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="break-words text-sm">{details.isPhysical ? details.label : formatCurrency(Number(entry.amount))}</h4>
                            <Badge className={details.claimState === "pending" ? "bg-warning/10 text-warning" : "bg-success-light text-success"}>{details.isPhysical ? details.claimState === "pending" ? "Menunggu klaim" : details.claimState === "claimed" ? "Sudah diklaim" : "Tercatat" : "Sudah masuk"}</Badge>
                          </div>
                          <p className="mt-2 text-[10px] text-muted-foreground">{new Date(entry.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                          {details.isPhysical && details.claimState === "pending" && <p className="mt-3 rounded-xl bg-secondary p-3 text-[11px] text-secondary-foreground">Tunjukkan riwayat ini kepada admin untuk proses serah terima hadiah.</p>}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {activeTab === "board" && <footer className="modal-footer shrink-0">
          <Button className="h-12 w-full rounded-xl text-sm" disabled={spinning || !ticket || loading || rewards.length === 0} onClick={() => void spin()}>
            <RotateCw className={spinning ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />
            {spinning ? "Berputar…" : result ? "Gunakan tiket berikutnya" : "Putar sekarang"}
          </Button>
        </footer>}
      </DialogContent>
    </Dialog>
  );
};

export default SpinWheelDialog;
