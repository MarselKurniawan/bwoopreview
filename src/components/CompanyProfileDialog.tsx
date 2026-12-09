import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Building2, Eye, Rocket, Watch, BatteryCharging, Earbuds, Speaker, ShieldCheck, Users } from "@/lib/icons";
import SheetHero from "@/components/SheetHero";
import hqPhoto from "@/assets/company-building.jpg";

interface CompanyProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const lines = [
  { icon: Watch, label: "Smart Watch" },
  { icon: BatteryCharging, label: "Powerbank" },
  { icon: Earbuds, label: "Earbuds" },
  { icon: Speaker, label: "Speaker" },
];

const CompanyProfileDialog = ({ open, onOpenChange }: CompanyProfileDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md p-0 gap-0 overflow-y-auto">
      <SheetHero icon={Building2} kicker="Tentang kami" title="Profil BWOO" subtitle="Perangkat pintar untuk gaya hidup modern." />
      <div className="space-y-5 p-5">
        <div className="relative overflow-hidden rounded-3xl">
          <img src={hqPhoto} alt="Kantor BWOO" className="h-44 w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" />
          <p className="absolute bottom-3 left-4 font-heading text-[15px] text-background">Kantor pusat BWOO</p>
        </div>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          <span className="font-heading text-foreground">BWOO</span> menghadirkan perangkat elektronik pintar —
          smart watch, powerbank, earbuds, dan speaker — yang bisa dimiliki member melalui program sewa dengan
          pendapatan harian yang transparan.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {lines.map((l) => (
            <div key={l.label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-secondary py-3">
              <l.icon className="h-6 w-6 text-primary" />
              <span className="text-center text-[10px] font-heading text-foreground">{l.label}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-hero p-4 text-primary-foreground">
            <Eye className="h-5 w-5" />
            <p className="mt-2 font-heading text-[14px]">Visi</p>
            <p className="text-[11px] opacity-85">Perangkat pintar terjangkau untuk semua orang.</p>
          </div>
          <div className="rounded-3xl bg-[image:var(--gradient-ink)] p-4 text-primary-foreground">
            <Rocket className="h-5 w-5" />
            <p className="mt-2 font-heading text-[14px]">Misi</p>
            <p className="text-[11px] opacity-85">Tumbuh bersama komunitas mitra yang aktif.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
          <ShieldCheck className="h-6 w-6 shrink-0 text-primary" />
          <p className="flex-1 text-[12px] text-muted-foreground">Transaksi tercatat dan dapat dipantau di riwayat akun.</p>
          <Users className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>
    </DialogContent>
  </Dialog>
);

export default CompanyProfileDialog;
