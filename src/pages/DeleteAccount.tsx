import LegalLayout from "@/components/LegalLayout";
import { ShieldAlert, Trash2, Mail, MessageSquareWarning } from "lucide-react";

const DeleteAccount = () => {
  return (
    <LegalLayout title="Penghapusan Akun" updated="16 September 2026">
      <div className="not-prose rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 flex items-start gap-3 mb-2">
        <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p className="text-[13px] text-foreground leading-relaxed m-0">
          Halaman ini menjelaskan cara mengajukan penghapusan akun Terracycle Anda beserta data yang terkait di dalamnya.
        </p>
      </div>

      <h2>1. Cara Mengajukan Penghapusan Akun</h2>
      <p>Untuk menghapus akun Anda secara permanen, ikuti langkah-langkah berikut:</p>
      <ul>
        <li>Pastikan Anda masih bisa masuk ke akun yang ingin dihapus.</li>
        <li>Pastikan tidak ada saldo tersisa, transaksi pending, atau investasi aktif pada akun.</li>
        <li>Hubungi layanan pelanggan melalui Grup WhatsApp resmi atau email yang tertera di halaman Kontak.</li>
        <li>Sampaikan permintaan penghapusan akun dengan menyertakan <strong>nomor HP terdaftar</strong> dan <strong>nama akun</strong>.</li>
        <li>Tim kami akan memverifikasi identitas Anda sebelum memproses penghapusan.</li>
      </ul>

      <h2>2. Data yang Akan Dihapus</h2>
      <p>Setelah permintaan disetujui, data berikut akan dihapus secara permanen dari sistem kami:</p>
      <ul>
        <li>Profil akun (nama, nomor HP, dan informasi identitas).</li>
        <li>Data rekening bank / e-wallet yang tersimpan.</li>
        <li>Riwayat deposit, penarikan, dan investasi.</li>
        <li>Kode referral dan seluruh relasi tim.</li>
        <li>Akses masuk ke aplikasi Terracycle.</li>
      </ul>

      <h2>3. Hal yang Perlu Diperhatikan</h2>
      <ul>
        <li>Penghapusan akun bersifat <strong>permanen</strong> dan tidak dapat dibatalkan.</li>
        <li>Saldo yang masih tersisa wajib ditarik terlebih dahulu sebelum pengajuan. Saldo yang tersisa setelah akun dihapus tidak dapat dikembalikan.</li>
        <li>Proses penghapusan membutuhkan waktu maksimal 3x24 jam setelah verifikasi berhasil.</li>
        <li>Nomor HP yang telah dihapus dapat digunakan kembali untuk pendaftaran akun baru.</li>
      </ul>

      <h2>4. Kontak Penghapusan Akun</h2>
      <div className="not-prose grid gap-3 sm:grid-cols-2 mt-2">
        <a
          href="https://chat.whatsapp.com/K3I3oJC5P3QCucbdSXYfwq"
          target="_blank"
          rel="noreferrer"
          className="rounded-xl border border-emerald-100 bg-white p-4 flex items-start gap-3 hover:bg-emerald-50/60 transition-colors"
        >
          <MessageSquareWarning className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <span>
            <span className="block text-[13px] font-semibold text-foreground">Grup WhatsApp Resmi</span>
            <span className="block text-[11px] text-muted-foreground">Ajukan penghapusan akun melalui admin grup</span>
          </span>
        </a>
        <a
          href="mailto:support@terracycle.id?subject=Permintaan%20Penghapusan%20Akun"
          className="rounded-xl border border-emerald-100 bg-white p-4 flex items-start gap-3 hover:bg-emerald-50/60 transition-colors"
        >
          <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <span>
            <span className="block text-[13px] font-semibold text-foreground">Email</span>
            <span className="block text-[11px] text-muted-foreground">support@terracycle.id</span>
          </span>
        </a>
      </div>

      <div className="not-prose rounded-xl border border-red-100 bg-red-50/60 p-4 flex items-start gap-3 mt-6">
        <Trash2 className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
        <p className="text-[12px] text-muted-foreground leading-relaxed m-0">
          Dengan mengajukan penghapusan akun, Anda menyatakan telah memahami bahwa seluruh data dan riwayat akan dihapus secara permanen dan tidak dapat dipulihkan kembali.
        </p>
      </div>
    </LegalLayout>
  );
};

export default DeleteAccount;
