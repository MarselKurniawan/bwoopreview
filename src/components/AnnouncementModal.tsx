import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { renderRichText } from "@/lib/richText";

interface AnnouncementModalProps {
  open: boolean;
  onClose: () => void;
}

interface AnnouncementData {
  image_url: string;
  poster_text: string;
  link_label: string;
  link_url: string;
}

const AnnouncementModal = ({ open, onClose }: AnnouncementModalProps) => {
  const [announcement, setAnnouncement] = useState<AnnouncementData | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("announcements")
        .select("image_url, is_active, poster_text, link_label, link_url")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(1);
      const row = data?.[0] as unknown as AnnouncementData | undefined;
      if (!cancelled && row?.image_url) setAnnouncement(row);
    })();
    return () => { cancelled = true; };
  }, [open]);

  if (!open || !announcement) return null;
  const { image_url, poster_text, link_label, link_url } = announcement;
  const poster = <img src={image_url} alt="Poster pengumuman" className="block max-h-[38dvh] w-auto max-w-full rounded-lg object-contain" />;

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) onClose(); }}>
      <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden">
        <header className="modal-heading">
          <p className="text-xs text-primary">TERRACYCLE</p>
          <DialogTitle className="mt-2">Pengumuman resmi</DialogTitle>
        </header>
        <div className="modal-section space-y-4 overflow-y-auto">
          <div className="flex justify-center">
            {link_url ? <a href={link_url} target="_blank" rel="noopener noreferrer" aria-label="Buka tautan pengumuman">{poster}</a> : poster}
          </div>
          {poster_text && <div className="text-sm leading-relaxed text-foreground">{renderRichText(poster_text)}</div>}
          {link_url && link_label && <a href={link_url} target="_blank" rel="noopener noreferrer" className="block text-sm text-primary underline underline-offset-4">{link_label}</a>}
        </div>
        <div className="modal-footer"><Button className="w-full h-11" onClick={onClose}>Oke, mengerti</Button></div>
      </DialogContent>
    </Dialog>
  );
};

export default AnnouncementModal;
