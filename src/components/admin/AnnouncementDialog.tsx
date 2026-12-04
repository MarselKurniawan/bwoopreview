import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Trash2, Loader2, Megaphone, Save, Bold, Italic, Underline, List, ListOrdered } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Announcement {
  id: string;
  image_url: string;
  is_active: boolean;
  poster_text: string;
  link_label: string;
  link_url: string;
}

const AnnouncementDialog = ({ open, onOpenChange }: Props) => {
  const { toast } = useToast();
  const [item, setItem] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingText, setSavingText] = useState(false);
  const [posterText, setPosterText] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const applyToTextarea = (next: string, start: number, end: number) => {
    setPosterText(next);
    requestAnimationFrame(() => {
      const el = textRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  };

  const wrapSelection = (marker: string) => {
    const el = textRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = posterText.slice(start, end) || "teks";
    const next = posterText.slice(0, start) + marker + selected + marker + posterText.slice(end);
    applyToTextarea(next, start + marker.length, start + marker.length + selected.length);
  };

  const prefixLines = (kind: "ol" | "ul") => {
    const el = textRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const lineStart = posterText.lastIndexOf("\n", start - 1) + 1;
    const lineEndIdx = posterText.indexOf("\n", end);
    const lineEnd = lineEndIdx === -1 ? posterText.length : lineEndIdx;
    const block = posterText.slice(lineStart, lineEnd) || "";
    const lines = block.split("\n");
    const formatted = lines
      .map((line, i) => {
        const clean = line.replace(/^\s*(\d+[.)]|[-*•])\s*/, "");
        const body = clean || "Tulis di sini";
        return kind === "ol" ? `${i + 1}. ${body}` : `- ${body}`;
      })
      .join("\n");
    const next = posterText.slice(0, lineStart) + formatted + posterText.slice(lineEnd);
    applyToTextarea(next, lineStart, lineStart + formatted.length);
  };

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("announcements")
      .select("id, image_url, is_active, poster_text, link_label, link_url")
      .order("updated_at", { ascending: false })
      .limit(1);
    const row = (data?.[0] as unknown as Announcement) ?? null;
    setItem(row);
    setPosterText(row?.poster_text ?? "");
    setLinkLabel(row?.link_label ?? "");
    setLinkUrl(row?.link_url ?? "");
    setLoading(false);
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const saveImage = async (url: string) => {
    if (item) {
      const { error } = await supabase
        .from("announcements")
        .update({ image_url: url, updated_at: new Date().toISOString() })
        .eq("id", item.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("announcements").insert({ image_url: url, is_active: true });
      if (error) throw error;
    }
    await load();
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
      const path = `announcements/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from("product-images").upload(path, file);
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      await saveImage(data.publicUrl);
      toast({ title: "Poster tersimpan" });
    } catch (err) {
      console.error(err);
      toast({ title: "Gagal upload poster", variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const toggleActive = async (value: boolean) => {
    if (!item) return;
    setItem({ ...item, is_active: value });
    const { error } = await supabase
      .from("announcements")
      .update({ is_active: value, updated_at: new Date().toISOString() })
      .eq("id", item.id);
    if (error) {
      toast({ title: "Gagal ubah status", variant: "destructive" });
      load();
      return;
    }
    toast({ title: value ? "Poster diaktifkan" : "Poster dinonaktifkan" });
  };

  const handleSaveText = async () => {
    if (!item) return;
    setSavingText(true);
    const { error } = await supabase
      .from("announcements")
      .update({
        poster_text: posterText.trim(),
        link_label: linkLabel.trim(),
        link_url: linkUrl.trim(),
        updated_at: new Date().toISOString(),
      } as never)
      .eq("id", item.id);
    setSavingText(false);
    if (error) {
      toast({ title: "Gagal simpan teks & link", variant: "destructive" });
      return;
    }
    setItem({ ...item, poster_text: posterText.trim(), link_label: linkLabel.trim(), link_url: linkUrl.trim() });
    toast({ title: "Teks & link tersimpan" });
  };

  const handleDelete = async () => {
    if (!item) return;
    const { error } = await supabase.from("announcements").delete().eq("id", item.id);
    if (error) {
      toast({ title: "Gagal hapus poster", variant: "destructive" });
      return;
    }
    setItem(null);
    setPosterText("");
    setLinkLabel("");
    setLinkUrl("");
    toast({ title: "Poster dihapus" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" /> Poster Pengumuman
          </DialogTitle>
          <DialogDescription>Kelola poster yang muncul saat member membuka halaman login.</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {item?.image_url ? (
              <>
                <div className="rounded-xl overflow-hidden border border-border bg-muted/30">
                  <img src={item.image_url} alt="Poster pengumuman" className="w-full object-contain" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <Label htmlFor="ann-active" className="text-sm">
                    {item.is_active ? "Aktif" : "Nonaktif"}
                  </Label>
                  <Switch id="ann-active" checked={item.is_active} onCheckedChange={toggleActive} />
                </div>

                {/* Teks & link */}
                <div className="space-y-3 rounded-lg border border-border p-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ann-text" className="text-xs font-semibold">
                      Teks di bawah poster
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => wrapSelection("**")}>
                        <Bold className="w-3.5 h-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => wrapSelection("*")}>
                        <Italic className="w-3.5 h-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => wrapSelection("__")}>
                        <Underline className="w-3.5 h-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => prefixLines("ol")}>
                        <ListOrdered className="w-3.5 h-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => prefixLines("ul")}>
                        <List className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <Textarea
                      id="ann-text"
                      ref={textRef}
                      value={posterText}
                      onChange={(e) => setPosterText(e.target.value)}
                      placeholder={"1. Langkah pertama\n2. Langkah kedua\n\n**Teks tebal** bisa dipakai"}
                      rows={8}
                      className="text-sm"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Enter untuk baris baru. **tebal**, *miring*, __garis bawah__, "1." untuk urutan, "-" untuk poin.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ann-link-label" className="text-xs font-semibold">
                      Tulisan link
                    </Label>
                    <Input
                      id="ann-link-label"
                      value={linkLabel}
                      onChange={(e) => setLinkLabel(e.target.value)}
                      placeholder="Contoh: Gabung Grup Whatsapp Resmi"
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ann-link-url" className="text-xs font-semibold">
                      Link grup (URL)
                    </Label>
                    <Input
                      id="ann-link-url"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://chat.whatsapp.com/..."
                      className="text-sm"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={handleSaveText}
                    disabled={savingText}
                  >
                    {savingText ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Simpan Teks & Link
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-6">Belum ada poster.</p>
            )}

            <input type="file" accept="image/*" ref={fileRef} onChange={handleUpload} className="hidden" />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                {item?.image_url ? "Ganti Poster" : "Tambah Poster"}
              </Button>
              {item && (
                <Button variant="destructive" onClick={handleDelete}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AnnouncementDialog;
