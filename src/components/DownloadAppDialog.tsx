import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, ShieldCheck, Zap, Bell } from "@/lib/icons";
import SheetHero from "@/components/SheetHero";
import { useToast } from "@/hooks/use-toast";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; }

const APK_URL = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/product-images/app/Tera.apk`;

const DownloadAppDialog = ({ open, onOpenChange }: Props) => {
  const { toast } = useToast();
  const perks = [
    { icon: Zap, title: "Lebih cepat", text: "Buka akun tanpa ketik alamat." },
    { icon: Bell, title: "Notifikasi", text: "Kabar bonus & penarikan langsung." },
    { icon: ShieldCheck, title: "Aman", text: "File resmi dari BWOO." },
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <SheetHero icon={Download} kicker="Aplikasi Android" title="Unduh BWOO" subtitle="Semua fitur dalam satu aplikasi." />
        <div className="space-y-3 p-5">
          {perks.map((p) => (
            <div key={p.title} className="flex items-center gap-3 rounded-2xl bg-secondary p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-card text-primary"><p.icon className="h-5 w-5" /></div>
              <div>
                <p className="font-heading text-[13px] text-foreground">{p.title}</p>
                <p className="text-[11px] text-muted-foreground">{p.text}</p>
              </div>
            </div>
          ))}
          <Button className="h-12 w-full rounded-2xl text-[14px]" onClick={() => {
            window.location.href = APK_URL;
            toast({ title: "Mengunduh aplikasi", description: "File aplikasi BWOO sedang diunduh." });
          }}>
            <Download className="mr-2 h-5 w-5" /> Unduh untuk Android
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">Izinkan "sumber tidak dikenal" saat memasang.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DownloadAppDialog;
