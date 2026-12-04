import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Headphones, Users, ExternalLink, ShieldAlert, X } from "lucide-react";

const WA_GROUP = "https://chat.whatsapp.com/DxqwQlqnkDY3P4npOcq8tg?s=cl&p=a&ilr=0";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; }

const CustomerServiceDialog = ({ open, onOpenChange }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden rounded-3xl border-0 shadow-2xl">
      <div className="bg-gradient-to-br from-[#065f46] via-[#047857] to-[#10b981] text-white px-5 pt-5 pb-6 relative">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
        <button onClick={() => onOpenChange(false)} className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center">
          <X className="w-3.5 h-3.5" />
        </button>
        <div className="relative">
          <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center mb-2">
            <Headphones className="w-5 h-5" />
          </div>
          <p className="text-[9px] uppercase tracking-[0.32em] text-white/70 font-semibold">Bantuan</p>
          <h2 className="text-lg font-heading font-bold mt-0.5">Layanan Pelanggan</h2>
          <p className="text-[10px] text-white/70 mt-0.5">Tim kami siap membantu 24 jam</p>
        </div>
      </div>

      <div className="bg-white p-4 space-y-2.5">
        <a
          href={WA_GROUP}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3 hover:bg-emerald-50 transition-colors"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#10b981] to-[#065f46] text-white flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-bold text-foreground">Grup WhatsApp Resmi</p>
            <p className="text-[10px] text-muted-foreground">Info update, promo & diskusi member</p>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-primary shrink-0" />
        </a>


        <div className="flex gap-2 rounded-2xl bg-emerald-50/50 border border-emerald-100 px-3.5 py-2.5">
          <ShieldAlert className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Staf kami <span className="font-semibold text-foreground">tidak pernah</span> meminta password, OTP, atau PIN.
          </p>
        </div>
      </div>
    </DialogContent>
  </Dialog>
);

export default CustomerServiceDialog;
