import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Loader2, Save, Copy, QrCode, RefreshCw } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FUNCTIONS_BASE = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.functions.supabase.co`;

const QrisSettingsDialog = ({ open, onOpenChange }: Props) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [note, setNote] = useState("");
  const [uniqueCode, setUniqueCode] = useState(true);
  const [active, setActive] = useState(false);
  const [token, setToken] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const [{ data: settings }, { data: hook }] = await Promise.all([
      supabase.from("qris_settings").select("*").eq("id", true).maybeSingle(),
      supabase.from("qris_webhook").select("token").eq("id", true).maybeSingle(),
    ]);
    setImageUrl((settings as any)?.image_url ?? "");
    setMerchantName((settings as any)?.merchant_name ?? "GoPay Merchant");
    setNote((settings as any)?.note ?? "");
    setUniqueCode((settings as any)?.unique_code ?? true);
    setActive((settings as any)?.active ?? false);
    setToken((hook as any)?.token ?? "");
    setLoading(false);
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const persist = async (patch: Record<string, unknown>) => {
    const { error } = await supabase
      .from("qris_settings")
      .update({ ...patch, updated_at: new Date().toISOString() } as any)
      .eq("id", true);
    if (error) throw error;
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Format tidak didukung", description: "Hanya file gambar", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Ukuran terlalu besar", description: "Maksimal 5MB", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `qris/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("product-images").upload(path, file);
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      await persist({ image_url: data.publicUrl });
      setImageUrl(data.publicUrl);
      toast({ title: "QRIS tersimpan" });
    } catch (err) {
      console.error(err);
      toast({ title: "Gagal upload QRIS", variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await persist({ merchant_name: merchantName.trim(), note: note.trim(), unique_code: uniqueCode });
      toast({ title: "Pengaturan disimpan" });
    } catch (err) {
      console.error(err);
      toast({ title: "Gagal menyimpan", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (value: boolean) => {
    if (value && !imageUrl) {
      toast({ title: "Upload QRIS dulu", variant: "destructive" });
      return;
    }
    setActive(value);
    try {
      await persist({ active: value });
      toast({ title: value ? "Pembayaran QRIS aktif" : "Pembayaran QRIS dinonaktifkan" });
    } catch {
      setActive(!value);
      toast({ title: "Gagal ubah status", variant: "destructive" });
    }
  };

  const regenerateToken = async () => {
    const fresh = crypto.randomUUID().replace(/-/g, "");
    const { error } = await supabase
      .from("qris_webhook")
      .update({ token: fresh, updated_at: new Date().toISOString() } as any)
      .eq("id", true);
    if (error) {
      toast({ title: "Gagal reset token", variant: "destructive" });
      return;
    }
    setToken(fresh);
    toast({ title: "Token baru dibuat", description: "Perbarui juga di aplikasi pengirim notifikasi." });
  };

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: `${label} disalin` });
  };

  const webhookUrl = `${FUNCTIONS_BASE}/gopay-qris-webhook`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <QrCode className="w-4 h-4" /> Pembayaran QRIS
          </DialogTitle>
          <DialogDescription className="text-xs">
            Upload QRIS statis GoPay Merchant, atur teks instruksi, dan kelola webhook konfirmasi otomatis.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-xs text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Memuat...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-xs font-semibold">Status</p>
                <p className="text-[11px] text-muted-foreground">Tampilkan QRIS di menu deposit member</p>
              </div>
              <Switch checked={active} onCheckedChange={toggleActive} />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Gambar QRIS</Label>
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt="QRIS GoPay Merchant"
                  className="w-40 h-40 object-contain rounded-lg border bg-white p-2 mx-auto"
                />
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              <Button
                variant="outline"
                className="w-full h-9 text-xs"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1.5" />}
                {imageUrl ? "Ganti QRIS" : "Upload QRIS"}
              </Button>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Nama Merchant</Label>
              <Input value={merchantName} onChange={(e) => setMerchantName(e.target.value)} className="h-9 text-xs" />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Instruksi Pembayaran</Label>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="text-xs" />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-xs font-semibold">Kode unik nominal</p>
                <p className="text-[11px] text-muted-foreground">Tambah 3 digit acak agar pencocokan otomatis akurat</p>
              </div>
              <Switch checked={uniqueCode} onCheckedChange={setUniqueCode} />
            </div>

            <Button onClick={handleSave} disabled={saving} className="w-full h-9 text-xs">
              {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              Simpan Pengaturan
            </Button>

            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-xs font-semibold">Webhook Konfirmasi Otomatis</p>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Kirim POST ke URL ini setiap ada dana masuk di GoPay Merchant. Sertakan header
                <code className="mx-1 px-1 rounded bg-muted">x-webhook-token</code> dan body
                <code className="mx-1 px-1 rounded bg-muted">{`{"amount":50123}`}</code>. Nominal harus persis sama dengan tagihan member.
              </p>
              <div className="flex items-center gap-2">
                <Input readOnly value={webhookUrl} className="h-8 text-[11px]" />
                <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => copy(webhookUrl, "URL webhook")}>
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Input readOnly value={token} className="h-8 text-[11px] font-mono" />
                <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={() => copy(token, "Token")}>
                  <Copy className="w-3.5 h-3.5" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={regenerateToken} title="Buat token baru">
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default QrisSettingsDialog;
