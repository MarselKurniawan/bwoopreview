import { Watch, BatteryCharging, Earbuds, Speaker, Globe2, ShieldCheck } from "@/lib/icons";
import brandLogo from "@/assets/bwoo-logo-blue.png.asset.json";
import teamPhoto from "@/assets/bwoo-exhibition-team.png.asset.json";
import displayPhoto from "@/assets/bwoo-product-display.png.asset.json";
import boothPhoto from "@/assets/bwoo-exhibition-booth.png.asset.json";

const categories = [{ icon: Watch, name: "Smart Watch" }, { icon: BatteryCharging, name: "Powerbank" }, { icon: Earbuds, name: "Earbuds" }, { icon: Speaker, name: "Speaker" }];

export default function CompanyStory() {
  return <div className="bg-card">
    <section className="relative">
      <img src={boothPhoto.url} alt="Stan BWOO dengan berbagai aksesori perangkat seluler" className="h-64 w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-photo-scrim/90 via-photo-scrim/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 text-primary-foreground">
        <img src={brandLogo.url} alt="BWOO" className="mb-3 h-8 w-32 object-contain object-left" />
        <p className="text-[10px] uppercase tracking-[0.2em]">Tentang perusahaan</p>
        <h2 className="mt-2 max-w-sm font-heading text-2xl leading-tight">Aksesori premium.<br />Jangkauan global.</h2>
      </div>
    </section>
    <section className="px-6 py-7">
      <p className="text-[10px] uppercase tracking-widest text-primary">20+ tahun berinovasi</p>
      <h2 className="mt-2 font-heading text-xl">Mengenal BWOO lebih dekat</h2>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">BWOO adalah pemasok aksesori ponsel dan mitra merek global dengan lebih dari 3.000 produk. Dari smart watch, solusi pengisian daya, hingga audio nirkabel, BWOO menghadirkan teknologi untuk keseharian.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[['20+', 'Tahun pengalaman'], ['1.200+', 'Toko resmi di dunia'], ['600+', 'Sertifikasi internasional'], ['100+', 'Negara & wilayah']].map(([value, label]) => <div key={label} className="rounded-2xl border border-primary/15 bg-secondary/60 p-4"><p className="font-heading text-2xl text-primary">{value}</p><p className="mt-1 text-[10px] text-muted-foreground">{label}</p></div>)}
      </div>
    </section>
    <figure className="px-6"><img src={teamPhoto.url} alt="Tim BWOO di pameran aksesori ponsel" className="aspect-video w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-[10px] text-muted-foreground">Tim BWOO bersama di pameran.</figcaption></figure>
    <section className="px-6 py-7">
      <h2 className="font-heading text-lg">Inovasi, kualitas, dan kemitraan</h2>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">Dengan pusat riset dan pengembangan independen, pengelolaan kualitas yang ketat, serta rantai pasok global, BWOO terus mengembangkan aksesori yang andal dan modern untuk pelanggan serta mitra di seluruh dunia.</p>
      <div className="mt-5 space-y-3">
        <div className="flex gap-3 rounded-2xl bg-secondary p-4"><ShieldCheck className="h-6 w-6 shrink-0 text-primary" /><div><h3 className="text-xs font-semibold">Standar kualitas</h3><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Sertifikasi ISO9001 dan otorisasi resmi MFi mendukung pengembangan serta pengujian produk.</p></div></div>
        <div className="flex gap-3 rounded-2xl bg-secondary p-4"><Globe2 className="h-6 w-6 shrink-0 text-primary" /><div><h3 className="text-xs font-semibold">Jaringan internasional</h3><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Menjangkau ritel, toko resmi, platform e-commerce, dan operator seluler di lebih dari 100 negara dan wilayah.</p></div></div>
      </div>
    </section>
    <figure className="px-6"><img src={displayPhoto.url} alt="Etalase berbagai produk BWOO di stan pameran" className="aspect-video w-full rounded-2xl object-cover" /><figcaption className="mt-2 text-[10px] text-muted-foreground">Ekosistem aksesori BWOO dalam satu tempat.</figcaption></figure>
    <section className="px-6 py-7"><h2 className="font-heading text-lg">Teknologi untuk setiap aktivitas</h2><div className="mt-4 grid grid-cols-2 gap-2">{categories.map(({icon: Icon, name}) => <div key={name} className="flex items-center gap-2 rounded-xl border border-border p-3 text-xs"><Icon className="h-5 w-5 text-primary" />{name}</div>)}</div><p className="mt-5 text-[10px] leading-5 text-muted-foreground">Informasi perusahaan berdasarkan materi BWOO yang disediakan. Pelajari rincian produk dan ketentuan platform sebelum berpartisipasi; hasil tidak dijamin.</p></section>
  </div>;
}
