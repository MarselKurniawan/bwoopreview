import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Lock, Zap, Percent, Calendar, Users2, ShoppingCart } from "lucide-react";
import { formatCurrency, Product } from "@/lib/database";

interface ProductCardProps {
  product: Product;
  onViewDetail: (product: Product) => void;
  onInvest: (product: Product) => void;
}

const Countdown = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const end = new Date(now); end.setHours(24, 0, 0, 0);
  const left = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const f = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl bg-destructive text-destructive-foreground shadow-card">
      <Clock className="h-4 w-4" />
      <span className="font-heading text-[14px]">Sisa Wkt. Sewa / <span className="tabular-nums">{f(Math.floor(left / 3600))}:{f(Math.floor(left % 3600 / 60))}:{f(left % 60)}</span></span>
    </div>
  );
};

const ProductCard = ({ product, onViewDetail, onInvest }: ProductCardProps) => {
  const hasPromoPrice = product.promo_price != null;
  const hasPromoDaily = product.promo_daily_income != null;
  const hasPromoValidity = product.promo_validity != null;

  const price = hasPromoPrice ? product.promo_price! : product.price;
  const daily = hasPromoDaily ? product.promo_daily_income! : product.daily_income;
  const validity = hasPromoValidity ? product.promo_validity! : product.validity;
  const dailyPct = price > 0 ? ((daily / price) * 100).toFixed(2) : "0";
  const isKontrak = product.category === "vip" || (product.vip_level ?? 0) > 0;

  return (
    <article className="relative rounded-3xl bg-card shadow-card overflow-hidden">
      <img src={product.image} alt="" aria-hidden className="absolute right-0 top-0 h-full w-[45%] object-cover opacity-90 [mask-image:linear-gradient(to_left,black_40%,transparent)]" />
      <div className="relative p-3.5">
        <div className="flex items-center gap-3">
          <button onClick={() => onViewDetail(product)} className="w-12 h-12 rounded-2xl overflow-hidden bg-secondary shrink-0">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          </button>
          <div className="min-w-0">
            <h3 className="font-heading text-[16px] text-foreground leading-tight truncate max-w-[55vw]">{product.name}</h3>
            <div className="flex gap-1 mt-1">
              <span className="px-2 py-0.5 rounded-md bg-secondary text-primary text-[9px] flex items-center gap-0.5">
                {isKontrak ? <Lock className="w-2.5 h-2.5" /> : <Zap className="w-2.5 h-2.5" />}{isKontrak ? `VIP ${product.vip_level ?? 1}` : "Harian"}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-[9px]">{dailyPct}%/hari</span>
              {hasPromoPrice && <span className="px-2 py-0.5 rounded-md bg-destructive text-destructive-foreground text-[9px]">PROMO</span>}
            </div>
          </div>
        </div>

        <Countdown />

        <div className="mt-3 pt-3 border-t border-border grid grid-cols-[1fr_auto] gap-3 max-w-[70%]">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">Investasi</p>
            {hasPromoPrice && <p className="text-[10px] text-muted-foreground line-through">{formatCurrency(product.price)}</p>}
            <p className="font-heading text-[18px] text-primary break-all leading-tight">{formatCurrency(price)}</p>
          </div>
          <div className="border-l border-border pl-3">
            <p className="text-[9px] uppercase tracking-wider text-muted-foreground">Durasi</p>
            <p className="font-heading text-[15px] text-foreground leading-tight">{validity} hari</p>
          </div>
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground max-w-[70%]">
          {formatCurrency(daily)}/hari · Stok {(product as any).stock == null ? "tak terbatas" : `${(product as any).stock} unit`}
        </p>

        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
          <button onClick={() => onViewDetail(product)} className="h-9 rounded-xl bg-secondary/90 backdrop-blur text-primary text-[12px] font-heading">Lihat detail →</button>
          <Button onClick={() => onInvest(product)} className="h-9 px-4 rounded-xl text-[12px] font-heading">
            <ShoppingCart className="w-3.5 h-3.5" /> Beli
          </Button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
