import { useEffect, useState } from "react";
import { X } from "lucide-react";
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
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open || !announcement) return null;

  const { image_url, poster_text, link_label, link_url } = announcement;

  const poster = (
    <img
      src={image_url}
      alt="Poster pengumuman"
      className="block max-h-[38vh] w-auto max-w-full object-contain rounded"
    />
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop blur */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal card — dark neon green ala poster event, bisa di-scroll */}
      <div
        className="relative w-full max-w-[300px] max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-lime-400/25"
        style={{
          background:
            "linear-gradient(165deg, #031207 0%, #052e16 42%, #0a3d1f 68%, #031208 100%)",
        }}
      >
        <button
          onClick={onClose}
          className="absolute top-2.5 left-2.5 z-20 w-8 h-8 rounded-full bg-white/10 border border-lime-300/30 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative overflow-y-auto flex flex-col">
          {/* Dekorasi background: glow, pola dot, garis cahaya */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {/* Glow lime atas kanan */}
            <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-lime-400/25 blur-3xl" />
            {/* Glow hijau bawah kiri */}
            <div className="absolute -bottom-20 -left-16 w-64 h-64 rounded-full bg-emerald-500/25 blur-3xl" />
            {/* Cahaya tengah lembut */}
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full bg-lime-300/10 blur-3xl" />

            {/* Pola halftone dot kiri atas */}
            <div
              className="absolute top-0 left-0 w-40 h-40 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(163,230,53,0.55) 1.2px, transparent 1.2px)",
                backgroundSize: "11px 11px",
                maskImage:
                  "radial-gradient(circle at top left, black 30%, transparent 75%)",
                WebkitMaskImage:
                  "radial-gradient(circle at top left, black 30%, transparent 75%)",
              }}
            />
            {/* Pola halftone dot kanan bawah */}
            <div
              className="absolute bottom-0 right-0 w-44 h-44 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(163,230,53,0.5) 1.2px, transparent 1.2px)",
                backgroundSize: "11px 11px",
                maskImage:
                  "radial-gradient(circle at bottom right, black 30%, transparent 75%)",
                WebkitMaskImage:
                  "radial-gradient(circle at bottom right, black 30%, transparent 75%)",
              }}
            />

            {/* Ring lingkaran tipis */}
            <div className="absolute top-10 -right-14 w-40 h-40 rounded-full border border-lime-300/25" />
            <div className="absolute -bottom-12 -left-10 w-44 h-44 rounded-full border border-emerald-300/20" />

            {/* Streak cahaya diagonal */}
            <div
              className="absolute top-1/4 -left-10 w-[130%] h-10 opacity-25 blur-md"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(190,242,100,0.7), transparent)",
                transform: "rotate(-14deg)",
              }}
            />
            <div
              className="absolute bottom-1/4 -left-10 w-[130%] h-6 opacity-15 blur-md"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(52,211,153,0.8), transparent)",
                transform: "rotate(11deg)",
              }}
            />
          </div>

          {/* Header */}
          <div className="relative pt-6 px-4 text-center">
            <h2 className="text-white text-lg font-extrabold leading-tight tracking-wide drop-shadow-[0_2px_8px_rgba(163,230,53,0.35)]">
              Pengumuman Resmi
            </h2>
            <div className="mx-auto mt-1.5 h-[3px] w-14 rounded-full bg-gradient-to-r from-transparent via-lime-400 to-transparent" />
          </div>

          {/* Poster — bisa diklik ke link */}
          <div className="relative px-4 py-2.5 flex items-center justify-center">
            {link_url ? (
              <a
                href={link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg overflow-hidden bg-white/5 border border-lime-300/20 p-1 cursor-pointer active:scale-[0.98] transition-transform shadow-[0_0_24px_rgba(163,230,53,0.18)]"
                aria-label="Buka tautan pengumuman"
              >
                {poster}
              </a>
            ) : (
              <div className="rounded-lg overflow-hidden bg-white/5 border border-lime-300/20 p-1 shadow-[0_0_24px_rgba(163,230,53,0.18)]">
                {poster}
              </div>
            )}
          </div>

          {/* Teks di bawah poster */}
          {poster_text && (
            <div className="relative px-4 pb-2.5">
              <div className="text-lime-50/90 text-[12px] leading-relaxed text-left">
                {renderRichText(poster_text)}
              </div>
            </div>
          )}

          {/* Link grup WhatsApp — teks dengan underline */}
          {link_url && link_label && (
            <div className="relative px-4 pb-3 text-center">
              <a
                href={link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lime-300 text-xs font-bold underline underline-offset-4 decoration-2 hover:text-lime-200 transition-colors"
              >
                {link_label}
              </a>
            </div>
          )}

          {/* CTA penutup */}
          <div className="relative px-4 pb-4">
            <button
              onClick={onClose}
              className="w-full py-2 rounded-lg bg-gradient-to-r from-lime-300 to-lime-400 text-emerald-950 font-extrabold text-xs hover:brightness-105 active:scale-[0.98] transition-all shadow-[0_4px_16px_rgba(163,230,53,0.35)]"
            >
              Oke, Mengerti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementModal;
