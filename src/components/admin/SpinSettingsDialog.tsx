import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { userFriendlyError } from "@/lib/utils";
import { Gift, Image as ImageIcon, Loader2, Plus, Trash2, Upload } from "@/lib/icons";

interface Reward {
  id?: string;
  label: string;
  amount: number;
  weight: number;
  fill: string;
  sort_order: number;
  is_active: boolean;
  is_physical: boolean;
  image_url: string | null;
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
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const fileInputs = useRef<Record<number, HTMLInputElement | null>>({});

  const load = async () => {
    const { data, error } = await supabase.from("spin_rewards").select("*").order("sort_order").order("id");
    if (error) {
      toast({ title: "Hadiah belum termuat", description: "Muat ulang panel lalu coba lagi.", variant: "destructive" });
      return;
    }
    setRewards((data || []).map((reward) => ({
      ...reward,
      amount: Number(reward.amount),
      weight: Number(reward.weight),
      fill: toHex(reward.fill),
      is_physical: Boolean(reward.is_physical),
      image_url: reward.image_url ?? null,
    })));
  };

  useEffect(() => { if (open) void load(); }, [open]);

  const totalPct = rewards.reduce((sum, reward) => sum + (Number(reward.weight) || 0), 0);
  const isValidTotal = Math.abs(totalPct - 100) < 0.01;
  const updateRow = (index: number, patch: Partial<Reward>) => {
    setRewards((previous) => previous.map((reward, i) => i === index ? { ...reward, ...patch } : reward));
  };

  const addRow = () => {
    setRewards((previous) => [...previous, {
      label: "Hadiah baru",
      amount: 0,
      weight: 0,
      fill: DEFAULT_FILL,
      sort_order: previous.length + 1,
      is_active: true,
      is_physical: true,
      image_url: null,
    }]);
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
    if (rewards.some((reward) => reward.weight < 0 || reward.weight > 100 || reward.amount < 0)) {
      toast({ title: "Nilai hadiah tidak valid", description: "Nominal dan peluang tidak boleh negatif; peluang maksimal 100%.", variant: "destructive" });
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
          amount: reward.is_physical ? 0 : reward.amount,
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
      toast({ title: "Hadiah berhasil disimpan", description: "Foto dan pengaturan hadiah sudah diterapkan ke papan undian." });
      await load();
    } catch (error) {
      const friendly = userFriendlyError(error, "Simpan Hadiah");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="modal-shell max-w-2xl gap-0 overflow-hidden p-0">
        <DialogHeader className="modal-heading">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em]">Studio hadiah</p>
          <DialogTitle>Atur papan keberuntungan.</DialogTitle>
          <DialogDescription>Gabungkan saldo dan barang fisik seperti blender, headset, atau HP. Total peluang seluruh hadiah harus 100%.</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {rewards.map((reward, index) => (
            <section key={reward.id || index} className="rounded-2xl border border-border bg-card p-4 shadow-card" aria-label={`Hadiah ${index + 1}`}>
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-secondary text-primary">
                  {reward.image_url ? <img src={reward.image_url} alt={`Foto ${reward.label}`} className="h-full w-full object-cover" /> : reward.is_physical ? <ImageIcon className="h-7 w-7" /> : <Gift className="h-7 w-7" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Label htmlFor={`reward-label-${index}`}>Nama hadiah</Label>
                  <Input id={`reward-label-${index}`} value={reward.label} onChange={(event) => updateRow(index, { label: event.target.value })} placeholder="Contoh: Headset BWOO" className="mt-1" maxLength={100} />
                </div>
                <Button variant="ghost" size="icon" className="shrink-0 text-destructive" onClick={() => void removeRow(index)} aria-label={`Hapus hadiah ${index + 1}`}><Trash2 /></Button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor={`reward-amount-${index}`}>Saldo (Rp)</Label>
                  <Input id={`reward-amount-${index}`} type="number" min="0" value={reward.is_physical ? 0 : reward.amount} disabled={reward.is_physical} onChange={(event) => updateRow(index, { amount: Math.max(0, Number(event.target.value) || 0) })} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor={`reward-weight-${index}`}>Peluang (%)</Label>
                  <Input id={`reward-weight-${index}`} type="number" min="0" max="100" step="0.1" value={reward.weight} onChange={(event) => updateRow(index, { weight: Math.max(0, Math.min(100, Number(event.target.value) || 0)) })} className="mt-1" />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={reward.is_physical} onChange={(event) => updateRow(index, { is_physical: event.target.checked, amount: event.target.checked ? 0 : reward.amount, image_url: event.target.checked ? reward.image_url : null })} className="h-4 w-4 accent-primary" />
                  Hadiah fisik
                </label>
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
                  <p className="mt-2 text-center text-[10px] text-muted-foreground">JPG, PNG, atau WebP · maksimal 5MB · hadiah fisik tidak menambah saldo.</p>
                </div>
              )}
            </section>
          ))}

          <Button variant="outline" className="w-full border-dashed" onClick={addRow}><Plus /> Tambah hadiah fisik</Button>
          <p role="status" className={`text-center text-xs font-semibold ${isValidTotal ? "text-success" : "text-destructive"}`}>Total peluang: {totalPct.toFixed(1)}% {isValidTotal ? "· siap disimpan" : "· harus 100%"}</p>
        </div>

        <DialogFooter className="modal-footer flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button className="flex-1" onClick={() => void save()} disabled={saving || uploadingIndex !== null}>{saving ? "Menyimpan…" : "Simpan hadiah"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SpinSettingsDialog;
