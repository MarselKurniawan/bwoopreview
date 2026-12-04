import { Link } from "react-router-dom";
import { Recycle, MapPin, Mail, Clock, Factory, Leaf, Globe2, ShieldAlert, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import brandLogo from "@/assets/logo.png";
import hqPhoto from "@/assets/terracycle-hq.jpeg";

const Landing = () => {
  return (
    <div className="min-h-screen bg-[#f6fbf8] text-slate-700">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-emerald-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <img src={brandLogo} alt="Logo TerraCycle" className="h-8 w-8 object-contain" />
            <span className="text-sm font-bold text-emerald-800">TerraCycle Indonesia</span>
          </div>
          <nav className="flex items-center gap-3 text-xs">
            <Link to="/about" className="hidden text-emerald-700 hover:underline sm:inline">Tentang</Link>
            <Link to="/contact" className="hidden text-emerald-700 hover:underline sm:inline">Kontak</Link>
            <Button asChild size="sm" className="h-8 rounded-full bg-emerald-700 px-4 text-xs hover:bg-emerald-800">
              <Link to="/auth">Masuk</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        {/* Hero */}
        <section className="grid items-center gap-6 py-10 md:grid-cols-2 md:py-14">
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              <Recycle className="h-3.5 w-3.5" /> Pengelolaan Limbah &amp; Daur Ulang
            </p>
            <h1 className="text-2xl font-bold leading-tight text-emerald-900 sm:text-3xl">
              Mengolah limbah sulit didaur ulang menjadi bahan baku baru
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              TerraCycle Indonesia menjalankan program pengumpulan dan pengolahan limbah kemasan, plastik, serta
              sisa rumah tangga bersama mitra brand dan komunitas. Platform ini digunakan mitra terdaftar untuk
              memantau partisipasi program mereka.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild className="h-10 rounded-full bg-emerald-700 px-5 text-sm hover:bg-emerald-800">
                <Link to="/auth">Masuk / Daftar Mitra <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" className="h-10 rounded-full border-emerald-200 px-5 text-sm text-emerald-800">
                <Link to="/about">Profil Perusahaan</Link>
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl border border-emerald-100 shadow-sm">
            <img src={hqPhoto} alt="Kantor TerraCycle" className="h-56 w-full object-cover md:h-72" loading="lazy" />
          </div>
        </section>

        {/* Apa yang kami kerjakan */}
        <section className="py-6">
          <h2 className="text-lg font-bold text-emerald-900">Apa yang kami kerjakan</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Factory, title: "Pengumpulan Limbah", desc: "Program pengumpulan kemasan bekas dan limbah non-konvensional dari rumah tangga serta mitra usaha." },
              { icon: Recycle, title: "Pengolahan Material", desc: "Limbah dipilah dan diproses menjadi bahan baku sekunder untuk industri manufaktur." },
              { icon: Globe2, title: "Program Kemitraan", desc: "Mitra terdaftar dapat mengikuti program pengelolaan limbah bersama dan memantau aktivitasnya lewat platform." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-emerald-100 bg-white p-4">
                <Icon className="mb-2 h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-semibold text-emerald-900">{title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Perusahaan */}
        <section className="py-6">
          <h2 className="text-lg font-bold text-emerald-900">Informasi Perusahaan</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-100 bg-white p-4">
              <div className="mb-1 flex items-center gap-2"><Leaf className="h-4 w-4 text-emerald-600" /><span className="text-sm font-semibold text-emerald-900">Identitas</span></div>
              <ul className="space-y-1 text-xs text-slate-600">
                <li><strong>Nama:</strong> TerraCycle Indonesia</li>
                <li><strong>Bidang usaha:</strong> Pengelolaan &amp; daur ulang limbah</li>
                <li><strong>Kantor regional:</strong> Jakarta, Indonesia</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-4">
              <div className="mb-1 flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-600" /><span className="text-sm font-semibold text-emerald-900">Alamat</span></div>
              <p className="text-xs leading-relaxed text-slate-600">
                Kantor Regional Asia — Jakarta, Indonesia<br />
                Kantor Pusat — New Jersey, Amerika Serikat
              </p>
            </div>
          </div>
        </section>

        {/* Kontak */}
        <section className="py-6">
          <h2 className="text-lg font-bold text-emerald-900">Kontak</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <a href="https://wa.me/447529467172" target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-emerald-100 bg-white p-4 transition hover:bg-emerald-50">
              <div className="mb-1 flex items-center gap-2"><WhatsAppIcon size={16} className="text-emerald-600" /><span className="text-sm font-semibold text-emerald-900">WhatsApp</span></div>
              <p className="text-xs text-slate-600">+44 7529 467172</p>
            </a>
            <a href="mailto:support@terracycle.id" className="rounded-2xl border border-emerald-100 bg-white p-4 transition hover:bg-emerald-50">
              <div className="mb-1 flex items-center gap-2"><Mail className="h-4 w-4 text-emerald-600" /><span className="text-sm font-semibold text-emerald-900">Email</span></div>
              <p className="text-xs text-slate-600">support@terracycle.id</p>
            </a>
            <div className="rounded-2xl border border-emerald-100 bg-white p-4">
              <div className="mb-1 flex items-center gap-2"><Clock className="h-4 w-4 text-emerald-600" /><span className="text-sm font-semibold text-emerald-900">Jam Layanan</span></div>
              <p className="text-xs text-slate-600">Setiap hari, 09.00–21.00 WIB</p>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="py-6">
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-xs leading-relaxed text-amber-900">
              <p className="font-semibold">Keterbukaan informasi</p>
              <p className="mt-1">
                Platform ini bukan produk investasi berizin OJK dan tidak memberikan jaminan hasil dalam bentuk
                apa pun. Nilai imbal partisipasi program dapat berubah dan mengandung risiko, termasuk risiko
                kehilangan dana. Kinerja masa lalu bukan indikasi hasil di masa depan. Ikut serta hanya dengan
                dana yang siap Anda tanggung risikonya.
              </p>
              <p className="mt-1">Staf kami tidak pernah meminta password, OTP, atau PIN bank Anda.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-emerald-100 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} TerraCycle Indonesia</p>
          <nav className="flex flex-wrap gap-4">
            <Link to="/about" className="hover:underline">Tentang</Link>
            <Link to="/contact" className="hover:underline">Kontak</Link>
            <Link to="/privacy-policy" className="hover:underline">Kebijakan Privasi</Link>
            <Link to="/terms-of-service" className="hover:underline">Syarat &amp; Ketentuan</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
