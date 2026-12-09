import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Headphones, Users, ExternalLink, ShieldAlert, Clock, ChevronRight } from "@/lib/icons";
import SheetHero from "@/components/SheetHero";

const WA_GROUP = "https://chat.whatsapp.com/DxqwQlqnkDY3P4npOcq8tg?s=cl&p=a&ilr=0";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; }

const CustomerServiceDialog = ({ open, onOpenChange }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
      <SheetHero icon={Headphones} kicker="Pusat bantuan" title="Layanan BWOO" subtitle="Ada kendala? Tim kami siap membantu.">
        <div className="flex items-center gap-2 rounded-2xl bg-primary-foreground/10 px-4 py-3 text-[12px]">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <span className="flex-1">Admin sedang online</span>
          <Clock className="h-4 w-4 opacity-70" /> <span className="opacity-80">24 jam</span>
        </div>
      </SheetHero>
      <div className="space-y-3 p-5">
        <a href={WA_GROUP} target="_blank" rel="noopener noreferrer"
          className="group flex items-center gap-4 rounded-3xl bg-hero p-4 text-primary-foreground shadow-glow transition-transform hover:-translate-y-0.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/15"><Users className="h-6 w-6" /></div>
          <div className="min-w-0 flex-1">
            <p className="font-heading text-[15px]">Grup WhatsApp resmi</p>
            <p className="text-[12px] opacity-80">Info update, promo & diskusi member</p>
          </div>
          <ExternalLink className="h-5 w-5 opacity-80" />
        </a>
        <div className="grid grid-cols-3 gap-2 text-center">
          {["Deposit", "Penarikan", "Akun"].map((t) => (
            <div key={t} className="rounded-2xl bg-secondary px-2 py-3">
              <p className="font-heading text-[12px] text-primary">{t}</p>
              <p className="text-[10px] text-muted-foreground">Bantuan cepat</p>
            </div>
          ))}
        </div>
        <div className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <ShieldAlert className="h-5 w-5 shrink-0 text-destructive" />
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            Staf BWOO <span className="font-heading text-foreground">tidak pernah</span> meminta password, OTP, atau PIN kamu.
          </p>
        </div>
        <button onClick={() => onOpenChange(false)} className="flex w-full items-center justify-center gap-1 py-2 text-[12px] text-muted-foreground">
          Tutup <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </DialogContent>
  </Dialog>
);

export default CustomerServiceDialog;
