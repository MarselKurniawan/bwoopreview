import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/database";
import { useState, useEffect } from "react";
import {
  User as UserIcon, Shield, LogOut, ChevronRight, Copy, Eye, EyeOff,
  ClipboardList, Receipt, Medal, ShieldCheck, Users, ArrowDownToLine, ArrowUpFromLine,
  Lock, Landmark, Headphones, Share2,
  FileText, TrendingUp, Wallet, Settings, Building2, Gem,
} from "lucide-react";

import ProfileDialog from "@/components/ProfileDialog";
import CouponDialog from "@/components/CouponDialog";
import BankAccountDialog from "@/components/BankAccountDialog";
import CompanyProfileDialog from "@/components/CompanyProfileDialog";
import LegalityDialog from "@/components/LegalityDialog";
import RechargeDialog from "@/components/RechargeDialog";
import WithdrawDialog from "@/components/WithdrawDialog";
import ReferralDialog from "@/components/ReferralDialog";
import DailyCheckinDialog from "@/components/DailyCheckinDialog";
import SpinWheelDialog from "@/components/SpinWheelDialog";
import TransactionHistoryDialog from "@/components/TransactionHistoryDialog";
import CustomerServiceDialog from "@/components/CustomerServiceDialog";
import { useVipTitles } from "@/hooks/useVipTitles";
import { usePremiumBadge } from "@/hooks/usePremiumBadge";


const Profile = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const { profile, isAdmin, signOut, refreshProfile } = useAuth();
  const { titleFor } = useVipTitles();
  const { isPremium } = usePremiumBadge();


  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"profile" | "password">("profile");
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [bankDialogOpen, setBankDialogOpen] = useState(false);
  const [companyDialogOpen, setCompanyDialogOpen] = useState(false);
  const [legalityDialogOpen, setLegalityDialogOpen] = useState(false);
  const [csOpen, setCsOpen] = useState(false);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [referralOpen, setReferralOpen] = useState(false);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [spinOpen, setSpinOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [balanceHidden, setBalanceHidden] = useState(false);

  const openProfileDialog = (mode: "profile" | "password") => {
    setDialogMode(mode);
    setProfileDialogOpen(true);
  };

  useEffect(() => {
    const action = searchParams.get("action");
    if (!action) return;
    if (action === "bank") setBankDialogOpen(true);
    else if (action === "coupon") setCouponDialogOpen(true);
    else if (action === "company") setCompanyDialogOpen(true);
    else if (action === "legality") setLegalityDialogOpen(true);
    else if (action === "support") setCsOpen(true);
    else if (action === "recharge") setRechargeOpen(true);
    else if (action === "withdraw") setWithdrawOpen(true);
    else if (action === "referral") setReferralOpen(true);
    else if (action === "checkin") setCheckinOpen(true);
    else if (action === "spin") setSpinOpen(true);
    else if (action === "settings") openProfileDialog("profile");
    else if (action === "password") openProfileDialog("password");
    searchParams.delete("action");
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleCopyUID = () => {
    if (profile?.user_id) {
      navigator.clipboard.writeText(profile.user_id.slice(0, 8).toUpperCase());
      toast({ title: "UID Disalin", description: "UID berhasil disalin" });
    }
  };

  const [historyMode, setHistoryMode] = useState<{ tab: "all"|"deposit"|"withdraw"|"earning"; title: string }>({ tab: "all", title: "Riwayat Keuangan" });
  const openHistory = (tab: "all"|"deposit"|"withdraw"|"earning", title: string) => { setHistoryMode({ tab, title }); setHistoryOpen(true); };

  const handleLogout = async () => {
    await signOut();
    toast({ title: "Logout Berhasil", description: "Sampai jumpa lagi!" });
    navigate("/auth");
  };

  if (!profile) return null;

  const uid = profile.user_id.slice(0, 6).toUpperCase();

  const menuItems = [
    { icon: ClipboardList, label: "Pesanan", action: () => navigate("/account") },
    { icon: Receipt, label: "Tagihan", action: () => openHistory("all", "Riwayat Keuangan") },
    { icon: Medal, label: "VIP", action: () => setReferralOpen(true) },
    { icon: Users, label: "Tim Saya", action: () => navigate("/team") },
    { icon: Share2, label: "Undang Teman", action: () => setReferralOpen(true) },
    { icon: ArrowDownToLine, label: "Riwayat Deposit", action: () => openHistory("deposit", "Riwayat Deposit") },
    { icon: ArrowUpFromLine, label: "Riwayat Penarikan", action: () => openHistory("withdraw", "Riwayat Penarikan") },
    { icon: Landmark, label: "Akun Bank", action: () => setBankDialogOpen(true) },
    { icon: Lock, label: "Ganti Password", action: () => openProfileDialog("password") },
    { icon: Headphones, label: "Layanan", action: () => setCsOpen(true) },
    { icon: Building2, label: "Profil Perusahaan", action: () => setCompanyDialogOpen(true) },
    { icon: FileText, label: "Legalitas", action: () => setLegalityDialogOpen(true) },
  ];
  const numTint = ["text-success bg-success/10", "text-primary bg-secondary", "text-destructive bg-destructive/10"];

  return (
    <div className="min-h-screen px-3 pb-10 pt-4 space-y-4">
      {/* Identity glass card */}
      <div className="flex items-center gap-3 rounded-2xl border border-card/70 bg-card/40 p-3 shadow-card backdrop-blur-md">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
          <UserIcon className="h-7 w-7" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate font-heading text-[17px] text-foreground">{profile.name}</h1>
            {isAdmin && <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[9px] text-destructive">Admin</span>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">
              <ShieldCheck className="h-3 w-3" /> {titleFor(profile.vip_level)}
            </span>
            {isPremium && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] text-primary"><Gem className="h-3 w-3" /> Premium</span>}
            <button onClick={handleCopyUID} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              UID {uid} <Copy className="h-3 w-3" />
            </button>
          </div>
        </div>
        <button onClick={() => openProfileDialog("profile")} aria-label="Pengaturan"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
          <Settings className="h-5 w-5" />
        </button>
      </div>

      {/* Balance */}
      <div className="rounded-2xl bg-card p-4 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-[3px] w-6 rounded-full bg-primary" />
            <p className="text-[12px] text-muted-foreground">Saldo Total</p>
            <button onClick={() => setBalanceHidden(v => !v)} className="text-muted-foreground">
              {balanceHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <Wallet className="h-5 w-5 text-primary" />
        </div>
        <p className="mt-1 break-all font-heading text-[28px] text-primary">
          {balanceHidden ? "••••••" : formatCurrency(profile.balance || 0)}
        </p>
        <div className="mt-3 grid grid-cols-3 divide-x divide-border rounded-xl bg-secondary/60 py-2 text-center">
          {[["Isi Ulang", profile.total_recharge], ["Pendapatan", profile.total_income], ["Tarik", profile.total_withdraw]].map(([l, v]) => (
            <div key={l as string} className="px-1">
              <p className="text-[10px] text-muted-foreground">{l}</p>
              <p className="break-all text-[11px] font-heading text-foreground">{formatCurrency(Number(v) || 0)}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={() => setRechargeOpen(true)} className="h-10 rounded-xl text-xs"><ArrowDownToLine className="h-4 w-4" /> Deposit</Button>
          <Button onClick={() => setWithdrawOpen(true)} variant="secondary" className="h-10 rounded-xl text-xs text-primary"><ArrowUpFromLine className="h-4 w-4" /> Tarik Dana</Button>
        </div>
      </div>

      {/* Menu grid */}
      <div>
        <div className="mb-2.5 flex items-center gap-2">
          <h2 className="font-heading text-[16px] text-foreground">Menu akun</h2>
          <span className="h-[3px] w-10 rounded-full bg-primary" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {menuItems.map((m, i) => (
            <button key={m.label} onClick={m.action}
              className="relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl bg-card px-2 pb-3 pt-5 shadow-card transition-transform hover:-translate-y-0.5">
              <span className={`absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-[9px] ${numTint[i % 3]}`}>{String(i + 1).padStart(2, "0")}</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary"><m.icon className="h-4 w-4" /></span>
              <span className="text-center text-[11px] leading-tight text-foreground">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {isAdmin && (
        <button onClick={() => navigate("/admin")}
          className="flex w-full items-center justify-between rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground shadow-card">
          <span className="flex items-center gap-2 font-heading text-[13px]"><Shield className="h-4 w-4" /> Admin Dashboard</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      <button onClick={handleLogout}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-card py-3 text-[13px] text-destructive shadow-card">
        <LogOut className="h-4 w-4" /> Keluar
      </button>
      <p className="pt-1 text-center text-[10px] text-muted-foreground">Terracycle · v2.0</p>

      {/* Dialogs */}
      <ProfileDialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen} mode={dialogMode} onSuccess={refreshProfile} />
      <CouponDialog open={couponDialogOpen} onOpenChange={setCouponDialogOpen} onSuccess={refreshProfile} />
      <BankAccountDialog open={bankDialogOpen} onOpenChange={setBankDialogOpen} onSuccess={refreshProfile} />
      <CompanyProfileDialog open={companyDialogOpen} onOpenChange={setCompanyDialogOpen} />
      <LegalityDialog open={legalityDialogOpen} onOpenChange={setLegalityDialogOpen} />
      <CustomerServiceDialog open={csOpen} onOpenChange={setCsOpen} />
      <RechargeDialog open={rechargeOpen} onOpenChange={setRechargeOpen} onSuccess={refreshProfile} />
      <WithdrawDialog open={withdrawOpen} onOpenChange={setWithdrawOpen} balance={profile.balance} onSuccess={refreshProfile} />
      <ReferralDialog open={referralOpen} onOpenChange={setReferralOpen} referralCode={profile.referral_code || ""} />
      <DailyCheckinDialog open={checkinOpen} onOpenChange={setCheckinOpen} onSuccess={refreshProfile} />
      <SpinWheelDialog open={spinOpen} onOpenChange={setSpinOpen} onSuccess={refreshProfile} />
      <TransactionHistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} defaultTab={historyMode.tab} title={historyMode.title} />
    </div>
  );
};

export default Profile;
