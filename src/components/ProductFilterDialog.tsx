import type { ComponentType } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Check,
  Clock,
  Lock,
  PackageOpen,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
} from "@/lib/icons";

export type ProductSort = "none" | "asc" | "desc";
export type ProductAvailability = "all" | "available" | "locked";

type FilterOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
};

const FilterGroup = <T extends string>({
  number,
  title,
  description,
  value,
  options,
  onChange,
}: {
  number: string;
  title: string;
  description: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
}) => (
  <section className="border-b border-border px-5 py-5 last:border-0">
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-[10px] font-bold text-primary">{number}</span>
      <div>
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <p className="mt-0.5 text-[10px] text-muted-foreground">{description}</p>
      </div>
    </div>
    <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label={title}>
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            type="button"
            role="radio"
            aria-checked={active}
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`relative flex min-h-[76px] flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition-colors ${
              active ? "border-primary bg-primary text-primary-foreground shadow-card" : "border-border bg-card text-muted-foreground"
            }`}
          >
            {active && (
              <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary-foreground/20">
                <Check className="h-2.5 w-2.5" />
              </span>
            )}
            {Icon && <Icon className="mb-2 h-4 w-4" />}
            <span className="text-[10px] font-bold">{option.label}</span>
            {option.description && <span className={`mt-1 text-[8px] ${active ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{option.description}</span>}
          </button>
        );
      })}
    </div>
  </section>
);

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  priceSort: ProductSort;
  validitySort: ProductSort;
  availability: ProductAvailability;
  onPriceSortChange: (value: ProductSort) => void;
  onValiditySortChange: (value: ProductSort) => void;
  onAvailabilityChange: (value: ProductAvailability) => void;
  resultCount: number;
}

const ProductFilterDialog = ({
  open,
  onOpenChange,
  priceSort,
  validitySort,
  availability,
  onPriceSortChange,
  onValiditySortChange,
  onAvailabilityChange,
  resultCount,
}: Props) => {
  const activeCount = Number(priceSort !== "none") + Number(validitySort !== "none") + Number(availability !== "all");
  const reset = () => {
    onPriceSortChange("none");
    onValiditySortChange("none");
    onAvailabilityChange("all");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] max-w-md flex-col gap-0 overflow-hidden p-0">
        <header className="relative shrink-0 overflow-hidden bg-[image:var(--gradient-night)] px-5 pb-5 pt-7 text-primary-foreground">
          <span className="absolute -right-10 -top-12 h-36 w-36 rounded-full border-[20px] border-primary-foreground/5" aria-hidden="true" />
          <div className="relative flex items-center gap-3 pr-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-card">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[9px] font-bold tracking-[0.18em] text-primary-glow">FILTER PRODUK</p>
              <DialogTitle className="mt-1 text-2xl text-primary-foreground">Atur katalogmu.</DialogTitle>
            </div>
          </div>
          <DialogDescription className="relative mt-3 text-[11px] leading-relaxed text-primary-foreground/65">
            Pilih urutan dan status produk yang ingin kamu lihat.
          </DialogDescription>
        </header>

        <div className="flex shrink-0 items-center justify-between border-b border-border bg-secondary/60 px-5 py-3">
          <p className="text-[10px] font-semibold text-primary">{activeCount ? `${activeCount} filter aktif` : "Urutan bawaan katalog"}</p>
          <button type="button" onClick={reset} disabled={!activeCount} className="flex items-center gap-1.5 text-[10px] font-semibold text-primary disabled:opacity-40">
            <RotateCw className="h-3 w-3" /> Atur ulang
          </button>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <FilterGroup
            number="01"
            title="Urutkan harga"
            description="Dari bawaan, paling hemat, atau paling tinggi."
            value={priceSort}
            onChange={onPriceSortChange}
            options={[
              { value: "none", label: "Default", description: "Urutan awal", icon: Sparkles },
              { value: "asc", label: "Termurah", description: "Harga terendah", icon: ArrowUpWideNarrow },
              { value: "desc", label: "Termahal", description: "Harga tertinggi", icon: ArrowDownWideNarrow },
            ]}
          />
          <FilterGroup
            number="02"
            title="Urutkan periode"
            description="Sesuaikan dengan masa sewa produk."
            value={validitySort}
            onChange={onValiditySortChange}
            options={[
              { value: "none", label: "Default", description: "Urutan awal", icon: Sparkles },
              { value: "asc", label: "Tersingkat", description: "Periode terdekat", icon: Clock },
              { value: "desc", label: "Terlama", description: "Periode terpanjang", icon: Clock },
            ]}
          />
          <FilterGroup
            number="03"
            title="Status produk"
            description="Lihat produk sesuai akses level VIP-mu."
            value={availability}
            onChange={onAvailabilityChange}
            options={[
              { value: "all", label: "Semua", description: "Tanpa batasan", icon: PackageOpen },
              { value: "available", label: "Tersedia", description: "Bisa dipilih", icon: Check },
              { value: "locked", label: "Terkunci", description: "Butuh VIP", icon: Lock },
            ]}
          />
        </ScrollArea>

        <footer className="modal-footer">
          <Button type="button" className="h-12 w-full text-xs" onClick={() => onOpenChange(false)}>
            Tampilkan {resultCount} produk
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
};

export default ProductFilterDialog;
