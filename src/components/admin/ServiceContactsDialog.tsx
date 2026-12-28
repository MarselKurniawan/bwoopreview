import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Headphones, Plus, Pencil, Trash2 } from "@/lib/icons";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useServiceContacts, SERVICE_CONTACTS_KEY } from "@/hooks/useServiceContacts";
import { useDialogViewport } from "@/hooks/useDialogViewport";
import { serviceContactSchema, type ServiceContact } from "@/lib/serviceContacts";

type Draft = { id?: string; label: string; phone: string };
export default function ServiceContactsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: contacts = [], isPending, isError, refetch } = useServiceContacts(open);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const viewportStyle = useDialogViewport(open);
  const save = useMutation({
    mutationFn: async (value: Draft) => {
      const parsed = serviceContactSchema.parse(value);
      const payload = { label: parsed.label!, phone: parsed.phone! };
      const query = value.id
        ? supabase.from("service_contacts").update(payload).eq("id", value.id)
        : supabase.from("service_contacts").insert(payload);
      const { error } = await query.select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SERVICE_CONTACTS_KEY });
      setDraft(null);
      toast({ title: "Nomor layanan tersimpan", description: "Nomor ini sekarang tampil di Layanan dan Hubungi Kami." });
    },
    onError: (error) => toast({ title: "Nomor belum tersimpan", description: error.message, variant: "destructive" }),
  });
  const remove = useMutation({
    mutationFn: async (contact: ServiceContact) => {
      const { error } = await supabase.from("service_contacts").delete().eq("id", contact.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SERVICE_CONTACTS_KEY });
      setDeleting(null);
      toast({ title: "Nomor layanan dihapus" });
    },
    onError: (error) => toast({ title: "Nomor belum dihapus", description: error.message, variant: "destructive" }),
  });
  const busy = save.isPending || remove.isPending;
  return <Dialog open={open} onOpenChange={(value) => { if (!busy) { setDraft(null); setDeleting(null); onOpenChange(value); } }}>
    <DialogContent style={viewportStyle} className="flex max-w-md flex-col gap-0 overflow-y-auto overscroll-contain p-0">
      <header className="modal-heading"><Headphones className="mb-3 h-7 w-7 text-primary" /><DialogTitle>Nomor layanan</DialogTitle><DialogDescription className="mt-2">Tambah beberapa nomor WhatsApp, ganti nomor lama, atau hapus yang tidak digunakan.</DialogDescription></header>
      <div className="shrink-0 space-y-3 p-5">
        {isPending ? <p className="text-sm text-muted-foreground">Memuat nomor layanan...</p> : isError ? <p className="text-sm">Nomor belum dapat dimuat. <button onClick={() => void refetch()} className="text-primary">Coba lagi</button></p> : contacts.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada nomor layanan. Tambahkan nomor pertama.</p> : contacts.map(contact => <section key={contact.id} aria-label={contact.label} className="rounded-2xl border border-border bg-secondary/40 p-4">
          <p className="font-semibold text-foreground">{contact.label}</p><p className="mt-1 break-all text-sm text-primary">+{contact.phone}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => { setDraft(contact); setDeleting(null); }}><Pencil className="mr-1 h-4 w-4" />Ganti nomor</Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => setDeleting(contact.id)}><Trash2 className="mr-1 h-4 w-4" />Hapus</Button>
          </div>
          {deleting === contact.id && <div className="mt-3 border-t border-border pt-3"><p className="mb-2 text-xs">Hapus nomor ini dari semua tampilan layanan?</p><div className="flex gap-2"><Button size="sm" disabled={busy} onClick={() => remove.mutate(contact)}>Ya, hapus nomor</Button><Button variant="outline" size="sm" disabled={busy} onClick={() => setDeleting(null)}>Batal hapus</Button></div></div>}
        </section>)}
        {!isError && !isPending && <Button variant="outline" className="w-full" disabled={busy} onClick={() => { setDraft({ label: "", phone: "" }); setDeleting(null); }}><Plus className="mr-2 h-4 w-4" />Tambah nomor</Button>}
        {draft && <form id="service-contact-form" onSubmit={(event) => {
          event.preventDefault();
          const result = serviceContactSchema.safeParse(draft);
          if (!result.success) { toast({ title: "Periksa nomor layanan", description: result.error.issues[0].message, variant: "destructive" }); return; }
          save.mutate(draft);
        }} className="space-y-3 rounded-2xl border border-primary/30 p-4">
          <h3 className="font-semibold">{draft.id ? "Ganti nomor layanan" : "Tambah nomor layanan"}</h3>
          <div><Label htmlFor="service-label">Nama layanan</Label><Input id="service-label" autoFocus maxLength={60} value={draft.label} disabled={busy} onChange={e => setDraft({ ...draft, label: e.target.value })} className="mt-2" /></div>
          <div><Label htmlFor="service-phone">Nomor WhatsApp</Label><Input id="service-phone" type="tel" value={draft.phone} disabled={busy} onChange={e => setDraft({ ...draft, phone: e.target.value })} className="mt-2" /><p className="mt-2 text-xs text-muted-foreground">Awalan 08 otomatis diubah menjadi 62. Nomor internasional juga bisa.</p></div>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => setDraft(null)}>Batal mengisi</Button>
        </form>}
      </div>
      <footer className="modal-footer sticky bottom-0 z-10"><Button className="h-12 w-full" type={draft ? "submit" : "button"} form={draft ? "service-contact-form" : undefined} disabled={busy || isPending || isError} onClick={() => { if (!draft) onOpenChange(false); }}>{save.isPending ? "Menyimpan nomor..." : draft ? "Simpan nomor layanan" : "Selesai"}</Button></footer>
    </DialogContent>
  </Dialog>;
}