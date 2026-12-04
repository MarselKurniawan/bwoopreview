import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Mengubah error teknis (termasuk error dari Edge Function / HTTP status)
 * menjadi pesan yang lebih ramah untuk user. Mencegah kode 2xx/4xx/5xx
 * atau raw error teknis muncul di notifikasi.
 */
export function userFriendlyError(
  error: unknown,
  context: string = "Proses"
): { title: string; description: string } {
  const raw = String(
    (error instanceof Error ? error.message : error) || "Terjadi kesalahan"
  ).replace(/\n/g, " ");
  const lower = raw.toLowerCase();

  // Sembunyikan semua kode status HTTP (2xx, 4xx, 5xx) agar tidak terlihat seperti kode
  const hasHttpStatus = /\b[2-5]\d{2}\b/.test(raw);

  // Edge function / network errors
  if (
    hasHttpStatus ||
    lower.includes("edge function returned") ||
    lower.includes("function_invocation_failed") ||
    lower.includes("networkerror") ||
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("timeout") ||
    lower.includes("abort")
  ) {
    return {
      title: `${context} Gagal`,
      description: "Server sedang sibuk atau ada gangguan koneksi. Silakan coba lagi dalam beberapa saat.",
    };
  }

  // Paylabs / payment gateway specific
  if (lower.includes("sign error") || lower.includes("signature")) {
    return { title: "Konfigurasi Gateway Salah", description: "Kunci API belum terdaftar di penyedia pembayaran. Hubungi admin untuk verifikasi kunci publik." };
  }
  if (lower.includes("missing parameter") || lower.includes("paraminvalid") || lower.includes("invalid parameter")) {
    return { title: "Metode Pembayaran Tidak Tersedia", description: "Channel pembayaran sedang bermasalah. Coba metode lain atau hubungi CS." };
  }
  if (lower.includes("duplicate order") || lower.includes("order already exists")) {
    return { title: "Pesanan Sudah Ada", description: "Cobalah tunggu sebentar atau refresh halaman sebelum mencoba lagi." };
  }
  if (lower.includes("insufficient") || lower.includes("balance not enough") || lower.includes("saldo tidak")) {
    return { title: "Saldo Tidak Cukup", description: "Saldo Anda kurang untuk transaksi ini. Silakan isi ulang terlebih dahulu." };
  }

  // Supabase auth / RLS errors
  if (lower.includes("belum terdaftar")) return { title: "Nomor Belum Terdaftar", description: raw };
  if (lower.includes("password salah")) return { title: "Password Salah", description: raw };
  if (lower.includes("belum aktif") || lower.includes("data login")) return { title: "Akun Belum Aktif", description: raw };
  if (lower.includes("diverifikasi")) return { title: "Akun Belum Diverifikasi", description: raw };
  if (lower.includes("diblokir")) return { title: "Akun Diblokir", description: raw };
  if (lower.includes("wajib diisi")) return { title: "Data Belum Lengkap", description: raw };
  if (lower.includes("invalid login credentials")) {
    return { title: "Password Salah", description: "Email atau password yang kamu masukkan salah." };
  }
  if (lower.includes("email not confirmed")) return { title: "Akun Belum Diverifikasi", description: "Silakan verifikasi email kamu dulu." };
  if (lower.includes("rate limit") || lower.includes("too many")) return { title: "Terlalu Banyak Percobaan", description: "Tunggu beberapa menit lalu coba lagi." };
  if (lower.includes("weak") || lower.includes("at least")) return { title: "Password Terlalu Lemah", description: "Password minimal 6 karakter." };
  if (lower.includes("duplicate key") && lower.includes("phone")) return { title: "Nomor Sudah Dipakai", description: "Nomor WhatsApp ini sudah terdaftar. Silakan login." };
  if (lower.includes("already registered")) {
    return { title: "Nomor Sudah Terdaftar", description: "Nomor ini sudah punya akun. Silakan login." };
  }
  if (lower.includes("row-level security") || lower.includes("new row violates") || lower.includes("permission denied")) {
    return { title: "Akses Ditolak", description: "Anda tidak memiliki izin untuk melakukan ini." };
  }
  if (lower.includes("password")) {
    return { title: "Password Tidak Valid", description: "Password minimal 6 digit angka. Periksa kembali password Anda." };
  }

  // Pesan server yang sudah berbahasa jelas: tampilkan apa adanya
  if (raw.length < 140 && !/[{}<>_]|error|exception|null|undefined/i.test(raw)) {
    return { title: `${context} Gagal`, description: raw };
  }

  // Default: jangan tampilkan raw teknis yang panjang/kode
  return {
    title: `${context} Gagal`,
    description: "Terjadi kesalahan. Silakan coba lagi atau hubungi layanan pelanggan.",
  };
}
