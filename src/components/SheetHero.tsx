import type { ComponentType, ReactNode } from "react";
import { DialogTitle } from "@/components/ui/dialog";

interface SheetHeroProps {
  icon: ComponentType<{ className?: string }>;
  kicker: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

/** Dark blue hero band used by the feature sheets (check-in, spin, coupon, app, company, service). */
const SheetHero = ({ icon: Icon, kicker, title, subtitle, children }: SheetHeroProps) => (
  <div className="relative overflow-hidden bg-[image:var(--gradient-night)] px-5 pb-6 pt-7 text-primary-foreground">
    <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary-glow/25 blur-2xl" />
    <div className="pointer-events-none absolute -bottom-16 left-10 h-32 w-32 rounded-full bg-primary/40 blur-2xl" />
    <div className="relative flex items-center gap-4">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.4rem] bg-primary-foreground/10 ring-1 ring-primary-foreground/20 backdrop-blur">
        <Icon className="h-8 w-8 text-primary-glow" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-heading uppercase tracking-[0.18em] text-[hsl(var(--highlight))]">{kicker}</p>
        <DialogTitle className="mt-1 text-[22px] leading-tight text-primary-foreground">{title}</DialogTitle>
        {subtitle && <p className="mt-1 text-[12px] text-primary-foreground/75">{subtitle}</p>}
      </div>
    </div>
    {children && <div className="relative mt-5">{children}</div>}
  </div>
);

export default SheetHero;
