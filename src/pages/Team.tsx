import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Users, Copy, Link2, Medal } from "@/lib/icons";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/database";
import { getMultiLevelTeam, MultiLevelTeam, COMMISSION_RATES, RABAT_RATES } from "@/lib/teamUtils";
import { useVipTitles } from "@/hooks/useVipTitles";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Team = () => {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { titleFor } = useVipTitles();
  const [team, setTeam] = useState<MultiLevelTeam>({ levelA: [], levelB: [], levelC: [], total: 0 });
  const [longTermIds, setLongTermIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "A" | "B" | "C">("all");

  const loadData = async () => {
    if (profile?.referral_code) {
      const teamData = await getMultiLevelTeam(profile.referral_code);
      setTeam(teamData);
      const allIds = [
        ...teamData.levelA.map(m => m.user_id),
        ...teamData.levelB.map(m => m.user_id),
        ...teamData.levelC.map(m => m.user_id),
      ].filter(Boolean);
      if (allIds.length > 0) {
        const { data, error } = await supabase.rpc('get_long_term_investors', { _user_ids: allIds });
        if (!error && Array.isArray(data)) setLongTermIds(new Set(data as unknown as string[]));
      } else setLongTermIds(new Set());
    }
    await refreshProfile();
  };

  useEffect(() => { loadData(); }, [profile?.referral_code]);

  const currentVipLevel = profile?.vip_level ?? 0;
  const currentVipTitle = titleFor(currentVipLevel);
  const referralCode = profile?.referral_code || '';
  const referralLink = `${window.location.origin}/auth?ref=${referralCode}`;

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} Disalin`, description: `${label} berhasil disalin` });
  };

  const shareWhatsApp = () => {
    const message = `Bergabung dengan Terracycle!\n\nKode undangan: ${referralCode}\nDaftar: ${referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const displayPhone = (phone?: string | null) => phone ? String(phone).replace(/\D/g, "") : "-";
  const initial = (name?: string | null) => (name?.trim()?.[0] || "?").toUpperCase();

  const allMembers = useMemo(() => {
    const withLvl = [
      ...team.levelA.map(m => ({ m, lvl: "A" as const })),
      ...team.levelB.map(m => ({ m, lvl: "B" as const })),
      ...team.levelC.map(m => ({ m, lvl: "C" as const })),
    ];
    return filter === "all" ? withLvl : withLvl.filter(x => x.lvl === filter);
  }, [team, filter]);

  return (
    <div className="min-h-screen px-4 pb-8 pt-5">
      <header className="pb-6"><p className="text-xs text-primary">KOMUNITAS TERRACYCLE</p><h1 className="mt-2 text-3xl">Mitra saya</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Undangan, perkembangan tim, dan pendapatan dalam satu tempat.</p></header>
      <section className="border-y border-border py-5">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><Medal className="h-8 w-8 text-primary" /><div><p className="text-xs text-muted-foreground">Tingkatan mitra</p><h2 className="mt-1 text-lg">{currentVipTitle}</h2></div></div><span className="rounded-lg bg-secondary px-3 py-2 text-xs text-primary">VIP {currentVipLevel}</span></div>
        <div className="mt-6 grid grid-cols-2 gap-4"><div><p className="text-xs text-muted-foreground">Total komisi</p><p className="mt-2 break-words text-xl font-heading text-primary">{formatCurrency(profile?.team_income || 0)}</p></div><div className="border-l border-border pl-4"><p className="text-xs text-muted-foreground">Rabat harian</p><p className="mt-2 break-words text-xl font-heading">{formatCurrency(profile?.rabat_income || 0)}</p></div></div>
      </section>
      <section className="py-7">
        <div className="flex items-center justify-between"><h2 className="text-xl">Undang teman</h2><Link2 className="h-5 w-5 text-primary" /></div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Bagikan undangan pribadi Anda untuk menghubungkan teman dengan tim.</p>
        <div className="mt-5 rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">Kode undangan Anda</p><p className="mt-2 break-all font-heading text-2xl text-primary">{referralCode || "Belum tersedia"}</p></div><Button variant="secondary" size="icon" disabled={!referralCode} onClick={() => copy(referralCode, "Kode undangan")} aria-label="Salin kode undangan"><Copy /></Button></div>
          <div className="mt-4 border-t border-border pt-4"><p className="text-xs text-muted-foreground">Tautan pendaftaran</p><p className="mt-2 break-all text-xs leading-relaxed">{referralCode ? referralLink : "Tautan tersedia setelah kode undangan akun Anda siap."}</p></div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3"><Button disabled={!referralCode} onClick={() => copy(referralLink, "Tautan undangan")} className="rounded-lg normal-case tracking-normal"><Copy />Salin tautan</Button><Button disabled={!referralCode} variant="secondary" onClick={shareWhatsApp} className="rounded-lg normal-case tracking-normal"><WhatsAppIcon size={16} />WhatsApp</Button></div>
      </section>
      <section className="border-y border-border py-5">
        <h2 className="text-lg">Reward tim</h2>
        <div className="mt-4 grid grid-cols-3 divide-x divide-border">{(["A", "B", "C"] as const).map(level => <div key={level} className="px-2 first:pl-0"><p className="text-xs text-muted-foreground">Level {level}</p><p className="mt-2 font-heading text-xl text-primary">{COMMISSION_RATES[level]}%</p><p className="mt-1 text-xs text-muted-foreground">Pembelian</p><p className="mt-2 text-xs">Rabat {RABAT_RATES[level]}% harian</p></div>)}</div>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Tingkatan VIP ditetapkan admin. <Link to="/commission-history" className="text-primary underline underline-offset-2">Lihat komisi & rabat</Link></p>
      </section>
      <section className="pt-7">
        <div className="flex items-center justify-between"><h2 className="text-xl">Anggota tim</h2><span className="text-sm text-muted-foreground">{team.total} anggota</span></div>
        <div className="mt-4 grid grid-cols-4 gap-1 border-b border-border pb-3" role="tablist" aria-label="Level anggota">{([{ k: "all", label: "Semua", count: team.total }, { k: "A", label: "Level A", count: team.levelA.length }, { k: "B", label: "Level B", count: team.levelB.length }, { k: "C", label: "Level C", count: team.levelC.length }] as const).map(item => <Button key={item.k} role="tab" aria-selected={filter === item.k} variant={filter === item.k ? "secondary" : "ghost"} onClick={() => setFilter(item.k)} className="h-auto min-h-12 flex-col gap-1 rounded-lg px-1 py-2 normal-case tracking-normal"><span>{item.label}</span><span className="text-xs">{item.count}</span></Button>)}</div>
        {allMembers.length === 0 ? <div className="py-10 text-center"><Users className="mx-auto h-10 w-10 text-primary/50" /><h3 className="mt-4 text-base">{filter === "all" ? "Tim Anda dimulai di sini" : `Belum ada anggota Level ${filter}`}</h3><p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{filter === "all" ? "Teman yang mendaftar melalui undangan Anda akan muncul di daftar ini." : "Anggota pada tingkatan ini akan muncul setelah bergabung dengan tim."}</p></div> : <div className="divide-y divide-border">{allMembers.map(({ m, lvl }) => { const deposit = Number(m.total_recharge || 0); return <article key={m.id} className="flex items-center gap-3 py-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary font-heading text-primary">{initial(m.name)}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{displayPhone(m.phone)} · {titleFor(m.vip_level)}</p></div><div className="max-w-[40%] text-right"><p className="text-xs text-primary">Level {lvl}</p><p className="mt-1 break-words text-xs text-muted-foreground">{deposit > 0 ? formatCurrency(deposit) : "Belum deposit"}</p></div></article>; })}</div>}
      </section>
    </div>
  );
};
export default Team;
