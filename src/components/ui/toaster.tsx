import { useToast } from "@/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast";
import type { ReactNode } from "react";
import { CheckCircle2, TriangleAlert, Info } from "@/lib/icons";

/** Fresh copy for legacy alert wording — no phrase reused as-is. */
// legacy copy map (unused)
const _COPY: Record<string, string> = {
  "error": "Ada yang meleset",
  "gagal": "Belum berhasil diproses",
  "gagal klaim": "Pendapatan belum bisa diambil",
  "berhasil": "Beres, sudah masuk",
  "sukses": "Beres, sudah masuk",
  "tersimpan": "Perubahan sudah tercatat",
  "tersalin": "Sudah ada di papan salin",
  "tersalin!": "Sudah ada di papan salin",
  "stok habis": "Kuota produk sudah penuh",
  "stok tidak cukup": "Sisa kuota kurang",
  "jumlah kurang": "Nominal belum memenuhi batas",
  "saldo tidak cukup": "Dana kamu belum mencukupi",
  "sudah diklaim": "Sudah kamu ambil sebelumnya",
  "segera hadir": "Fitur ini masih disiapkan",
  "tidak ada data": "Belum ada apa-apa di sini",
  "terverifikasi": "Identitas kamu sudah cocok",
  "profil diperbarui": "Data diri sudah disegarkan",
  "registrasi berhasil!": "Akun kamu sudah aktif",
  "registrasi gagal": "Pendaftaran belum bisa dilanjutkan",
  "upload gagal": "Berkas belum terkirim",
  "upload sukses": "Berkas sudah tersimpan",
  "upload berhasil": "Berkas sudah tersimpan",
  "🎉 klaim berhasil!": "Pendapatan sudah masuk saldo",
  "🎉 selamat!": "Pendapatan sudah masuk saldo",
  "semua pesan ditandai dibaca": "Kotak pesan sudah bersih dari tanda baru",
  "semua pesan dihapus": "Kotak pesan sudah dikosongkan",
  "transaksi disetujui": "Pengajuan diteruskan",
  "transaksi ditolak": "Pengajuan dibatalkan",
};


export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider swipeDirection="down">
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const bad = variant === "destructive";
        const Icon = bad ? TriangleAlert : description ? CheckCircle2 : Info;
        return (
          <Toast key={id} variant={variant} {...props}>
            <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-muted" aria-hidden />
            <div className="flex w-full items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  bad ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
                }`}
              >
                <Icon className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p
                  className={`text-[9px] font-semibold uppercase tracking-[0.18em] ${
                    bad ? "text-destructive" : "text-primary"
                  }`}
                >
                  {bad ? "Gagal" : "Info"}
                </p>
                {title && <ToastTitle className="text-sm">{title}</ToastTitle>}
                {description && <ToastDescription className="text-xs">{description}</ToastDescription>}
              </div>
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
