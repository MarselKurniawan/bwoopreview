import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Bell, Check, Download, ShieldCheck, Zap } from "@/lib/icons";
import { useToast } from "@/hooks/use-toast";

interface Props { open: boolean; onOpenChange: (open: boolean) => void; }
const APK_URL = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/product-images/app/Tera.apk`;

const DownloadAppDialog = ({ open, onOpenChange }: Props) => {
  const { toast } = useToast();
  const perks = [
    { icon: Zap, title: "Akses lebih cepat", text: "Masuk ke akun langsung dari layar utama." },
    { icon: Bell, title: "Kabar tepat waktu", text: "Pantau bonus dan status penarikan." },
    { icon: ShieldCheck, title: "Aplikasi resmi", text: "File Android disediakan langsung oleh BWOO." },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <div className="relative overflow-hidden bg-secondary px-5 pb-5 pt-2">
          <div className="absolute -right-14 -top-20 h-56 w-56 rounded-full bg-primary/10" />
          <header className="relative pr-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">BWOO untuk Android</p>
            <DialogTitle className="mt-3 max-w-xs text-3xl leading-tight">Semua kendali,<br />dalam genggaman.</DialogTitle>
            <DialogDescription className="mt-3 max-w-xs text-xs leading-relaxed">Pasang aplikasi agar aktivitas akunmu terasa lebih ringkas dan dekat.</DialogDescription>
          </header>

          <div className="relative mx-auto mt-5 w-[168px] rounded-[1.7rem] border-4 border-foreground/80 bg-card p-2 shadow-card">
            <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-foreground/30" />
            <div className="rounded-[1.35rem] bg-[image:var(--gradient-night)] p-4 text-primary-foreground">
              <div className="flex items-center justify-between"><span className="font-heading text-sm">BWOO</span><span className="h-6 w-6 rounded-full bg-primary-foreground/15" /></div>
              <p className="mt-4 text-[9px] text-primary-foreground/60">Saldo tersedia</p>
              <div className="mt-1 h-5 w-24 rounded-md bg-primary-foreground/20" />
              <div className="mt-4 grid grid-cols-3 gap-2">{[1, 2, 3].map((item) => <span key={item} className="h-8 rounded-lg bg-primary-foreground/10" />)}</div>
            </div>
            <div className="mt-2 space-y-2 px-1 pb-2"><span className="block h-8 rounded-lg bg-secondary" /><span className="block h-8 rounded-lg bg-secondary" /></div>
          </div>
          <span className="absolute bottom-8 right-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glow"><Download className="h-6 w-6" /></span>
        </div>

        <div className="px-5 py-5">
          <div className="divide-y divide-border">
            {perks.map((perk, index) => (
              <div key={perk.title} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span className="text-[10px] font-heading text-muted-foreground">0{index + 1}</span>
                <perk.icon className="h-5 w-5 shrink-0 text-primary" />
                <div className="min-w-0"><p className="text-xs font-semibold">{perk.title}</p><p className="mt-1 text-[10px] text-muted-foreground">{perk.text}</p></div>
                <Check className="ml-auto h-4 w-4 shrink-0 text-success" />
              </div>
            ))}
          </div>
        </div>
        <footer className="modal-footer">
          <Button className="h-12 w-full rounded-xl text-sm" onClick={() => {
            window.location.href = APK_URL;
            toast({ title: "Mengunduh aplikasi", description: "File aplikasi BWOO sedang diunduh." });
          }}>
            <Download className="mr-2 h-5 w-5" /> Unduh aplikasi Android
          </Button>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">Izinkan instalasi dari sumber tidak dikenal saat diminta.</p>
        </footer>
      </DialogContent>
    </Dialog>
  );
};

export default DownloadAppDialog;
