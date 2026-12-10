import LiveClock from "@/components/LiveClock";
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Search, ChevronRight, Lock, SlidersHorizontal, Check, Zap, ArrowDownWideNarrow, ArrowUpWideNarrow, PackageOpen } from "@/lib/icons";
import { Watch, BatteryCharging, Earbuds, Speaker } from "@/lib/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { getCatalogProducts, formatCurrency, Product } from "@/lib/database";
import InvestDialog from "@/components/InvestDialog";
import ProductDetailDialog from "@/components/ProductDetailDialog";
import ProductCard from "@/components/ProductCard";
import { useVipTitles } from "@/hooks/useVipTitles";
import { cn } from "@/lib/utils";
import RechargeDialog from "@/components/RechargeDialog";

const ProductPage = () => {
  const { profile, refreshProfile } = useAuth();
  const { titleFor } = useVipTitles();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [investOpen, setInvestOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("smartwatch");
  const [priceSort, setPriceSort] = useState<"none" | "asc" | "desc">("none");
  const [validitySort, setValiditySort] = useState<"none" | "asc" | "desc">("none");
  const [vipFilter, setVipFilter] = useState<"all" | "available" | "locked">("all");
  const [query, setQuery] = useState("");
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [vipLevelFilter, setVipLevelFilter] = useState<number | "all">("all");

  const loadData = async () => {
    const productsData = await getCatalogProducts();
    setProducts(productsData);
    await refreshProfile();
  };

  useEffect(() => { loadData(); }, []);

  const userVipLevel = profile?.vip_level || 0;
  const getPrice = (p: Product) => p.promo_price ?? p.price;
  const getValidity = (p: Product) => p.promo_validity ?? p.validity;
  const isKontrak = (p: Product) => p.category === "vip" || (p.vip_level ?? 0) > 0;

  let filteredProducts = products.filter((p) => (p.category ?? "").toLowerCase().replace(/[\s_-]/g, "") === activeCategory);

  if (query.trim()) { const q = query.trim().toLowerCase(); filteredProducts = filteredProducts.filter(p => p.name.toLowerCase().includes(q) || String(getPrice(p)).includes(q)); }
  if (vipLevelFilter !== "all") filteredProducts = filteredProducts.filter(p => p.vip_level === vipLevelFilter);

  if (priceSort !== "none") {
    filteredProducts = [...filteredProducts].sort((a, b) =>
      priceSort === "asc" ? getPrice(a) - getPrice(b) : getPrice(b) - getPrice(a)
    );
  }
  if (validitySort !== "none") {
    filteredProducts = [...filteredProducts].sort((a, b) =>
      validitySort === "asc" ? getValidity(a) - getValidity(b) : getValidity(b) - getValidity(a)
    );
  }

  const activeProducts = filteredProducts.filter(p => p.is_active !== false);
  const comingSoonProducts = filteredProducts.filter(p => p.is_active === false);
  let availableProducts = activeProducts.filter(p => p.vip_level <= userVipLevel);
  let lockedProducts = activeProducts.filter(p => p.vip_level > userVipLevel);
  if (vipFilter === "available") { lockedProducts = []; }
  if (vipFilter === "locked") { availableProducts = []; }

  const handleViewDetail = (product: Product) => { setSelectedProduct(product); setDetailOpen(true); };
  const handleInvest = (product: Product) => { setSelectedProduct(product); setInvestOpen(true); };
  const handleInvestFromDetail = () => {
    if (selectedProduct) { setDetailOpen(false); setTimeout(() => setInvestOpen(true), 200); }
  };

  const tabs = [
    { id: "smartwatch", label: "Smart Watch", icon: Watch },
    { id: "powerbank", label: "Powerbank", icon: BatteryCharging },
    { id: "earbuds", label: "Earbuds", icon: Earbuds },
    { id: "speaker", label: "Speaker", icon: Speaker },
  ];

  const activeFiltersCount =
    (priceSort !== "none" ? 1 : 0) + (validitySort !== "none" ? 1 : 0) +
    (vipFilter !== "all" ? 1 : 0) + (vipLevelFilter !== "all" ? 1 : 0);

  return (
    <div className="pb-8">
      {/* HERO strip */}
      <div className="px-4 pt-4">
        <h1 className="font-heading text-[28px] leading-tight text-foreground">Produk</h1>
        <p className="text-[13px] text-muted-foreground">Jelajahi pilihan produk investasi.</p>
        <LiveClock className="mt-2 !bg-card text-primary shadow-card" />
      </div>

      {/* Search */}
      <div className="px-4 mt-3">
        <label className="flex h-14 items-center gap-2 rounded-full border border-border bg-card p-1.5 pr-4 shadow-card focus-within:border-primary/50">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            <Search className="h-5 w-5" />
          </span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari model atau harga produk" className="flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground" aria-label="Cari model atau harga produk" />
        </label>
      </div>

      {/* Catalog header + chips */}
      <div className="px-4 mt-4 flex items-center justify-between">
        <h2 className="font-heading text-[18px] text-foreground">Katalog</h2>
        <button onClick={() => setRechargeOpen(true)} className="h-9 px-3 rounded-xl bg-secondary text-primary text-[12px] font-heading flex items-center gap-1">Tambah saldo <ChevronRight className="h-3.5 w-3.5" /></button>
      </div>
      <div className="px-4 pt-2 pb-1">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex gap-2 overflow-x-auto no-scrollbar py-1">
            {tabs.map(t => {
              const active = activeCategory === t.id;
              return (
                <button key={t.id} onClick={() => setActiveCategory(t.id)} aria-pressed={active}
                  className={cn("shrink-0 flex items-center gap-1.5 h-11 px-5 rounded-full border text-[12px] font-heading transition-all",
                    active ? "border-primary bg-hero text-primary-foreground shadow-glow" : "border-border bg-card/90 text-foreground shadow-card hover:border-primary/40 hover:text-primary")}>
                  <t.icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Filter dan urutkan produk" className="relative w-11 h-11 shrink-0 rounded-full border border-border bg-card shadow-card flex items-center justify-center text-foreground hover:border-primary/40 outline-none">
              <SlidersHorizontal className="w-4 h-4" />
              {activeFiltersCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="text-xs w-52">
              <DropdownMenuLabel className="text-[10px] text-muted-foreground">Urutkan Harga</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setPriceSort("none")}>
                {priceSort === "none" && <Check className="w-3 h-3 mr-1" />} Default
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPriceSort("asc")}>
                <ArrowUpWideNarrow className="w-3 h-3 mr-1" /> Termurah
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPriceSort("desc")}>
                <ArrowDownWideNarrow className="w-3 h-3 mr-1" /> Termahal
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] text-muted-foreground">Urutkan Periode</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setValiditySort("none")}>Default</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setValiditySort("asc")}>Tersingkat</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setValiditySort("desc")}>Terlama</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] text-muted-foreground">Status</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setVipFilter("all")}>Semua</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setVipFilter("available")}>Tersedia</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setVipFilter("locked")}>Terkunci</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

      </div>


      {/* Product list */}
      <div className="px-4 mt-3 space-y-2.5">
        {availableProducts.map((product) => (
          <ProductCard key={product.id} product={product} onViewDetail={handleViewDetail} onInvest={handleInvest} />
        ))}
      </div>

      {availableProducts.length === 0 && lockedProducts.length === 0 && comingSoonProducts.length === 0 && (
        <div className="text-center py-12 text-muted-foreground text-xs">Tidak ada produk dalam kategori ini</div>
      )}

      {lockedProducts.length > 0 && (
        <div className="px-4 mt-3 space-y-2.5">
          {lockedProducts.map((product) => {
            const displayPrice = product.promo_price ?? product.price;
            return (
              <Card key={product.id} className="opacity-70 relative overflow-hidden border-border">
                <div className="absolute inset-0 bg-card/60 backdrop-blur-sm z-10 flex items-center justify-center">
                  <div className="text-center">
                    <Lock className="w-5 h-5 text-primary mx-auto mb-1" />
                    <p className="text-[10px] text-primary font-semibold">Buka kunci {titleFor(product.vip_level)}</p>
                  </div>
                </div>
                <CardContent className="p-3">
                  <div className="flex gap-3">
                    <div className="w-24 h-24 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover grayscale" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{product.name}</p>
                      <p className="text-xs text-primary/60 mt-1">{formatCurrency(displayPrice)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {comingSoonProducts.length > 0 && (
        <div className="px-4 mt-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-px flex-1 bg-border" />
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary/70">Segera Dibuka</p>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="space-y-2.5">
            {comingSoonProducts.map((product) => {
              const displayPrice = product.promo_price ?? product.price;
              return (
                <Card key={product.id} className="relative overflow-hidden border-border rounded-2xl">
                  <div className="absolute inset-0 bg-gradient-to-br from-card/90 via-card/80 to-secondary/70 z-10 flex items-center justify-center">
                    <div className="text-center px-3">
                      <div className="w-10 h-10 mx-auto rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center shadow-md shadow-primary/30 mb-1.5">
                        <PackageOpen className="w-5 h-5 text-primary-foreground" />
                      </div>
                      <p className="text-[11px] text-primary font-bold">Produk masih terkunci</p>
                      <p className="text-[9px] text-muted-foreground mt-0.5">Akan dibuka secara bertahap</p>
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <div className="flex gap-3">
                      <div className="w-24 h-24 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover grayscale" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{product.name}</p>
                        <p className="text-xs text-primary/60 mt-1">{formatCurrency(displayPrice)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <ProductDetailDialog open={detailOpen} onOpenChange={setDetailOpen} product={selectedProduct} userName={profile?.name} onInvest={handleInvestFromDetail} />
      <RechargeDialog open={rechargeOpen} onOpenChange={setRechargeOpen} onSuccess={loadData} />
      <InvestDialog open={investOpen} onOpenChange={setInvestOpen} product={selectedProduct} balance={profile?.balance || 0} onSuccess={loadData} />
    </div>
  );
};

export default ProductPage;
