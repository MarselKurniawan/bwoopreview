import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import CompanyStory from "@/components/CompanyStory";

interface CompanyProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CompanyProfileDialog = ({ open, onOpenChange }: CompanyProfileDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md p-0 gap-0 block overflow-x-hidden overflow-y-auto overscroll-contain">
      <DialogTitle className="sr-only">Tentang BWOO</DialogTitle>
      <DialogDescription className="sr-only">Kenali perusahaan BWOO, tim, jaringan global, dan kategori aksesori.</DialogDescription>
      <CompanyStory />
    </DialogContent>
  </Dialog>
);

export default CompanyProfileDialog;
