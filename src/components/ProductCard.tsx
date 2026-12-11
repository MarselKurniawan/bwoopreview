import { useEffect, useState } from "react";
import { Clock, Lock, ArrowUpRight, ShoppingBag } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { formatCurrency, Product } from "@/lib/database";
import { DeviceMobileCamera, BatteryVerticalFull, Headphones, SpeakerHifi } from "@phosphor-icons/react";

interface ProductCardProps { product: Product; onViewDetail: (product: Product) => void; onInvest: (product: Product) => void; }
const Countdown = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const end = new Date(now); end.setHours(24, 0, 0, 0);
  const left = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const f = (n: number) => String(n).padStart(2, "0");
  return <div className="flex items-center justify-between gap-2 border-t border-border bg-secondary/50 px-4 py-2.5 text-[10px] text-primary"><span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Sisa Wkt. Sewa</span><span className="font-mono font-semibold tabular-nums">{f(Math.floor(left / 3600))}:{f(Math.floor(left % 3600 / 60))}:{f(left % 60)}</span></div>;
};
const ProductCard = ({ product, onViewDetail, onInvest }: ProductCardProps) => {
  const price = product.promo_price ?? product.price;
  const daily = product.promo_daily_income ?? product.daily_income;
  const validity = product.promo_validity ?? product.validity;
  const category = (product.category ?? '').toLowerCase().replace(/[\s_-]/g, '');
  const Icon = category === 'powerbank' ? BatteryVerticalFull : category === 'earbuds' ? Headphones : category === 'speaker' ? SpeakerHifi : DeviceMobileCamera;
  const isKontrak = product.category === "vip" || (product.vip_level ?? 0) > 0;
  return <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
    <div className="flex gap-4 p-4">
      <button onClick={() => onViewDetail(product)} aria-label={`Lihat ${product.name}`} className="relative flex h-32 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary">
        {product.image ? <img src={product.image} alt={product.name} className="h-full w-full object-contain p-2" /> : <Icon weight="fill" className="h-14 w-14 text-primary" />}
        {product.promo_price != null && <span className="absolute left-1.5 top-1.5 rounded-md bg-destructive px-2 py-1 text-[8px] text-destructive-foreground">PROMO</span>}
      </button>
      <div className="min-w-0 flex-1"><span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[9px] text-primary"><Icon weight="fill" className="h-3 w-3" />{isKontrak ? `VIP ${product.vip_level ?? 1}` : "BWOO"}</span><h3 className="mt-2 font-heading text-base leading-snug">{product.name}</h3>{product.promo_price != null && <p className="mt-1 text-[10px] text-muted-foreground line-through">{formatCurrency(product.price)}</p>}<p className="mt-1 break-all font-heading text-xl text-primary">{formatCurrency(price)}</p><p className="mt-2 text-[10px] text-muted-foreground">{validity} hari · Stok {(product as any).stock == null ? "tak terbatas" : `${(product as any).stock} unit`}</p></div>
    </div>
    <div className="mx-4 mb-3 grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-3"><div><p className="text-[9px] text-muted-foreground">Pendapatan harian</p><p className="mt-1 break-all text-xs font-semibold">{formatCurrency(daily)}</p></div><div className="border-l border-border pl-3"><p className="text-[9px] text-muted-foreground">Persentase harian</p><p className="mt-1 text-xs font-semibold">{price > 0 ? ((daily / price) * 100).toFixed(2) : "0"}%</p></div></div>
    <div className="grid grid-cols-2 gap-2 px-4 pb-4"><Button variant="outline" onClick={() => onViewDetail(product)} className="h-10 rounded-xl text-xs">Detail<ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Button><Button onClick={() => onInvest(product)} className="h-10 rounded-xl text-xs"><ShoppingBag className="mr-1 h-3.5 w-3.5" />Beli</Button></div>
    <Countdown />
  </article>;
};
export default ProductCard;
