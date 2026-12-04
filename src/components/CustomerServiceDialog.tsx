import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Headphones, Users, ExternalLink, ShieldAlert, X } from "@/lib/icons";

const WA_GROUP = "https://chat.whatsapp.com/DxqwQlqnkDY3P4npOcq8tg?s=cl&p=a&ilr=0";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; }

const CustomerServiceDialog = ({ open, onOpenChange }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden shadow-none">
      <div className="modal-heading">
        <Button variant="ghost" onClick={() => onOpenChange(false)} className="absolute right-4 top-4 w-8 h-8 rounded-lg bg-card hover:bg-card flex items-center justify-center">
          <X className="w-3.5 h-3.5" />
        </Button>
        <div className="relative">
          <div className="w-10 h-10 rounded-lg bg-card flex items-center justify-center mb-2">
            <Headphones className="w-5 h-5" />
          </div>
          <p className="text-[9px] uppercase tracking-normal text-foreground font-semibold">Bantuan</p>
          <DialogTitle className="mt-2">Layanan Pelanggan</DialogTitle>
          <p className="text-[10px] text-foreground mt-0.5">Tim kami siap membantu 24 jam</p>
        </div>
      </div>

      <div className="bg-card p-4 space-y-2.5">
        <a
          href={WA_GROUP}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-lg border border-border bg-secondary px-3.5 py-3 hover:bg-secondary transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-secondary   text-foreground flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-bold text-foreground">Grup WhatsApp Resmi</p>
            <p className="text-[10px] text-muted-foreground">Info update, promo & diskusi member</p>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-primary shrink-0" />
        </a>


        <div className="flex gap-2 rounded-lg bg-secondary border border-border px-3.5 py-2.5">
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
