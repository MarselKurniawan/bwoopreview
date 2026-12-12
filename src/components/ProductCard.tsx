import { useEffect, useState } from "react";
import { Clock, ArrowUpRight, ShoppingBag } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { formatCurrency, Product } from "@/lib/database";
import { DeviceMobileCamera, BatteryVerticalFull, Headphones, SpeakerHifi } from "@phosphor-icons/react";

interface ProductCardProps { product: Product; onViewDetail: (product: Product) => void; onInvest: (product: Product) => void; }
export const isProductOnPromotion = (product: Pick<Product, "promo_price" | "promo_daily_income" | "promo_validity">) =>
  product.promo_price != null || product.promo_daily_income != null || product.promo_validity != null;
const Countdown = ({ promo }: { promo: boolean }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const end = new Date(now); end.setHours(24, 0, 0, 0);
  const left = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const f = (n: number) => String(n).padStart(2, "0");
  return <div data-promo={promo} className={`relative z-10 my-4 flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs sm:text-sm ${promo ? "bg-destructive text-destructive-foreground" : "bg-secondary text-primary"}`}><Clock className="h-4 w-4 shrink-0" /><span>Sisa Wkt. Sewa / <span className="font-mono tabular-nums">{f(Math.floor(left / 3600))}:{f(Math.floor(left % 3600 / 60))}:{f(left % 60)}</span></span></div>;
};
const ProductCard = ({ product, onViewDetail, onInvest }: ProductCardProps) => {
  const price = product.promo_price ?? product.price;
  const daily = product.promo_daily_income ?? product.daily_income;
  const validity = product.promo_validity ?? product.validity;
  const promo = isProductOnPromotion(product);
  const category = (product.category ?? '').toLowerCase().replace(/[\s_-]/g, '');
  const Icon = category === 'powerbank' ? BatteryVerticalFull : category === 'earbuds' ? Headphones : category === 'speaker' ? SpeakerHifi : DeviceMobileCamera;
  const isKontrak = product.category === "vip" || (product.vip_level ?? 0) > 0;
  const image = (small = false) => product.image ? <img src={product.image} alt={small ? "" : product.name} className="h-full w-full object-contain" /> : <Icon weight="duotone" className={small ? "h-8 w-8 text-primary" : "h-28 w-28 text-primary/50"} />;
  return <article aria-label={product.name} className="relative isolate overflow-hidden rounded-[1.75rem] border border-primary/10 bg-card p-4 shadow-card sm:p-5">
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-5 right-4 -z-10 w-[38%] opacity-30 sm:opacity-45">{image()}</div>
    <div className="flex min-h-14 items-start gap-3">
      <button onClick={() => onViewDetail(product)} aria-label={`Lihat ${product.name}`} className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary/60 p-1">{image(true)}</button>
      <div className="min-w-0 flex-1"><h3 className="font-heading text-base leading-snug text-foreground sm:text-lg">{product.name}</h3><div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px]"><span className="rounded-full bg-secondary px-2 py-1 font-semibold text-primary">{isKontrak ? `VIP ${product.vip_level ?? 1}` : "Harian"}</span><span className="rounded-full bg-muted px-2 py-1 text-muted-foreground">{price > 0 ? ((daily / price) * 100).toFixed(2) : "0"}%/hari</span>{promo && <span className="rounded-full bg-destructive px-2 py-1 font-semibold text-destructive-foreground">PROMO</span>}</div></div>
    </div>
    <Countdown promo={promo} />
    <div className="grid grid-cols-[1.35fr_1fr] border-t border-border pt-4">
      <div className="min-w-0 pr-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Investasi</p><p className="mt-1 break-words text-xl font-semibold text-primary sm:text-2xl">{formatCurrency(price)}</p>{product.promo_price != null && <p className="text-[10px] text-muted-foreground line-through">{formatCurrency(product.price)}</p>}</div>
      <div className="border-l border-border pl-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Durasi</p><p className="mt-1 text-lg font-semibold text-foreground">{validity} hari</p></div>
    </div>
    <p className="relative mt-2 text-[11px] text-muted-foreground">{formatCurrency(daily)}/hari · Stok {product.stock == null ? "tak terbatas" : `${product.stock} unit`}</p>
    <div className="relative mt-4 flex gap-2"><Button variant="secondary" onClick={() => onViewDetail(product)} className="h-11 min-w-0 flex-1 rounded-xl text-xs text-primary">Lihat detail<ArrowUpRight className="ml-1.5 h-4 w-4" /></Button><Button onClick={() => onInvest(product)} className="h-11 shrink-0 rounded-xl px-5 text-xs"><ShoppingBag className="mr-1.5 h-4 w-4" />BELI</Button></div>
  </article>;
};
export default ProductCard;
