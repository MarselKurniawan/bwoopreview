import { normalizeCouponCode, generateCouponCode } from "@/lib/couponCode";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import {
  getPendingTransactions,
  getCashflowSummary,

  getAdminTransactionPage,
  getGatewaySummary,
  updateTransactionStatus,
  updateProfile,
  getCoupons,
  createCoupon,
  deleteCoupon,
  formatCurrency,
  getVipSettings,
  updateVipSetting,
  deleteVipSetting,
  defaultVipTitle,
  Profile,
  Transaction,
  Coupon,
  VipSetting,
} from "@/lib/database";
import { userFriendlyError } from "@/lib/utils";
import { refreshVipTitles } from "@/hooks/useVipTitles";
import {
  Users,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle,
  XCircle,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Trash2,
  UserCog,
  Package,
  Ticket,
  Copy,
  Share2,
  Database,
  UserPlus,
    DollarSign,
    Clock,
    Crown,
    Shield,
    RotateCw,
    Megaphone,
    QrCode,
    Scale,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Newspaper,
  } from "@/lib/icons";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import BackupDialog from "@/components/BackupDialog";
import SpinSettingsDialog from "@/components/admin/SpinSettingsDialog";
import LegalityDialog from "@/components/admin/LegalityDialog";
import AnnouncementDialog from "@/components/admin/AnnouncementDialog";
import QrisSettingsDialog from "@/components/admin/QrisSettingsDialog";
import ServiceContactsDialog from "@/components/admin/ServiceContactsDialog";
import GatewayBalanceCard, { type GatewaySettlement } from "@/components/admin/GatewayBalanceCard";
import { isCreditTransaction } from '@/lib/transactionDirection';
import { isSupportedVipLevel, VIP_LEVELS, VIP_MAX_LEVEL } from "@/lib/vipLevels";
import { getSpinRewardDetails } from "@/lib/spinRewardRules";

interface PendingTx extends Transaction {
  userName?: string;
  userEmail?: string;
  userPhone?: string;
}

const Admin = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [dashStats, setDashStats] = useState<{ totalUsers: number; totalBalance: number; totalIncome: number; membersDeposit: number; membersOnly: number } | null>(null);
  const [pendingTransactions, setPendingTransactions] = useState<PendingTx[]>([]);
  const [cashflowSummary, setCashflowSummary] = useState({ depositTotal: 0, depositCount: 0, withdrawTotal: 0, withdrawCount: 0 });

  const [allTransactions, setAllTransactions] = useState<PendingTx[]>([]);
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [backupDialogOpen, setBackupDialogOpen] = useState(false);
  const [vipDialogOpen, setVipDialogOpen] = useState(false);
  const [spinDialogOpen, setSpinDialogOpen] = useState(false);
  const [legalityDialogOpen, setLegalityDialogOpen] = useState(false);
  const [announcementDialogOpen, setAnnouncementDialogOpen] = useState(false);
  const [qrisDialogOpen, setQrisDialogOpen] = useState(false);
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [vipSettings, setVipSettings] = useState<VipSetting[]>([]);
  const [editingVip, setEditingVip] = useState<Array<{ level: number; title: string; members: number; deposit: number; isNew?: boolean }>>([]);
  const [newVipLevel, setNewVipLevel] = useState<string>("");
  const [newVipTitle, setNewVipTitle] = useState<string>("");

  const [txPage, setTxPage] = useState(1);
  const [txType, setTxType] = useState('all');
  const [txTotal, setTxTotal] = useState(0);
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState(false);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [gatewaySummary, setGatewaySummary] = useState<GatewaySettlement | null>(null);
  const [gatewayError, setGatewayError] = useState(false);
  const txPageSize = 50;
  const txPages = Math.max(1, Math.ceil(txTotal / txPageSize));

  const mergeProfiles = (data: Profile[]) => setProfiles(previous =>
    Array.from(new Map([...previous, ...data].map(profile => [profile.user_id, profile])).values())
  );

  useEffect(() => {
    let cancelled = false;
    const loadHistory = async () => {
      setTxLoading(true);
      setTxError(false);
      try {
        const result = await getAdminTransactionPage(txPage, txPageSize, txType);
        const ids = Array.from(new Set(result.rows.map(tx => tx.user_id)));
        let pageProfiles: Profile[] = [];
        if (ids.length) {
          const { data, error } = await supabase.from('profiles').select('*').in('user_id', ids);
          if (error) throw error;
          pageProfiles = (data || []) as Profile[];
        }
        if (cancelled) return;
        mergeProfiles(pageProfiles);
        setAllTransactions(enrichTransactions(result.rows, pageProfiles));
        setTxTotal(result.total);
      } catch {
        if (!cancelled) setTxError(true);
      } finally {
        if (!cancelled) setTxLoading(false);
      }
    };
    void loadHistory();
    return () => { cancelled = true; };
  }, [txPage, txType, historyRevision]);

  const enrichTransactions = (txData: Transaction[], profilesData: Profile[]): PendingTx[] => {
    const byUser = new Map(profilesData.map(p => [p.user_id, p]));
    return txData.map(tx => {
      const profile = byUser.get(tx.user_id);
      return {
        ...tx,
        userName: profile?.name || 'Unknown',
        userEmail: profile?.email || '',
        userPhone: profile?.phone || '',
      };
    });
  };

  const loadData = async () => {
    setHistoryRevision(previous => previous + 1);
    setGatewayError(false);
    void getGatewaySummary().then(setGatewaySummary).catch(() => setGatewayError(true));
    try {
    const [txData, couponData, vipData, cashflowData, statsRes] = await Promise.all([
      getPendingTransactions(),
      getCoupons(),
      getVipSettings(),
      getCashflowSummary(),
      (supabase.rpc as any)('admin_dashboard_stats'),
    ]);
    if (statsRes?.data) setDashStats(statsRes.data);
    // Ambil profil hanya untuk member yang muncul di daftar (bukan semua member).
    const ids = Array.from(new Set(txData.map(t => t.user_id)));
    const profilesData = (await Promise.all(Array.from({ length: Math.ceil(ids.length / 200) }, async (_, index) => {
      const { data, error } = await supabase.from('profiles').select('*').in('user_id', ids.slice(index * 200, index * 200 + 200));
      if (error) throw error;
      return (data || []) as Profile[];
    }))).flat();
    mergeProfiles(profilesData);
    // Deposit otomatis lewat gateway — jangan tampil di daftar pending admin.
    setPendingTransactions(enrichTransactions(
      txData.filter(t => t.type !== 'recharge' && t.type !== 'deposit'),
      profilesData,
    ));
    setCashflowSummary(cashflowData);

    setCoupons(couponData);
    setVipSettings(vipData);
    setEditingVip(
      vipData.length > 0
        ? vipData
          .slice()
          .sort((a, b) => a.vip_level - b.vip_level)
          .map(v => ({ level: v.vip_level, title: v.title ?? '', members: Number(v.required_members || 0), deposit: Number(v.required_deposit || 0) }))
        : VIP_LEVELS.map(level => ({ level, title: defaultVipTitle(level), members: 0, deposit: 0 }))
    );

    } catch {
      toast({ title: 'Data belum berhasil dimuat', description: 'Coba muat ulang panel admin.', variant: 'destructive' });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const [couponForm, setCouponForm] = useState({ code: "", max_uses: "1", reward_min: "100", reward_max: "1000" });

  const generateRandomCode = () => {
    const code = generateCouponCode();
    setCouponForm(prev => ({ ...prev, code }));
  };

  const generateCoupon = async () => {
    const code = normalizeCouponCode(couponForm.code) || generateCouponCode();
    const max_uses = Math.max(1, parseInt(couponForm.max_uses) || 1);
    const reward_min = Math.max(0, parseInt(couponForm.reward_min) || 0);
    const reward_max = Math.max(reward_min, parseInt(couponForm.reward_max) || reward_min);

    const result = await createCoupon(code, { max_uses, reward_min, reward_max });
    if (result) {
      toast({ title: "Kode Kupon Dibuat", description: `${code} · ${max_uses}x · ${formatCurrency(reward_min)}-${formatCurrency(reward_max)}` });
      setCouponForm({ code: "", max_uses: "1", reward_min: "100", reward_max: "1000" });
      loadData();
    } else {
      toast({ title: "Gagal Buat Kode", description: "Kode mungkin sudah ada atau tidak valid", variant: "destructive" });
    }
  };

  const handleSaveVipSettings = async () => {
    setIsLoading('vip');
    let success = true;
    for (const cfg of editingVip) {
      const result = await updateVipSetting(cfg.level, Math.max(0, Math.floor(cfg.members || 0)), Math.max(0, cfg.deposit || 0), cfg.title?.trim() || null);
      if (!result) success = false;
    }
    if (success) {
      const { data: upgraded } = await supabase.rpc('admin_sync_all_vip_levels');
      toast({ title: "Tingkatan VIP Disimpan", description: `Syarat tersimpan. Level ${upgraded ?? 0} member disesuaikan dengan tim aktif.` });
    } else {
      toast({ title: "Gagal Simpan Tingkatan", description: "Beberapa tingkatan tidak dapat disimpan", variant: "destructive" });
    }
    await refreshVipTitles();
    setIsLoading(null);
    loadData();
  };

  const handleAddVipLevel = async () => {
    const lvl = parseInt(newVipLevel);
    if (!isSupportedVipLevel(lvl)) {
      toast({ title: "Level VIP Tidak Valid", description: `Pilih level bulat dari VIP 0 sampai VIP ${VIP_MAX_LEVEL}.`, variant: "destructive" });
      return;
    }
    if (editingVip.some(v => v.level === lvl)) {
      toast({ title: "Level VIP Sudah Ada", description: `Level VIP ${lvl} sudah tersedia`, variant: "destructive" });
      return;
    }
    const title = newVipTitle.trim() || defaultVipTitle(lvl);
    const ok = await updateVipSetting(lvl, 0, 0, title);
    if (ok) {
      toast({ title: "Tingkatan Ditambahkan", description: `${title} (VIP ${lvl})` });
      setNewVipLevel(""); setNewVipTitle("");
      await refreshVipTitles();
      loadData();
    } else {
      toast({ title: "Gagal Tambah Tingkatan", description: "Tidak dapat menambah level VIP", variant: "destructive" });
    }
  };

  const handleDeleteVipLevel = async (level: number) => {
    if (level === 0) {
      toast({ title: "VIP 0 Tidak Bisa Dihapus", description: "Level VIP dasar tidak dapat dihapus", variant: "destructive" });
      return;
    }
    const ok = await deleteVipSetting(level);
    if (ok) {
      toast({ title: "Tingkatan Dihapus", description: `VIP ${level} berhasil dihapus` });
      await refreshVipTitles();
      loadData();
    } else {
      toast({ title: "Gagal Hapus Tingkatan", description: "Tidak dapat menghapus level VIP", variant: "destructive" });
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    await deleteCoupon(id);
    toast({ title: "Kode Dihapus", description: "Kupon berhasil dihapus" });
    loadData();
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Kode Disalin", description: `Kode ${code} disalin ke clipboard` });
  };

  const shareCouponLink = async (code: string) => {
    const url = `${window.location.origin}/?coupon=${encodeURIComponent(code)}`;
    const text = `🎁 Klaim kupon ${code} di BWOO!\n${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Kupon ${code}`, text, url });
        return;
      }
    } catch {}
    await navigator.clipboard.writeText(text);
    toast({ title: "Link Disalin", description: "Tempel ke chat untuk dibagikan" });
  };

  const handleApprove = async (tx: PendingTx) => {
    setIsLoading(tx.id);
    try {
      if (tx.type === 'spin_reward' && getSpinRewardDetails(tx).isPhysical) {
        const { data, error } = await supabase.rpc('admin_claim_physical_prize', { _transaction_id: tx.id });
        if (error) throw error;
        const result = data as { already_claimed?: boolean } | null;
        toast({
          title: result?.already_claimed ? "Hadiah sudah diklaim" : "Klaim fisik diselesaikan",
          description: result?.already_claimed ? "Riwayat ini sudah diselesaikan sebelumnya." : "Status penerimaan hadiah sudah diperbarui untuk member.",
        });
      } else if (tx.type === 'withdraw') {
        // Gateway belum punya API disbursement — transfer dilakukan manual oleh admin.
        const meta = (tx as any).payment_metadata || {};
        await updateTransactionStatus(tx.id, "success");
        toast({
          title: "Penarikan Disetujui",
          description: `Transfer ${formatCurrency(tx.amount)} secara manual ke ${meta.bank_label || meta.bank_code || "rekening"} ${meta.account_number || ""}.`,
        });
      } else if (tx.type === 'recharge' || tx.type === 'deposit') {
        // Deposit QRIS manual: saldo ditambahkan lewat edge function (server-side).
        const { data, error } = await supabase.functions.invoke("gopay-qris-approve", {
          body: { transaction_id: tx.id },
        });
        if (error) throw new Error(error.message);
        if ((data as any)?.error) throw new Error((data as any).error);
        toast({ title: "Deposit Disetujui", description: `Saldo ${formatCurrency(Number((data as any).credited || tx.amount))} sudah ditambahkan.` });
      } else {
        await updateTransactionStatus(tx.id, "success");
        toast({ title: "Transaksi Disetujui", description: "Status berhasil diupdate" });
      }
    } catch (e: any) {
      const friendly = userFriendlyError(e, "Approve Transaksi");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    }
    setIsLoading(null);
    loadData();
  };

  const handleReject = async (tx: PendingTx) => {
    setIsLoading(tx.id);
    await updateTransactionStatus(tx.id, "rejected");
    if (tx.type === 'withdraw') {
      const profile = profiles.find(p => p.user_id === tx.user_id);
      if (profile) {
        // Refund FULL gross (saldo dipotong gross, bukan net). Fallback ke tx.amount utk txn lama.
        const meta = (tx as any).payment_metadata || {};
        const refund = Number(meta.gross_amount ?? tx.amount);
        await updateProfile(tx.user_id, {
          balance: profile.balance + refund
        });
      }
    }
    toast({ title: "Transaksi Ditolak", description: "Balance dikembalikan", variant: "destructive" });
    setIsLoading(null);
    loadData();
  };

  const handleRefundTax = async (tx: PendingTx) => {
    setIsLoading(tx.id);
    try {
      const meta: any = (tx as any).payment_metadata || {};
      const net = Number(tx.amount);
      const gross = Number(meta.gross_amount ?? Math.round(net / 0.9));
      const taxAlreadyRefunded = Number(meta.refunded_tax || 0);
      const missingTax = gross - net - taxAlreadyRefunded;
      if (missingTax <= 0) {
        toast({ title: "Tidak ada pajak tertahan", description: "Pajak sudah dikembalikan sebelumnya." });
        setIsLoading(null);
        return;
      }
      const profile = profiles.find(p => p.user_id === tx.user_id);
      if (!profile) throw new Error("Profil user tidak ditemukan");
      await updateProfile(tx.user_id, { balance: profile.balance + missingTax });
      const newMeta = { ...meta, refunded_tax: taxAlreadyRefunded + missingTax, tax_topup_done: true, tax_topup_at: new Date().toISOString() };
      const { error } = await supabase
        .from("transactions")
        .update({ payment_metadata: newMeta })
        .eq("id", tx.id);
      if (error) throw error;
      toast({ title: "Pajak Dikembalikan", description: `+${formatCurrency(missingTax)} ke saldo ${profile.name}` });
    } catch (e: any) {
      const friendly = userFriendlyError(e, "Refund Pajak");
      toast({ title: friendly.title, description: friendly.description, variant: "destructive" });
    }
    setIsLoading(null);
    loadData();
  };

  const stats = {
    totalUsers: Number(dashStats?.totalUsers ?? 0),
    totalBalance: Number(dashStats?.totalBalance ?? 0),
    pendingCount: pendingTransactions.length,
    totalRecharge: cashflowSummary.depositTotal,
    totalWithdraw: cashflowSummary.withdrawTotal,
    totalIncome: Number(dashStats?.totalIncome ?? 0),
    membersDeposit: Number(dashStats?.membersDeposit ?? 0),
    membersOnly: Number(dashStats?.membersOnly ?? 0),
    netSaldo: cashflowSummary.depositTotal - cashflowSummary.withdrawTotal,
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success": return <Badge className="bg-success/15 text-success border-0 text-[10px] font-medium">Sukses</Badge>;
      case "pending": return <Badge className="bg-secondary/15 text-secondary border-0 text-[10px] font-medium">Pending</Badge>;
      case "rejected": return <Badge className="bg-destructive/15 text-destructive border-0 text-[10px] font-medium">Ditolak</Badge>;
      default: return <Badge variant="outline" className="text-[10px]">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    const map: Record<string, string> = {
      withdraw: "bg-destructive/10 text-destructive",
      recharge: "bg-success/10 text-success",
      income: "bg-primary/10 text-primary",
      invest: "bg-secondary/10 text-secondary",
    };
    return <Badge className={`${map[type] || "bg-muted text-muted-foreground"} border-0 text-[10px] font-medium capitalize`}>{type}</Badge>;
  };

  const StatCard = ({ icon: Icon, label, value, color = "text-foreground" }: { icon: any; label: string; value: string | number; color?: string }) => (
    <Card className="overflow-hidden">
      <CardContent className="p-3">
        <p className="text-[10px] text-muted-foreground mb-1">{label}</p>
        <div className="flex items-center gap-1.5">
          <Icon className={`w-3.5 h-3.5 shrink-0 ${color}`} />
          <p className={`text-[10px] sm:text-xs font-bold ${color} whitespace-nowrap`}>{value}</p>
        </div>
      </CardContent>
    </Card>
  );

  const TransactionTable = ({ data, showActions }: { data: PendingTx[]; showActions?: boolean }) => (
    <div className="rounded-lg border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30">
            <TableHead className="text-[10px] font-semibold w-[140px]">Member</TableHead>
            <TableHead className="text-[10px] font-semibold w-[70px]">Tipe</TableHead>
            <TableHead className="text-[10px] font-semibold text-right w-[110px]">Jumlah</TableHead>
            <TableHead className="text-[10px] font-semibold w-[160px]">Rekening Tujuan</TableHead>
            <TableHead className="text-[10px] font-semibold w-[70px]">Status</TableHead>
            <TableHead className="text-[10px] font-semibold w-[90px]">Tanggal</TableHead>
            {showActions && <TableHead className="text-[10px] font-semibold text-center w-[130px]">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={showActions ? 7 : 6} className="text-center py-8 text-muted-foreground text-xs">
                Tidak ada transaksi
              </TableCell>
            </TableRow>
          ) : (
            data.map((tx) => {
              const meta = (tx as any).payment_metadata || {};
              const isWd = tx.type === "withdraw";
              const isPhysicalClaim = tx.type === "spin_reward" && getSpinRewardDetails(tx).isPhysical;
              const bankLabel = meta.bank_label || meta.bank_code || "-";
              return (
              <TableRow key={tx.id} className="hover:bg-muted/20">
                <TableCell className="py-2">
                  <p className="text-xs font-medium truncate">{tx.userName}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{tx.userPhone || tx.userEmail}</p>
                </TableCell>
                <TableCell className="py-2">{getTypeBadge(tx.type)}</TableCell>
                <TableCell className="py-2 text-right">
                  <span className={`text-xs font-bold break-all ${
                    isCreditTransaction(tx.type) ? "text-success" :
                    tx.type === "withdraw" ? "text-destructive" : "text-foreground"
                  }`}>
                  {isCreditTransaction(tx.type) ? "+" : "-"}{formatCurrency(tx.amount)}
                  </span>
                  {isWd && meta.gross_amount && (
                    <p className="text-[9px] text-muted-foreground">gross {formatCurrency(Number(meta.gross_amount))}</p>
                  )}
                </TableCell>
                <TableCell className="py-2">
                  {isWd ? (
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold truncate">{bankLabel}</p>
                      <p className="text-[10px] text-foreground break-all">{meta.account_number || "-"}</p>
                      <p className="text-[9px] text-muted-foreground truncate">{meta.account_name || "-"}</p>
                    </div>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="py-2">{getStatusBadge(tx.status)}</TableCell>
                <TableCell className="py-2 text-[10px] text-muted-foreground">
                  {new Date(tx.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short" })}
                </TableCell>
                {showActions && (
                  <TableCell className="py-2">
                    {tx.status === "pending" && (tx.type === "recharge" || tx.type === "deposit") && (
                      <p className="text-[10px] text-muted-foreground text-center">Otomatis</p>
                    )}
                    {tx.status === "pending" && isPhysicalClaim && (
                      <Button size="sm" className="h-6 px-2 text-[10px]" onClick={() => handleApprove(tx)} disabled={isLoading === tx.id}>
                        <CheckCircle className="w-3 h-3 mr-0.5" />Klaim
                      </Button>
                    )}
                    {tx.status === "pending" && !isPhysicalClaim && tx.type !== "recharge" && tx.type !== "deposit" && (
                      <div className="flex gap-1 justify-center">
                        <Button size="sm" className="h-6 px-2 text-[10px] bg-success hover:bg-success/90" onClick={() => handleApprove(tx)} disabled={isLoading === tx.id}>
                          <CheckCircle className="w-3 h-3 mr-0.5" />OK
                        </Button>
                        <Button size="sm" variant="destructive" className="h-6 px-2 text-[10px]" onClick={() => handleReject(tx)} disabled={isLoading === tx.id}>
                          <XCircle className="w-3 h-3 mr-0.5" />No
                        </Button>
                      </div>
                    )}

                    {isWd && (tx.status === "failed" || tx.status === "rejected") && !meta.tax_topup_done && (() => {
                      const net = Number(tx.amount);
                      const gross = Number(meta.gross_amount ?? Math.round(net / 0.9));
                      const missing = gross - net - Number(meta.refunded_tax || 0);
                      if (missing <= 0) return null;
                      return (
                        <div className="flex justify-center mt-1">
                          <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => handleRefundTax(tx)} disabled={isLoading === tx.id} title={`Kembalikan pajak ${formatCurrency(missing)}`}>
                            Refund Pajak
                          </Button>
                        </div>
                      );
                    })()}
                  </TableCell>
                )}
              </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="space-y-4 p-4 pt-5 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-heading font-bold text-foreground leading-tight">Dashboard Admin</h1>
            <p className="text-[10px] text-muted-foreground">Kelola member & transaksi</p>
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap justify-end">
          <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => setServiceDialogOpen(true)}>Nomor layanan</Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => void loadData()} title="Muat ulang data" aria-label="Muat ulang data">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setVipDialogOpen(true)} title="VIP Setting">
            <Crown className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setSpinDialogOpen(true)} title="Setting Roda Keberuntungan">
            <RotateCw className="w-3.5 h-3.5" />
          </Button>

          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setQrisDialogOpen(true)} title="Pembayaran QRIS">
            <QrCode className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setAnnouncementDialogOpen(true)} title="Poster Pengumuman">
            <Megaphone className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setLegalityDialogOpen(true)} title="Legalitas">
            <Shield className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setBackupDialogOpen(true)} title="Backup">
            <Database className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCouponDialogOpen(true)} title="Kode Kupon">
            <Ticket className="w-3.5 h-3.5" />
          </Button>
          <Link to="/admin/articles" className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 text-xs text-primary-foreground" aria-label="Kelola artikel"><Newspaper className="h-4 w-4" />Artikel</Link>
          <Link to="/admin/products">
            <Button variant="outline" size="icon" className="h-8 w-8" title="Produk">
              <Package className="w-3.5 h-3.5" />
            </Button>
          </Link>
          <Link to="/admin/users">
            <Button variant="default" size="icon" className="h-8 w-8" title="Users">
              <UserCog className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Cards - 2 sections */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <StatCard icon={Users} label="Total Member" value={stats.totalUsers} color="text-primary" />
        <StatCard icon={UserPlus} label="Daftar Saja" value={stats.membersOnly} color="text-muted-foreground" />
        <StatCard icon={DollarSign} label="Member Deposit" value={stats.membersDeposit} color="text-success" />
        <StatCard icon={Clock} label="Pending TX" value={stats.pendingCount} color="text-accent" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <StatCard icon={Wallet} label="Total Balance" value={formatCurrency(stats.totalBalance)} color="text-foreground" />
        <StatCard icon={TrendingUp} label="Total Income" value={formatCurrency(stats.totalIncome)} color="text-primary" />
        <StatCard icon={ArrowUpRight} label={`Total Deposit (${cashflowSummary.depositCount}x)`} value={formatCurrency(stats.totalRecharge)} color="text-success" />
        <StatCard icon={ArrowDownRight} label={`Total Withdraw (${cashflowSummary.withdrawCount}x)`} value={formatCurrency(stats.totalWithdraw)} color="text-destructive" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <StatCard icon={Scale} label="Saldo Netto (Depo - WD)" value={formatCurrency(stats.netSaldo)} color="text-accent" />
      </div>

      {/* Saldo gateway / settlement */}
      {gatewayError ? <p className="text-xs text-destructive">Saldo gateway gagal dimuat. Coba muat ulang data.</p> : gatewaySummary ? <GatewayBalanceCard summary={gatewaySummary} /> : <p className="text-xs text-muted-foreground">Memuat saldo gateway…</p>}



      {/* Transactions */}
      <Card>
        <Tabs defaultValue="history">
          <CardHeader className="p-4 pb-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Transaksi</CardTitle>
              <TabsList className="h-8">
                <TabsTrigger value="pending" className="text-[10px] h-7 px-3">
                  Pending {pendingTransactions.length > 0 && <Badge className="ml-1.5 h-4 w-4 p-0 flex items-center justify-center text-[9px] bg-accent text-accent-foreground border-0">{pendingTransactions.length}</Badge>}
                </TabsTrigger>
                <TabsTrigger value="history" className="text-[10px] h-7 px-3">Semua</TabsTrigger>
              </TabsList>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <TabsContent value="pending" className="mt-0">
              <TransactionTable data={pendingTransactions} showActions />
            </TabsContent>
            <TabsContent value="history" className="mt-0 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Select value={txType} onValueChange={(value) => { setTxType(value); setTxPage(1); }}>
                    <SelectTrigger className="h-8 w-[150px] text-xs">
                      <SelectValue placeholder="Semua jenis" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua</SelectItem>
                      <SelectItem value="wd_pending">WD Pending</SelectItem>
                      <SelectItem value="wd_success">WD Sukses</SelectItem>
                      <SelectItem value="depo_pending">Depo Pending</SelectItem>
                      <SelectItem value="depo_success">Depo Sukses</SelectItem>
                      <SelectItem value="invest">Beli Produk</SelectItem>
                      <SelectItem value="income">Profit</SelectItem>
                      <SelectItem value="commission">Komisi</SelectItem>
                      <SelectItem value="rabat">Rabat</SelectItem>
                      <SelectItem value="spin_reward">Roda Keberuntungan</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Total {txTotal.toLocaleString('id-ID')} transaksi · Halaman {txPage.toLocaleString('id-ID')} / {txPages.toLocaleString('id-ID')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Halaman pertama" title="Halaman pertama" disabled={txLoading || txPage === 1} onClick={() => setTxPage(1)}><ChevronLeft className="h-4 w-4" /><ChevronLeft className="h-4 w-4 -ml-3" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Halaman sebelumnya" title="Halaman sebelumnya" disabled={txLoading || txPage === 1} onClick={() => setTxPage(page => page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                  <Input type="number" aria-label="Nomor halaman transaksi" min={1} max={txPages} value={txPage} className="h-8 w-24 text-xs" disabled={txLoading} onChange={event => { const page = Number(event.target.value); if (Number.isInteger(page) && page >= 1 && page <= txPages) setTxPage(page); }} />
                  <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Halaman berikutnya" title="Halaman berikutnya" disabled={txLoading || txPage >= txPages} onClick={() => setTxPage(page => page + 1)}><ChevronRight className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Halaman terakhir" title="Halaman terakhir" disabled={txLoading || txPage >= txPages} onClick={() => setTxPage(txPages)}><ChevronRight className="h-4 w-4" /><ChevronRight className="h-4 w-4 -ml-3" /></Button>
                </div>
              </div>
              {txError ? <div className="text-xs text-destructive">Riwayat gagal dimuat. <Button variant="outline" size="sm" onClick={() => setHistoryRevision(value => value + 1)}>Coba lagi</Button></div> : txLoading ? <p className="py-8 text-center text-xs text-muted-foreground">Memuat transaksi…</p> : <TransactionTable data={allTransactions} showActions />}
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      {/* Coupon Dialog */}
      <Dialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen}>
        <DialogContent className="w-[95vw] max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Ticket className="w-5 h-5 text-primary" />Kelola Kode Kupon</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-3 p-3 rounded-lg border border-dashed border-border bg-muted/30">
              <div className="space-y-1.5">
                <Label className="text-[11px]">Kode Kupon (opsional, huruf saja)</Label>
                <div className="flex gap-2">
                  <Input
                    inputMode="text"
                    pattern="[A-Za-z]*"
                    value={couponForm.code}
                    onChange={(e) => setCouponForm({ ...couponForm, code: normalizeCouponCode(e.target.value) })}
                    placeholder="Auto-generate jika kosong"
                    className="h-8 text-xs font-mono"
                  />
                  <Button type="button" variant="outline" size="sm" className="h-8 text-[10px]" onClick={generateRandomCode}>
                    Acak
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">Kuantitas (jumlah user yang bisa pakai)</Label>
                <Input
                  type="number"
                  min={1}
                  value={couponForm.max_uses}
                  onChange={(e) => setCouponForm({ ...couponForm, max_uses: e.target.value })}
                  placeholder="1"
                  className="h-8 text-xs"
                />
                <p className="text-[10px] text-muted-foreground">Misal isi 100 untuk dibagi ke grup berisi 100 member.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Hadiah Min (Rp)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={couponForm.reward_min}
                    onChange={(e) => setCouponForm({ ...couponForm, reward_min: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Hadiah Max (Rp)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={couponForm.reward_max}
                    onChange={(e) => setCouponForm({ ...couponForm, reward_max: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <Button onClick={generateCoupon} className="w-full h-9 text-xs">
                <Ticket className="w-4 h-4 mr-2" />Buat Kode Kupon
              </Button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {coupons.map((coupon: any) => {
                const cur = coupon.current_uses ?? (coupon.is_used ? 1 : 0);
                const max = coupon.max_uses ?? 1;
                const habis = cur >= max;
                return (
                  <div key={coupon.id} className={`flex items-center justify-between p-3 rounded-lg border ${habis ? "bg-muted/50 opacity-60" : "bg-muted"}`}>
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-foreground text-sm">{coupon.code}</p>
                      <p className="text-[10px] text-muted-foreground">
                        Dipakai {cur}/{max} · {formatCurrency(coupon.reward_min ?? 100)}–{formatCurrency(coupon.reward_max ?? 1000)}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyToClipboard(coupon.code)} title="Salin kode">
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => shareCouponLink(coupon.code)} title="Bagikan link">
                        <Share2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteCoupon(coupon.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
              {coupons.length === 0 && <p className="text-center text-muted-foreground text-xs py-4">Belum ada kupon</p>}
            </div>
          </div>
        </DialogContent>
      </Dialog>


      {/* VIP Settings Dialog */}
      <Dialog open={vipDialogOpen} onOpenChange={setVipDialogOpen}>
        <DialogContent className="w-[95vw] max-w-md max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle className="flex items-center gap-2"><Crown className="w-5 h-5 text-primary" />Setting VIP Level</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-3 space-y-3">
            <p className="text-[11px] text-muted-foreground">
              Tersedia <b>VIP 0 sampai VIP 10</b>. Naik level wajib memenuhi dua syarat sekaligus: total deposit pribadi pemilik akun dan jumlah tim A+B+C yang memenuhi syarat. Deposit pribadi bukan deposit bawahan. Tim hanya menghitung anggota unik dengan produk aktif minimal Rp120.000. Level dapat turun jika tim aktif berkurang. Isi 0 di kedua kolom agar level tidak dipakai otomatis.
            </p>

            {editingVip.map((cfg, idx) => (
              <div key={cfg.level} className="p-3 rounded-lg bg-muted/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge className="border-0 bg-secondary font-bold text-secondary-foreground shrink-0">VIP {cfg.level}</Badge>
                  {cfg.level !== 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[10px] text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteVipLevel(cfg.level)}
                    >
                      <Trash2 className="w-3 h-3 mr-1" /> Hapus
                    </Button>
                  )}
                </div>
                <div>
                  <Label className="text-[10px] text-muted-foreground">Nama Tingkatan</Label>
                  <Input
                    type="text"
                    placeholder={defaultVipTitle(cfg.level)}
                    value={cfg.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingVip(prev => prev.map((v, i) => i === idx ? { ...v, title: val } : v));
                    }}
                    className="h-8 text-sm"
                  />
                </div>
                {cfg.level !== 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Jumlah tim A+B+C</Label>
                      <Input type="number" min={0} aria-label={`Jumlah tim VIP ${cfg.level}`} value={cfg.members} onChange={(e) => { const val = Number(e.target.value) || 0; setEditingVip(prev => prev.map((v, i) => i === idx ? { ...v, members: val } : v)); }} className="h-8 text-sm" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Min. total deposit pribadi (Rp)</Label>
                      <Input type="number" min={0} aria-label={`Minimal deposit VIP ${cfg.level}`} value={cfg.deposit} onChange={(e) => { const val = Number(e.target.value) || 0; setEditingVip(prev => prev.map((v, i) => i === idx ? { ...v, deposit: val } : v)); }} className="h-8 text-sm" />
                      <p className="mt-1 text-[9px] text-muted-foreground">Deposit pemilik akun, bukan bawahannya.</p>
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div className="p-3 rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 space-y-2">
              <p className="text-[11px] font-semibold text-primary">Tambah Tingkatan Baru</p>
              <div className="grid grid-cols-[80px_1fr] gap-2">
                <Input
                  type="number"
                  min={0}
                  max={VIP_MAX_LEVEL}
                  placeholder="Lv"
                  value={newVipLevel}
                  onChange={(e) => setNewVipLevel(e.target.value)}
                  className="h-8 text-sm"
                />
                <Input
                  type="text"
                  placeholder="Nama tingkatan"
                  value={newVipTitle}
                  onChange={(e) => setNewVipTitle(e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <Button onClick={handleAddVipLevel} size="sm" className="w-full h-8 text-[11px]">
                <UserPlus className="w-3.5 h-3.5 mr-1" /> Tambah Tingkatan
              </Button>
            </div>
          </div>
          <div className="px-6 pb-6 pt-2 border-t border-border/50">
            <Button onClick={handleSaveVipSettings} className="w-full" disabled={isLoading === 'vip'}>
              {isLoading === 'vip' ? 'Menyimpan...' : 'Simpan Setting'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <BackupDialog open={backupDialogOpen} onOpenChange={setBackupDialogOpen} />
      <SpinSettingsDialog open={spinDialogOpen} onOpenChange={setSpinDialogOpen} />
      <LegalityDialog open={legalityDialogOpen} onOpenChange={setLegalityDialogOpen} />
      <AnnouncementDialog open={announcementDialogOpen} onOpenChange={setAnnouncementDialogOpen} />
      <QrisSettingsDialog open={qrisDialogOpen} onOpenChange={setQrisDialogOpen} />
      <ServiceContactsDialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen} />
    </div>
  );
};

export default Admin;
