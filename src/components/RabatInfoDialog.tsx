import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Percent, Users } from '@/lib/icons';
import { RABAT_RATES } from '@/lib/teamUtils';

interface RabatInfoDialogProps { open: boolean; onOpenChange: (open: boolean) => void; }
export default function RabatInfoDialog({ open, onOpenChange }: RabatInfoDialogProps) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="sm:max-w-md">
    <DialogHeader><DialogTitle className="modal-heading"><Percent className="h-5 w-5" />Rabat Harian 3 Tingkat</DialogTitle><DialogDescription>Penghasilan dari profit harian tiga generasi tim Anda.</DialogDescription></DialogHeader>
    <div className="space-y-3 py-3">
      {(['A', 'B', 'C'] as const).map((level, i) => <div key={level} className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-4"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 font-heading text-primary">{level}</span><div className="flex-1"><h3 className="text-sm font-semibold">Level {level}</h3><p className="mt-1 text-xs text-muted-foreground">{['Bawahan langsung', 'Generasi kedua', 'Generasi ketiga'][i]}</p></div><strong className="font-heading text-2xl text-primary">{RABAT_RATES[level]}%</strong></div>)}
      <div className="modal-section text-xs leading-relaxed text-muted-foreground"><Users className="mb-2 h-5 w-5 text-primary" /><p>Rabat dihitung dari profit yang berhasil diklaim, bukan dari pembelian produk.</p><p className="mt-2">Contoh profit Rp10.000: Level A Rp800, Level B Rp200, Level C Rp100.</p></div>
    </div>
  </DialogContent></Dialog>;
}
