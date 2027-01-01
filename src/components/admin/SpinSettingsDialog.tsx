import { useEffect, useRef, useState } from "react";
import { formatRupiahInput, parseRupiahInput } from "@/lib/rupiahInput";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { userFriendlyError } from "@/lib/utils";
import { collectAllPages } from "@/lib/pagination";
import { getSpinRewardDetails, isValidSpinRewardAmount, normalizeSpinRewardAmount } from "@/lib/spinRewardRules";
import { CheckCircle, Gift, History, Image as ImageIcon, Loader2, Package, Plus, Trash2, Upload, Wallet } from "@/lib/icons";

interface Reward {
  id?: string;
  clientKey?: string;
  label: string;
  amount: number;
  weight: number;
  fill: string;
  sort_order: number;
  is_active: boolean;
  is_physical: boolean;
  image_url: string | null;
}

interface ClaimRow {
  id: string;
  user_id: string;
  amount: number;
  status: string;
  description: string;
  created_at: string;
  payment_metadata?: unknown;
  memberName?: string;
  memberContact?: string;
}

interface Props { open: boolean; onOpenChange: (open: boolean) => void; }

const DEFAULT_FILL = "#2563eb";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const toHex = (color: string): string => {
  if (!color) return DEFAULT_FILL;
  if (color.startsWith("#")) return color;
  const match = color.match(/hsl\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/i);
  if (!match) return DEFAULT_FILL;
  const h = parseFloat(match[1]) / 360;
  const s = parseFloat(match[2]) / 100;
  const l = parseFloat(match[3]) / 100;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r: number, g: number, b: number;
  if (s === 0) r = g = b = l;
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  const channel = (value: number) => Math.round(value * 255).toString(16).padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
};

const SpinSettingsDialog = ({ open, onOpenChange }: Props) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("rewards");
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [rewardsLoading, setRewardsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [claimsError, setClaimsError] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const fileInputs = useRef<Record<number, HTMLInputElement | null>>({});

  const load = async () => {
    setRewardsLoading(true);
    try {
      const { data, error } = await supabase.from("spin_rewards").select("*").order("sort_order").order("id");
      if (error) throw error;
      setRewards((data || []).map((reward) => ({
        ...reward,
        amount: Number(reward.amount),
        weight: Number(reward.weight),
        fill: toHex(reward.fill),
        is_physical: Boolean(reward.is_physical),
        image_url: reward.image_url ?? null,
      })));
    } catch {
      toast({ title: "Hadiah belum termuat", description: "Muat ulang panel lalu coba lagi.", variant: "destructive" });
    } finally {
      setRewardsLoading(false);
    }
  };

  const loadClaims = async () => {
    setClaimsLoading(true);
    setClaimsError(false);
    try {
      const rows = await collectAllPages<ClaimRow>(async (from, to) => {
        const { data, error } = await supabase
          .from("transactions")
          .select("id,user_id,amount,status,description,created_at,payment_metadata")
          .eq("type", "spin_reward")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(from, to);
        if (error) throw error;
        return (data || []) as ClaimRow[];
      });
      const physicalClaims = rows.filter((row) => getSpinRewardDetails(row).isPhysical);
      const userIds = Array.from(new Set(physicalClaims.map((row) => row.user_id)));
      const memberRows = (await Promise.all(Array.from({ length: Math.ceil(userIds.length / 200) }, async (_, index) => {
        const { data, error } = await supabase
          .from("profiles")
          .select("user_id,name,email,phone")
          .in("user_id", userIds.slice(index * 200, index * 200 + 200));
        if (error) throw error;
        return data || [];
      }))).flat();
      const members = new Map(memberRows.map((member) => [member.user_id, member]));
      setClaims(physicalClaims.map((row) => ({
        ...row,
        memberName: members.get(row.user_id)?.name || "Member BWOO",
        memberContact: members.get(row.user_id)?.phone || members.get(row.user_id)?.email || "Kontak tidak tersedia",
      })));
    } catch {
      setClaimsError(true);
    } finally {
      setClaimsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setActiveTab("rewards");
      void load();
      void loadClaims();
    }
  }, [open]);

  const totalPct = rewards.reduce((sum, reward) => sum + (Number(reward.weight) || 0), 0);
  const isValidTotal = Math.abs(totalPct - 100) < 0.01;
  const pendingClaims = claims.filter((claim) => getSpinRewardDetails(claim).claimState === "pending").length;
  const updateRow = (index: number, patch: Partial<Reward>) => {
    setRewards((previous) => previous.map((reward, i) => i === index ? { ...reward, ...patch } : reward));
  };

  const addRow = (isPhysical: boolean) => {
    setRewards((previous) => [{
      clientKey: crypto.randomUUID(),
      label: "",
      amount: isPhysical ? 0 : 1000,
      weight: 0,
      fill: DEFAULT_FILL,
      sort_order: 1,
      is_active: true,
      is_physical: isPhysical,
      image_url: null,
    }, ...previous]);
  };

  const removeRow = async (index: number) => {
    const row = rewards[index];
    if (row.id) {
      const { error } = await supabase.from("spin_rewards").delete().eq("id", row.id);
      if (error) {
        toast({ title: "Hadiah gagal dihapus", description: "Coba lagi setelah memuat ulang panel.", variant: "destructive" });
        return;
      }
    }
    setRewards((previous) => previous.filter((_, i) => i !== index));
  };

  const uploadImage = async (index: number, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Format foto tidak didukung", description: "Pilih file JPG, PNG, atau WebP.", variant: "destructive" });
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast({ title: "Foto terlalu besar", description: "Ukuran foto hadiah maksimal 5MB.", variant: "destructive" });
      return;
    }

    setUploadingIndex(index);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
      const path = `rewards/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      updateRow(index, { image_url: data.publicUrl, is_physical: true, amount: 0 });
      toast({ title: "Foto hadiah terunggah", description: "Simpan pengaturan agar perubahan hadiah diterapkan." });
    } catch (error) {
      const friendly = userFriendlyError(error, "Upload Foto");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setUploadingIndex(null);
    }
  };

  const save = async () => {
    if (!isValidTotal) {
      toast({ title: "Total peluang belum 100%", description: `Total sekarang ${totalPct.toFixed(1)}%. Atur seluruh hadiah hingga tepat 100%.`, variant: "destructive" });
      return;
    }
    if (rewards.some((reward) => !reward.label.trim())) {
      toast({ title: "Nama hadiah belum lengkap", description: "Setiap hadiah wajib memiliki nama.", variant: "destructive" });
      return;
    }
    if (rewards.some((reward) => reward.weight < 0 || reward.weight > 100)) {
      toast({ title: "Peluang hadiah tidak valid", description: "Peluang tidak boleh negatif atau lebih dari 100%.", variant: "destructive" });
      return;
    }
    if (rewards.some((reward) => !isValidSpinRewardAmount(reward.is_physical, reward.amount))) {
      toast({ title: "Nominal saldo belum valid", description: "Hadiah saldo harus lebih dari Rp0. Hadiah fisik tidak memerlukan nominal.", variant: "destructive" });
      return;
    }
    if (rewards.some((reward) => reward.is_physical && !reward.image_url)) {
      toast({ title: "Foto hadiah fisik belum ada", description: "Unggah foto untuk setiap hadiah fisik sebelum menyimpan.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      for (let index = 0; index < rewards.length; index++) {
        const reward = rewards[index];
        const payload = {
          label: reward.label.trim(),
          amount: normalizeSpinRewardAmount(reward.is_physical, reward.amount),
          weight: reward.weight,
          fill: reward.fill || DEFAULT_FILL,
          sort_order: index + 1,
          is_active: reward.is_active,
          is_physical: reward.is_physical,
          image_url: reward.is_physical ? reward.image_url : null,
        };
        const result = reward.id
          ? await supabase.from("spin_rewards").update(payload).eq("id", reward.id)
          : await supabase.from("spin_rewards").insert(payload);
        if (result.error) throw result.error;
      }
      toast({ title: "Hadiah berhasil disimpan", description: "Hadiah saldo dan fisik sudah diterapkan ke papan undian." });
      await load();
    } catch (error) {
      const friendly = userFriendlyError(error, "Simpan Hadiah");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const markClaimed = async (transactionId: string) => {
    setClaimingId(transactionId);
    try {
      const { data, error } = await supabase.rpc("admin_claim_physical_prize", { _transaction_id: transactionId });
      if (error) throw error;
      const result = data as { already_claimed?: boolean } | null;
      toast({
        title: result?.already_claimed ? "Hadiah sudah diklaim" : "Klaim diselesaikan",
        description: result?.already_claimed ? "Riwayat ini sudah diselesaikan sebelumnya." : "Status hadiah fisik kini sudah diklaim.",
      });
      await loadClaims();
    } catch (error) {
      const friendly = userFriendlyError(error, "Klaim Hadiah Fisik");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="modal-shell flex max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="modal-heading shrink-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em]">Studio hadiah</p>
          <DialogTitle>Atur papan keberuntungan.</DialogTitle>
          <DialogDescription>Pilih jenis hadiah sebelum mengisi. Saldo masuk otomatis; hadiah fisik diproses melalui riwayat klaim.</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 flex-1 flex-col">
          <TabsList className="grid shrink-0 grid-cols-2">
            <TabsTrigger value="rewards"><Gift className="mr-2 h-4 w-4" />Hadiah</TabsTrigger>
            <TabsTrigger value="claims"><History className="mr-2 h-4 w-4" />Klaim Fisik{pendingClaims > 0 && <Badge className="ml-2 bg-primary text-primary-foreground">{pendingClaims}</Badge>}</TabsTrigger>
          </TabsList>

          <TabsContent value="rewards" className="mt-0 flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5" data-testid="reward-settings-scroll">
              <section className="rounded-2xl border border-primary/20 bg-secondary/60 p-4" aria-labelledby="reward-type-title">
                <p id="reward-type-title" className="text-xs font-bold text-foreground">1. Pilih jenis hadiah</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Formulir baru muncul setelah kamu memilih salah satu jenis.</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button type="button" aria-label="Tambah hadiah saldo" disabled={rewardsLoading} onClick={() => addRow(false)} className="rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-secondary">
                    <Wallet className="h-6 w-6 text-primary" />
                    <span className="mt-2 block text-xs font-bold">Hadiah saldo</span>
                    <span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground">Langsung masuk ke saldo pemenang.</span>
                  </button>
                  <button type="button" aria-label="Tambah hadiah fisik" disabled={rewardsLoading} onClick={() => addRow(true)} className="rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-secondary">
                    <Package className="h-6 w-6 text-primary" />
                    <span className="mt-2 block text-xs font-bold">Hadiah fisik</span>
                    <span className="mt-1 block text-[10px] leading-relaxed text-muted-foreground">Foto barang dan riwayat klaim.</span>
                  </button>
                </div>
              </section>

              {rewards.length === 0 && <p className="py-10 text-center text-xs text-muted-foreground">Belum ada hadiah. Pilih Saldo atau Fisik di atas.</p>}
              {rewards.map((reward, index) => (
                <section key={reward.id || reward.clientKey || index} className="rounded-2xl border border-border bg-card p-4 shadow-card" aria-label={`Hadiah ${index + 1}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-secondary text-primary">
                      {reward.image_url ? <img src={reward.image_url} alt={`Foto ${reward.label}`} className="h-full w-full object-cover" /> : reward.is_physical ? <ImageIcon className="h-7 w-7" /> : <Wallet className="h-7 w-7" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Badge className="mb-2 bg-secondary text-secondary-foreground">{reward.is_physical ? "Fisik · klaim admin" : "Saldo · masuk otomatis"}</Badge>
                      <Label htmlFor={`reward-label-${index}`}>Nama hadiah</Label>
                      <Input id={`reward-label-${index}`} value={reward.label} onChange={(event) => updateRow(index, { label: event.target.value })} placeholder={reward.is_physical ? "Contoh: Headset BWOO" : "Contoh: Bonus saldo"} className="mt-1" maxLength={100} />
                    </div>
                    <Button variant="ghost" size="icon" className="shrink-0 text-destructive" onClick={() => void removeRow(index)} aria-label={`Hapus hadiah ${index + 1}`}><Trash2 /></Button>
                  </div>

                  <div className={`mt-4 grid gap-3 ${reward.is_physical ? "grid-cols-1" : "grid-cols-2"}`}>
                    {!reward.is_physical && (
                      <div>
                        <Label htmlFor={`reward-amount-${index}`}>Saldo yang langsung masuk (Rp)</Label>
                        <Input id={`reward-amount-${index}`} type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={formatRupiahInput(reward.amount)} onChange={(event) => updateRow(index, { amount: parseRupiahInput(event.target.value) })} className="mt-1" />
                      </div>
                    )}
                    <div>
                      <Label htmlFor={`reward-weight-${index}`}>Peluang (%)</Label>
                      <Input id={`reward-weight-${index}`} type="number" min="0" max="100" step="0.1" value={reward.weight} onChange={(event) => updateRow(index, { weight: Math.max(0, Math.min(100, Number(event.target.value) || 0)) })} className="mt-1" />
                    </div>
                  </div>

                  {reward.is_physical && <p className="mt-3 rounded-xl bg-secondary/70 p-3 text-[11px] text-secondary-foreground">Tanpa nominal saldo. Pemenang akan melihat riwayat menunggu klaim.</p>}

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                      <input type="checkbox" checked={reward.is_active} onChange={(event) => updateRow(index, { is_active: event.target.checked })} className="h-4 w-4 accent-primary" />
                      Tampilkan
                    </label>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">Warna <input type="color" aria-label={`Warna hadiah ${index + 1}`} value={reward.fill} onChange={(event) => updateRow(index, { fill: event.target.value })} className="h-8 w-10 cursor-pointer rounded-lg border border-border bg-card" /></label>
                  </div>

                  {reward.is_physical && (
                    <div className="mt-4 rounded-xl bg-secondary/70 p-3">
                      <input ref={(element) => { fileInputs.current[index] = element; }} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { void uploadImage(index, event.target.files?.[0]); event.target.value = ""; }} />
                      <Button type="button" variant="outline" className="w-full" disabled={uploadingIndex !== null} onClick={() => fileInputs.current[index]?.click()}>
                        {uploadingIndex === index ? <Loader2 className="animate-spin" /> : <Upload />}
                        {uploadingIndex === index ? "Mengunggah foto…" : reward.image_url ? "Ganti foto hadiah" : "Unggah foto hadiah"}
                      </Button>
                      <p className="mt-2 text-center text-[10px] text-muted-foreground">JPG, PNG, atau WebP · maksimal 5MB · tidak menambah saldo.</p>
                    </div>
                  )}
                </section>
              ))}

              <div className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><Plus className="h-4 w-4" />Tambah hadiah lain melalui dua pilihan di atas.</div>
              <p role="status" className={`text-center text-xs font-semibold ${isValidTotal ? "text-success" : "text-destructive"}`}>Total peluang: {totalPct.toFixed(1)}% {isValidTotal ? "· siap disimpan" : "· harus 100%"}</p>
            </div>

            <DialogFooter className="modal-footer flex-row gap-2">
              <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Batal</Button>
              <Button className="flex-1" onClick={() => void save()} disabled={saving || rewardsLoading || uploadingIndex !== null}>{saving ? "Menyimpan…" : "Simpan hadiah"}</Button>
            </DialogFooter>
          </TabsContent>

          <TabsContent value="claims" className="mt-0 min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div><h3 className="text-sm">Riwayat klaim fisik</h3><p className="mt-1 text-[11px] text-muted-foreground">Cek pemenang, lalu tandai setelah barang diberikan.</p></div>
              <Button variant="outline" size="icon" aria-label="Muat ulang klaim fisik" onClick={() => void loadClaims()} disabled={claimsLoading}><History className={claimsLoading ? "animate-spin" : ""} /></Button>
            </div>
            {claimsLoading ? (
              <div className="flex min-h-56 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : claimsError ? (
              <div className="py-16 text-center"><p className="text-sm">Riwayat klaim belum bisa dimuat.</p><Button variant="outline" className="mt-3" onClick={() => void loadClaims()}>Coba lagi</Button></div>
            ) : claims.length === 0 ? (
              <div className="py-16 text-center"><Package className="mx-auto h-9 w-9 text-primary" /><p className="mt-3 text-sm font-semibold">Belum ada pemenang hadiah fisik</p><p className="mt-1 text-xs text-muted-foreground">Riwayat akan muncul setelah member memutar papan.</p></div>
            ) : (
              <div className="space-y-3">
                {claims.map((claim) => {
                  const details = getSpinRewardDetails(claim);
                  return (
                    <article key={claim.id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-primary">
                          {details.imageUrl ? <img src={details.imageUrl} alt={details.label} className="h-full w-full object-cover" /> : <Package className="h-6 w-6" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div><h4 className="break-words text-sm">{details.label}</h4><p className="mt-1 text-xs font-semibold text-primary">{claim.memberName}</p></div>
                            <Badge className={details.claimState === "pending" ? "bg-warning/10 text-warning" : "bg-success-light text-success"}>{details.claimState === "pending" ? "Menunggu klaim" : details.claimState === "claimed" ? "Sudah diklaim" : "Tercatat"}</Badge>
                          </div>
                          <p className="mt-1 break-words text-[10px] text-muted-foreground">{claim.memberContact}</p>
                          <p className="mt-2 text-[10px] text-muted-foreground">{new Date(claim.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                        </div>
                      </div>
                      {details.claimState === "pending" && <Button className="mt-3 w-full" disabled={claimingId !== null} onClick={() => void markClaimed(claim.id)}>{claimingId === claim.id ? <Loader2 className="mr-2 animate-spin" /> : <CheckCircle className="mr-2" />}Tandai sudah diklaim</Button>}
                    </article>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default SpinSettingsDialog;
