import { DeviceMobileCamera, BatteryVerticalFull, Headphones, SpeakerHifi } from "@phosphor-icons/react";
import { formatRupiahInput, parseRupiahInput, rupiahDigits } from "@/lib/rupiahInput";
import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { useToast } from "@/hooks/use-toast";
import {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  formatCurrency,
  Product,
} from "@/lib/database";
import { supabase } from "@/integrations/supabase/client";
import { useVipTitles } from "@/hooks/useVipTitles";
import { Package, Plus, Edit, Trash2, ArrowLeft, TrendingUp, DollarSign, Upload, Image, Loader2 } from "@/lib/icons";
import { Link } from "react-router-dom";

const categories = [
  { id: "smartwatch", label: "Smart Watch", icon: DeviceMobileCamera, tone: "sky" },
  { id: "powerbank", label: "Powerbank", icon: BatteryVerticalFull, tone: "emerald" },
  { id: "earbuds", label: "Earbuds", icon: Headphones, tone: "amber" },
  { id: "speaker", label: "Speaker", icon: SpeakerHifi, tone: "violet" },
];
const AdminProducts = () => {
  const { toast } = useToast();
  const { titleFor, levels: vipLevels } = useVipTitles();
  const [products, setProducts] = useState<Product[]>([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    price: "",
    daily_income: "",
    validity: "",
    vip_level: "0",
    image: "",
    description: "",
    category: "smartwatch",
    promo_price: "",
    promo_daily_income: "",
    promo_validity: "",
    max_per_user: "1",
    stock: "",
    profit_mode: "daily",
  });
  
  
  const [isUploading, setIsUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    const data = await getAllProducts();
    setProducts(data);
  };

  const calculateTotalIncome = (dailyIncome: number, validity: number) => dailyIncome * validity;

  const resetForm = () => {
    setFormData({ name: "", price: "", daily_income: "", validity: "", vip_level: "0", image: "", description: "", category: "smartwatch", promo_price: "", promo_daily_income: "", promo_validity: "", max_per_user: "1", stock: "", profit_mode: "daily" });
  };

  const openCreateDialog = () => {
    setIsCreating(true);
    resetForm();
    setSelectedProduct(null);


    setPreviewImage("");
    setEditDialogOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setIsCreating(false);
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      price: product.price.toString(),
      daily_income: product.daily_income.toString(),
      validity: product.validity.toString(),
      vip_level: product.vip_level.toString(),
      image: product.image || "",
      description: product.description || "",
      category: product.category || "reguler",
      promo_price: product.promo_price?.toString() || "",
      promo_daily_income: product.promo_daily_income?.toString() || "",
      promo_validity: product.promo_validity?.toString() || "",
      max_per_user: product.max_per_user == null ? "0" : product.max_per_user.toString(),
      stock: (product as any).stock == null ? "" : String((product as any).stock),
      profit_mode: (product as any).profit_mode === 'locked' ? 'locked' : 'daily',
    });
    
    setPreviewImage(product.image || "");
    setEditDialogOpen(true);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({ title: "Format File Tidak Didukung", description: "Hanya file gambar yang diperbolehkan", variant: "destructive" });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Ukuran File Terlalu Besar", description: "Ukuran file maksimal 5MB", variant: "destructive" });
      return;
    }

    setIsUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `products/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);

      setFormData({ ...formData, image: publicUrl });
      setPreviewImage(publicUrl);
      
      toast({ title: "Upload Berhasil", description: "Gambar berhasil diupload" });
    } catch (error) {
      console.error('Upload error:', error);
      toast({ title: "Gagal Upload Gambar", description: "Terjadi kesalahan saat upload gambar. Coba lagi.", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleUrlChange = (url: string) => {
    setFormData({ ...formData, image: url });
    setPreviewImage(url);
  };

  const openDeleteDialog = (product: Product) => {
    setSelectedProduct(product);
    setDeleteDialogOpen(true);
  };

  const handleSave = async () => {
    const price = parseRupiahInput(formData.price);
    const daily_income = parseRupiahInput(formData.daily_income);
    const validity = parseInt(formData.validity);

    if (!formData.name || formData.price.trim() === "" || formData.daily_income.trim() === "" || isNaN(validity)) {
      toast({ title: "Data Produk Belum Lengkap", description: "Mohon isi semua field dengan benar", variant: "destructive" });
      return;
    }

    const maxPerUserNum = parseInt(formData.max_per_user);
    const productData = {
      name: formData.name,
      price,
      daily_income,
      validity,
      total_income: calculateTotalIncome(daily_income, validity),
      vip_level: parseInt(formData.vip_level),
      image: formData.image || "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&h=300&fit=crop",
      description: formData.description || "Investasi dengan return menarik",
      is_active: true,
      category: formData.category,
      promo_price: formData.promo_price ? parseRupiahInput(formData.promo_price) : null,
      promo_daily_income: formData.promo_daily_income ? parseRupiahInput(formData.promo_daily_income) : null,
      promo_validity: formData.promo_validity ? parseInt(formData.promo_validity) : null,
      max_per_user: isNaN(maxPerUserNum) || maxPerUserNum <= 0 ? null : maxPerUserNum,
      stock: formData.stock.trim() === "" ? null : Math.max(0, parseInt(formData.stock) || 0),
      profit_mode: formData.profit_mode === 'locked' ? 'locked' : 'daily',
    } as any;

    if (isCreating) {
      const result = await createProduct(productData);
      if (result) {
        toast({ title: "Produk Ditambahkan", description: `${productData.name} berhasil ditambahkan` });
      }
    } else if (selectedProduct) {
      await updateProduct(selectedProduct.id, productData);
      toast({ title: "Produk Diperbarui", description: `${productData.name} berhasil diperbarui` });
    }

    setEditDialogOpen(false);
    resetForm();
    loadProducts();
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;
    // Hapus permanen. Riwayat investasi member tetap tersimpan (snapshot nama & nominal).
    const ok = await deleteProduct(selectedProduct.id);
    if (!ok) {
      toast({ title: "Gagal Hapus Produk", description: "Tidak dapat menghapus produk", variant: "destructive" });
      return;
    }
    toast({
      title: "Produk Dihapus",
      description: `${selectedProduct.name} dihapus permanen. Riwayat investasi member tetap tersimpan.`,
    });
    setDeleteDialogOpen(false);
    loadProducts();
  };

  const calculatedTotalIncome = parseRupiahInput(formData.daily_income) * parseInt(formData.validity) || 0;

  return (
    <div className="space-y-6 p-4 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/admin"><Button variant="ghost" size="icon" className="h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button></Link>
          <div>
            <div className="flex items-center gap-2"><Package className="w-6 h-6 text-primary" /><h1 className="text-2xl font-heading font-bold text-foreground">Kelola Produk</h1></div>
            <p className="text-sm text-muted-foreground mt-1">Tambah, edit, dan hapus produk investasi</p>
          </div>
        </div>
        <Button onClick={openCreateDialog} className="neon-pulse"><Plus className="w-4 h-4 mr-2" />Tambah</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="shadow-card"><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><Package className="w-4 h-4 text-primary" /><p className="text-xs text-muted-foreground">Total Produk</p></div><p className="text-2xl font-bold">{products.length}</p></CardContent></Card>
        <Card className="shadow-card"><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><TrendingUp className="w-4 h-4 text-success" /><p className="text-xs text-muted-foreground">Aktif</p></div><p className="text-2xl font-bold">{products.filter((p) => p.is_active).length}</p></CardContent></Card>
        <Card className="shadow-card"><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><DollarSign className="w-4 h-4 text-accent" /><p className="text-xs text-muted-foreground">Harian</p></div><p className="text-2xl font-bold">{products.filter((p) => (p as any).profit_mode !== 'locked').length}</p></CardContent></Card>
        <Card className="shadow-card"><CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><TrendingUp className="w-4 h-4 text-vip-gold" /><p className="text-xs text-muted-foreground">Terkunci</p></div><p className="text-2xl font-bold">{products.filter((p) => (p as any).profit_mode === 'locked').length}</p></CardContent></Card>
      </div>

      {/* Products List */}
      <div className="space-y-3">
        {products.map((product) => (
          <Card key={product.id} className="shadow-card overflow-hidden">
            <CardContent className="p-0">
              <div className="flex gap-4">
                <div className="w-24 h-24 flex-shrink-0">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 py-3 pr-3">
                  <div className="flex items-start justify-between mb-2">
                    <div><h3 className="font-semibold text-foreground">{product.name}</h3><p className="text-xs text-muted-foreground">{product.description}</p></div>
                     <Badge variant="vip" className="text-xs">{titleFor(product.vip_level)}</Badge>
                     <Badge variant="outline" className="ml-1 text-[10px]">{categories.find(c => c.id === product.category)?.label ?? product.category}</Badge>
                    <Badge className={`text-[10px] ml-1 ${(product as any).profit_mode === 'locked' ? 'bg-primary/15 text-primary border border-primary/40' : 'bg-blue-500/20 text-blue-600 border border-blue-500/40'}`}>
                      {(product as any).profit_mode === 'locked' ? '🔒 Terkunci' : '💰 Harian'}
                     </Badge>
                     <Badge className={`text-[10px] ml-1 ${product.is_active ? 'bg-blue-500/15 text-blue-600 border border-blue-500/40' : 'bg-destructive/15 text-destructive border border-destructive/40'}`}>
                       {product.is_active ? '🟢 Dibuka' : '🔴 Tertutup'}
                     </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs mb-2">
                    <div><p className="text-muted-foreground">Harga</p><p className="font-semibold text-primary">{formatCurrency(product.price)}</p></div>
                    <div><p className="text-muted-foreground">Harian</p><p className="font-semibold text-success">{formatCurrency(product.daily_income)}</p></div>
                    <div><p className="text-muted-foreground">Total</p><p className="font-semibold text-accent">{formatCurrency(product.total_income)}</p></div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant={product.is_active ? "outline" : "default"}
                      size="sm"
                      onClick={async () => {
                        await updateProduct(product.id, { is_active: !product.is_active });
                        toast({
                          title: product.is_active ? "Produk Ditutup" : "Produk Dibuka",
                          description: `${product.name} ${product.is_active ? 'disembunyikan dari member' : 'sekarang tampil di halaman produk'}.`,
                        });
                        loadProducts();
                      }}
                    >
                      {product.is_active ? "Tutup" : "Buka"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openEditDialog(product)}><Edit className="w-3 h-3 mr-1" />Edit</Button>
                    <Button variant="destructive" size="sm" onClick={() => openDeleteDialog(product)}><Trash2 className="w-3 h-3 mr-1" />Hapus</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit/Create Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="modal-shell max-w-lg max-h-[90dvh] gap-0 overflow-y-auto p-0">
          <DialogHeader className="modal-heading border-b border-border !space-y-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Package className="h-6 w-6" /></span>
            <DialogTitle className="text-xl">{isCreating ? "Produk baru, pilihan baru." : "Perbarui produk."}</DialogTitle>
            <DialogDescription className="text-xs">Pilih kategori katalog, lalu atur detail dan penghasilannya.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5 px-5 py-5">
            <section><h3 className="mb-3 text-xs font-semibold">Kategori produk</h3><div className="grid grid-cols-2 gap-2">
              {categories.map(category => <button type="button" key={category.id} data-tone={category.tone} aria-pressed={formData.category === category.id} onClick={() => setFormData({ ...formData, category: category.id })} className="catalog-tab flex items-center gap-2 rounded-xl border p-3 text-left text-xs"><category.icon weight="fill" className="h-6 w-6" />{category.label}</button>)}
            </div>{!categories.some(c => c.id === formData.category) && <p className="mt-2 text-[10px] text-muted-foreground">Kategori lama: {formData.category}. Pilih kategori baru untuk memindahkan produk ke katalog.</p>}</section>
            <h3 className="border-t border-border pt-4 text-xs font-semibold text-primary">Detail & penghasilan</h3>
            <div className="space-y-2"><Label>Nama Produk *</Label><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="BWOO Smart Watch Pro" /></div>
            <div className="space-y-2"><Label>Harga Investasi (IDR) *</Label><Input type="text" inputMode="numeric" autoComplete="off" value={formatRupiahInput(formData.price)} onChange={(e) => setFormData({ ...formData, price: rupiahDigits(e.target.value) })} placeholder="500000" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Penghasilan Harian *</Label><Input type="text" inputMode="numeric" autoComplete="off" value={formatRupiahInput(formData.daily_income)} onChange={(e) => setFormData({ ...formData, daily_income: rupiahDigits(e.target.value) })} placeholder="55000" /></div>
              <div className="space-y-2"><Label>Masa Berlaku (Hari) *</Label><Input type="number" value={formData.validity} onChange={(e) => setFormData({ ...formData, validity: e.target.value })} placeholder="20" /></div>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 border border-border/50">
              <div className="flex items-center justify-between"><div className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-success" /><span className="text-sm text-muted-foreground">Total Penghasilan (otomatis)</span></div><span className="font-bold text-success">{formatCurrency(calculatedTotalIncome)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Level VIP</Label><Select value={formData.vip_level} onValueChange={(value) => setFormData({ ...formData, vip_level: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(vipLevels.length ? vipLevels : [0,1,2,3,4,5]).map((level) => <SelectItem key={level} value={level.toString()}>{titleFor(level)}</SelectItem>)}</SelectContent></Select></div>

            </div>
            <div className="space-y-2">
              <Label>Mode Profit</Label>
              <Select value={formData.profit_mode} onValueChange={(value) => setFormData({ ...formData, profit_mode: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">💰 Harian — profit masuk saldo tiap 24 jam</SelectItem>
                  <SelectItem value="locked">🔒 Terkunci — payout total di akhir kontrak</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                Locked: user tidak dapat profit harian. Semua profit dikumpulkan dan cair sekaligus saat kontrak selesai.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Maks. Pembelian per User</Label>
              <Input
                type="number"
                min={0}
                value={formData.max_per_user}
                onChange={(e) => setFormData({ ...formData, max_per_user: e.target.value })}
                placeholder="1"
              />
              <p className="text-[10px] text-muted-foreground">Isi 0 atau kosongkan untuk tanpa batas. Default: 1 (setiap user hanya bisa beli 1 unit produk ini).</p>
            </div>
            <div className="space-y-2">
              <Label>Stok Produk</Label>
              <Input
                type="number"
                min={0}
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                placeholder="Kosongkan = tak terbatas"
              />
              <p className="text-[10px] text-muted-foreground">Kosongkan untuk stok tak terbatas. Isi 0 untuk menonaktifkan pembelian (habis).</p>
            </div>
            
            {/* Promo Fields */}
            <div className="space-y-3 bg-muted/30 rounded-lg p-3 border border-dashed border-border">
              <Label className="text-sm font-medium flex items-center gap-1.5">🏷️ Harga Promo <span className="text-xs text-muted-foreground font-normal">(Opsional)</span></Label>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Harga Promo</Label>
                  <Input type="text" inputMode="numeric" autoComplete="off" value={formatRupiahInput(formData.promo_price)} onChange={(e) => setFormData({ ...formData, promo_price: rupiahDigits(e.target.value) })} placeholder="Kosongkan" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Harian Promo</Label>
                  <Input type="text" inputMode="numeric" autoComplete="off" value={formatRupiahInput(formData.promo_daily_income)} onChange={(e) => setFormData({ ...formData, promo_daily_income: rupiahDigits(e.target.value) })} placeholder="Kosongkan" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Durasi Promo</Label>
                  <Input type="number" value={formData.promo_validity} onChange={(e) => setFormData({ ...formData, promo_validity: e.target.value })} placeholder="Kosongkan" />
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">Kosongkan field yang tidak ingin di-promo. Harga asli akan ditampilkan dengan garis coret.</p>
            </div>
            
            {/* Image Upload Section */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Image className="w-4 h-4" />
                Gambar Produk
              </Label>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                className="w-full h-20 border-dashed flex flex-col gap-2"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="text-xs text-muted-foreground">Mengupload...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Klik untuk upload gambar (Max 5MB)</span>
                  </>
                )}
              </Button>

              {/* Image Preview */}
              {previewImage && (
                <div className="relative mt-2">
                  <p className="text-xs text-muted-foreground mb-2">Preview:</p>
                  <div className="w-full h-32 rounded-lg overflow-hidden border border-border">
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={() => setPreviewImage("")}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-2"><Label>Deskripsi</Label><Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Deskripsi produk..." className="min-h-[80px]" /></div>
          </div>
          <DialogFooter className="modal-footer"><Button variant="outline" onClick={() => setEditDialogOpen(false)}>Batal</Button><Button onClick={handleSave}>{isCreating ? "Tambah Produk" : "Simpan"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Hapus Produk?</DialogTitle><DialogDescription>Apakah Anda yakin ingin menghapus "{selectedProduct?.name}"? Tindakan ini tidak dapat dibatalkan.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Batal</Button><Button variant="destructive" onClick={handleDelete}>Hapus</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminProducts;
