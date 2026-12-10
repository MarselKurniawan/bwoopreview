import { Watch, BatteryCharging, Earbuds, Speaker, ArrowUpRight, ShieldCheck } from "@/lib/icons";

import brandLogo from "@/assets/bwoo-wordmark.png.asset.json";

const categories = [
  { icon: Watch, name: "Smart Watch", detail: "Teknologi di pergelangan tangan" },
  { icon: BatteryCharging, name: "Powerbank", detail: "Daya untuk aktivitas sehari-hari" },
  { icon: Earbuds, name: "Earbuds", detail: "Audio dalam genggaman" },
  { icon: Speaker, name: "Speaker", detail: "Suara untuk setiap suasana" },
];

export default function CompanyStory() {
  return <div>
    <section className="relative overflow-hidden bg-gradient-night px-6 pb-8 pt-14 text-primary-foreground">
      <div aria-hidden className="absolute -right-20 top-8 h-64 w-64 rounded-full border-[35px] border-primary-foreground/10" />
      <p className="relative text-[10px] uppercase tracking-[0.25em] opacity-70">Kenali lebih dekat</p>
      <img src={brandLogo.url} alt="BWOO" className="relative mt-6 h-auto w-full max-w-xs object-contain" />
      <p className="relative mt-5 max-w-xs text-2xl font-semibold leading-tight">Perangkat pintar.<br />Pilihan untuk keseharian.</p>
      <div className="relative mt-7 flex items-center justify-between border-t border-primary-foreground/20 pt-4 text-xs"><span>Teknologi · Aksesori · Komunitas</span><ArrowUpRight className="h-5 w-5" /></div>
    </section>
    <section className="bg-card px-6 py-7">
      <p className="text-[10px] uppercase tracking-widest text-primary">Tentang BWOO</p>
      <h2 className="mt-2 text-xl font-heading">Lebih dekat dengan teknologi</h2>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">Di platform BWOO, kamu dapat menjelajahi smart watch, powerbank, earbuds, dan speaker. Informasi produk, masa kontrak, dan aktivitas akun tersedia dalam satu tempat.</p>
      <div className="mt-7 border-t border-border">
        {categories.map(({ icon: Icon, name, detail }) => <div key={name} className="flex items-center gap-4 border-b border-border py-4">
          <Icon className="h-7 w-7 shrink-0 text-primary" /><div className="flex-1"><h3 className="text-sm font-semibold">{name}</h3><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div><ArrowUpRight className="h-4 w-4 text-muted-foreground" />
        </div>)}
      </div>
    </section>
    <section className="mx-6 mb-7 rounded-2xl bg-secondary p-5">
      <ShieldCheck className="h-6 w-6 text-primary" /><h2 className="mt-3 font-heading text-base">Kenali program sebelum bergabung</h2>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">Baca rincian produk dan ketentuan terlebih dahulu. Partisipasi mengandung risiko dan tidak disertai jaminan hasil. Jangan bagikan kata sandi, OTP, atau PIN kepada siapa pun.</p>
    </section>
  </div>;
}