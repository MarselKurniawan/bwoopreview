import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ArrowRight, Clock, ExternalLink, Headphones, ShieldAlert, Users } from "@/lib/icons";

const WA_GROUP = "https://chat.whatsapp.com/DxqwQlqnkDY3P4npOcq8tg?s=cl&p=a&ilr=0";
interface Props { open: boolean; onOpenChange: (open: boolean) => void; }

const CustomerServiceDialog = ({ open, onOpenChange }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
      <header className="relative overflow-hidden px-5 pb-6 pt-3">
        <div className="absolute right-10 top-0 h-28 w-28 rounded-full bg-secondary" />
        <div className="relative pr-10">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary"><span className="h-2 w-2 rounded-full bg-success" /> Pusat bantuan BWOO</div>
          <DialogTitle className="mt-4 text-3xl leading-tight">Ceritakan kendalamu.<br />Kami bantu arahkan.</DialogTitle>
          <DialogDescription className="mt-3 max-w-[280px] text-xs leading-relaxed">Deposit, penarikan, atau akses akun—masuk ke kanal resmi agar tidak salah informasi.</DialogDescription>
        </div>
        <Headphones className="absolute bottom-5 right-5 h-8 w-8 text-primary" />
      </header>

      <div className="border-y border-border bg-secondary/60 px-5 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Sebelum menghubungi admin</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["Pilih topik", "Siapkan ID", "Kirim detail"].map((step, index) => (
            <div key={step} className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card font-heading text-[10px] text-primary">{index + 1}</span>
              <span className="text-[10px] leading-tight text-foreground">{step}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-5">
        <a href={WA_GROUP} target="_blank" rel="noopener noreferrer" className="group block rounded-[1.75rem] bg-[image:var(--gradient-night)] p-5 text-primary-foreground shadow-card transition-transform hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/10"><Users className="h-6 w-6" /></span>
            <span className="flex items-center gap-1 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-[10px]"><Clock className="h-3 w-3" /> Akses 24 jam</span>
          </div>
          <p className="mt-6 font-heading text-xl">Grup WhatsApp resmi</p>
          <p className="mt-1 text-xs text-primary-foreground/70">Info terbaru, promo, dan diskusi member.</p>
          <span className="mt-5 flex items-center justify-between border-t border-primary-foreground/15 pt-4 text-xs font-semibold">Buka kanal bantuan <ExternalLink className="h-4 w-4" /></span>
        </a>

        <div className="mt-5 flex gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
          <ShieldAlert className="h-5 w-5 shrink-0 text-destructive" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">Staf BWOO <span className="font-semibold text-foreground">tidak pernah</span> meminta password, OTP, atau PIN kamu.</p>
        </div>
        <button onClick={() => onOpenChange(false)} className="mx-auto mt-4 flex items-center gap-1 py-2 text-xs text-muted-foreground">Kembali <ArrowRight className="h-3.5 w-3.5" /></button>
      </div>
    </DialogContent>
  </Dialog>
);

export default CustomerServiceDialog;
