import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, Plus, Pencil, Trash2, Upload, Newspaper, Loader2 } from "@/lib/icons";
import ArticlePhoto from "@/components/ArticlePhoto";
import { useToast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";
type News = Tables<"news_articles">;
const empty = { title: "", summary: "", body: "", image_url: "", is_active: true };
export default function AdminArticles() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const client = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState<News | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<News | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["articles", "admin", page], queryFn: async () => {
    const { data, error, count } = await supabase.from("news_articles").select("*", { count: "exact" }).order("published_at", { ascending: false }).order("id").range((page - 1) * 12, page * 12 - 1); if (error) throw error; return { rows: data, total: count || 0 };
  }});
  const resetPreview = () => { if (preview) URL.revokeObjectURL(preview); setPreview(null); setFile(null); };
  const begin = (article: News | null) => { resetPreview(); setEditing(article); setForm(article ? { title: article.title, summary: article.summary, body: article.body, image_url: article.image_url || "", is_active: article.is_active } : empty); setOpen(true); };
  const save = useMutation({ mutationFn: async () => {
    let image = form.image_url;
    let uploaded: string | null = null;
    if (file) {
      uploaded = `${crypto.randomUUID()}.${file.type.split("/")[1]}`;
      const { error } = await supabase.storage.from("article-images").upload(uploaded, file, { contentType: file.type }); if (error) throw new Error("Foto gagal diunggah. Coba lagi.");
      image = `article-images/${uploaded}`;
    }
    const payload = { ...form, title: form.title.trim(), summary: form.summary.trim(), body: form.body.trim(), image_url: image || null };
    const result = editing ? await supabase.from("news_articles").update(payload).eq("id", editing.id).select("id").single() : await supabase.from("news_articles").insert(payload).select("id").single();
    if (result.error) { if (uploaded) await supabase.storage.from("article-images").remove([uploaded]); throw new Error("Artikel gagal disimpan. Periksa akses admin dan coba lagi."); }
  }, onSuccess: () => { void client.invalidateQueries({ queryKey: ["articles"] }); setOpen(false); resetPreview(); toast({ title: editing ? "Artikel diperbarui" : "Artikel ditambahkan", description: form.is_active ? "Artikel tersedia di Beranda." : "Artikel disimpan sebagai draf." }); }, onError: (error: Error) => toast({ title: "Belum berhasil disimpan", description: error.message, variant: "destructive" }) });
  const remove = useMutation({ mutationFn: async () => { const { error } = await supabase.from("news_articles").delete().eq("id", deleting!.id).select("id").single(); if (error) throw error; }, onSuccess: () => { setDeleting(null); void client.invalidateQueries({ queryKey: ["articles"] }); if (data?.rows.length === 1 && page > 1) changePage(page - 1); toast({ title: "Artikel dihapus" }); }, onError: () => toast({ title: "Artikel belum terhapus", description: "Coba lagi dengan akun admin.", variant: "destructive" }) });
  const changePage = (next: number) => setParams(previous => { previous.set("page", String(next)); return previous; });
  return <div className="space-y-5 p-4 pb-24 sm:p-6">
    <Link to="/admin" className="inline-flex items-center gap-2 text-xs font-semibold text-primary"><ArrowLeft className="h-4 w-4" />Dashboard Admin</Link>
    <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground"><Newspaper className="absolute -right-3 -top-3 h-32 w-32 opacity-10" /><p className="text-[10px] font-bold tracking-widest opacity-75">BWOO · REDAKSI</p><h1 className="mt-2 text-2xl">Kelola artikel</h1><p className="mt-2 text-xs opacity-80">Tulis kabar terbaru, tambahkan foto, dan publikasikan untuk member.</p><Button className="mt-5 bg-card text-primary hover:bg-card/90" onClick={() => begin(null)}><Plus className="mr-2 h-4 w-4" />Tambah artikel</Button></section>
    <div className="flex items-center justify-between text-sm"><h2>Semua artikel</h2><span className="text-xs text-muted-foreground">{data?.total || 0} artikel</span></div>
    {isLoading ? <p className="py-10 text-center">Memuat artikel…</p> : isError ? <div><p>Artikel belum dapat dimuat.</p><Button onClick={() => void refetch()}>Coba lagi</Button></div> : !data?.rows.length ? <div className="rounded-3xl border border-dashed p-10 text-center text-muted-foreground">Belum ada artikel. Mulai dengan Tambah artikel.</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.rows.map(article => <article key={article.id} className="overflow-hidden rounded-3xl border border-border bg-card shadow-card"><ArticlePhoto source={article.image_url} alt={article.title} className="aspect-[16/9] w-full object-cover" /><div className="p-4"><span className="rounded-full bg-secondary px-2 py-1 text-[10px] font-bold text-primary">{article.is_active ? "Terbit" : "Draf"}</span><h3 className="mt-3 line-clamp-2 text-base">{article.title}</h3><p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{article.summary}</p><div className="mt-4 flex gap-2 border-t pt-3"><Button variant="outline" className="flex-1" aria-label={`Edit ${article.title}`} onClick={() => begin(article)}><Pencil className="mr-2 h-4 w-4" />Edit</Button><Button variant="outline" aria-label={`Hapus ${article.title}`} onClick={() => setDeleting(article)}><Trash2 className="h-4 w-4" /></Button></div></div></article>)}</div>}
    <div className="flex items-center justify-between"><Button variant="outline" disabled={page === 1} onClick={() => changePage(page - 1)}>Sebelumnya</Button><span className="text-xs">Halaman {page}</span><Button variant="outline" disabled={page * 12 >= (data?.total || 0)} onClick={() => changePage(page + 1)}>Berikutnya</Button></div>
    <Dialog open={open} onOpenChange={value => { if (!save.isPending) { setOpen(value); if (!value) resetPreview(); } }}><DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto p-0"><form onSubmit={event => { event.preventDefault(); save.mutate(); }}><header className="modal-heading"><p className="text-[10px] font-bold tracking-widest">BWOO · EDITOR</p><DialogTitle className="mt-2 text-xl">{editing ? "Edit artikel" : "Artikel baru"}</DialogTitle><DialogDescription className="mt-2 text-muted-foreground">Lengkapi tulisan dan foto untuk berita BWOO.</DialogDescription></header><fieldset disabled={save.isPending} className="space-y-5 p-5">
      <div><Label htmlFor="article-title">Judul artikel</Label><Input id="article-title" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-2" /></div>
      <div className="rounded-2xl border border-dashed border-primary/30 bg-secondary/40 p-4">{(preview || form.image_url) && <ArticlePhoto source={preview || form.image_url} alt="Pratinjau foto artikel" className="mb-3 max-h-56 w-full rounded-xl object-cover" />}<input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Foto artikel" className="sr-only" onChange={event => { const chosen = event.target.files?.[0]; if (!chosen) return; if (!["image/jpeg", "image/png", "image/webp"].includes(chosen.type) || chosen.size > 5 * 1024 * 1024) { toast({ title: "Foto tidak sesuai", description: "Gunakan JPG, PNG, atau WebP maksimal 5 MB.", variant: "destructive" }); return; } resetPreview(); setFile(chosen); setPreview(URL.createObjectURL(chosen)); event.target.value = ""; }} /><Button type="button" variant="outline" onClick={() => input.current?.click()}><Upload className="mr-2 h-4 w-4" />{preview || form.image_url ? "Ganti foto" : "Unggah foto"}</Button>{(preview || form.image_url) && <Button type="button" variant="ghost" onClick={() => { resetPreview(); setForm({ ...form, image_url: "" }); }}>Hapus foto</Button>}<p className="mt-2 text-[11px] text-muted-foreground">JPG, PNG, WebP · maksimal 5 MB. Foto tampil di dalam artikel.</p></div>
      <div><Label htmlFor="article-summary">Ringkasan</Label><Textarea id="article-summary" required rows={3} value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} className="mt-2" /></div>
      <div><Label htmlFor="article-body">Isi artikel</Label><Textarea id="article-body" required rows={9} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} className="mt-2" /><p className="mt-2 text-[11px] text-muted-foreground">Pisahkan paragraf dengan baris kosong.</p></div>
      <Label className="flex items-center gap-3 rounded-xl bg-secondary p-4"><input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />Tampilkan di Beranda</Label>
    </fieldset><footer className="sticky bottom-0 flex gap-3 border-t bg-card p-4"><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setOpen(false)}>Batal</Button><Button type="submit" className="flex-1" disabled={save.isPending}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{save.isPending ? "Menyimpan…" : "Simpan artikel"}</Button></footer></form></DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={value => { if (!value && !remove.isPending) setDeleting(null); }}><DialogContent><DialogTitle>Hapus artikel?</DialogTitle><DialogDescription>“{deleting?.title}” akan dihapus dari Beranda. Tindakan ini tidak dapat dibatalkan.</DialogDescription><div className="flex gap-3"><Button variant="outline" disabled={remove.isPending} onClick={() => setDeleting(null)}>Batal</Button><Button disabled={remove.isPending} onClick={() => remove.mutate()}>{remove.isPending ? "Menghapus…" : "Ya, hapus artikel"}</Button></div></DialogContent></Dialog>
  </div>;
}
