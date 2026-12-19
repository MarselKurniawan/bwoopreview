import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Copy, Link2, Medal, Users } from "@/lib/icons";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/database";
import { getMultiLevelTeam, MultiLevelTeam, RABAT_RATES } from "@/lib/teamUtils";
import { useVipTitles } from "@/hooks/useVipTitles";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const Team = () => {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { titleFor } = useVipTitles();
  const [team, setTeam] = useState<MultiLevelTeam>({ levelA: [], levelB: [], levelC: [], total: 0 });
  const [longTermIds, setLongTermIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "A" | "B" | "C">("all");
  const { data: vipTeam, isError: vipTeamError } = useQuery({
    queryKey: ["vip-active-team", profile?.user_id],
    enabled: !!profile?.user_id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_my_vip_team_counts");
      if (error) throw error;
      return data as { A: number; B: number; C: number; total: number };
    },
  });

  const loadData = async () => {
    if (profile?.referral_code) {
      const teamData = await getMultiLevelTeam(profile.referral_code);
      setTeam(teamData);
      const allIds = [...teamData.levelA, ...teamData.levelB, ...teamData.levelC].map((member) => member.user_id).filter(Boolean);
      if (allIds.length > 0) {
        const { data, error } = await supabase.rpc("get_long_term_investors", { _user_ids: allIds });
        if (!error && Array.isArray(data)) setLongTermIds(new Set(data as unknown as string[]));
      } else setLongTermIds(new Set());
    }
    await refreshProfile();
  };

  useEffect(() => { void loadData(); }, [profile?.referral_code]);

  const currentVipLevel = profile?.vip_level ?? 0;
  const currentVipTitle = titleFor(currentVipLevel);
  const referralCode = profile?.referral_code || "";
  const referralLink = `${window.location.origin}/auth?ref=${referralCode}`;

  const copy = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    toast({ title: `${label} Disalin`, description: `${label} berhasil disalin` });
  };

  const shareWhatsApp = () => {
    const message = `Bergabung dengan BWOO!\n\nKode undangan: ${referralCode}\nDaftar: ${referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
  };

  const displayPhone = (phone?: string | null) => phone ? String(phone).replace(/\D/g, "") : "-";
  const initial = (name?: string | null) => (name?.trim()?.[0] || "?").toUpperCase();

  const allMembers = useMemo(() => {
    const withLevel = [
      ...team.levelA.map((member) => ({ member, level: "A" as const })),
      ...team.levelB.map((member) => ({ member, level: "B" as const })),
      ...team.levelC.map((member) => ({ member, level: "C" as const })),
    ];
    return filter === "all" ? withLevel : withLevel.filter((item) => item.level === filter);
  }, [team, filter]);

  const filters = [
    { key: "all" as const, label: "Semua", count: team.total },
    { key: "A" as const, label: "Level A", count: team.levelA.length },
    { key: "B" as const, label: "Level B", count: team.levelB.length },
    { key: "C" as const, label: "Level C", count: team.levelC.length },
  ];

  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-10 pt-5 sm:px-6">
      <section className="relative overflow-hidden rounded-[2rem] bg-[image:var(--gradient-night)] px-5 py-7 text-primary-foreground shadow-card sm:px-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[40px] border-primary-foreground/5" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative grid gap-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-glow">Jaringan mitra BWOO</p>
            <h1 className="mt-3 max-w-md text-4xl leading-tight text-primary-foreground">Tumbuh bersama,<br />untung bersama.</h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-primary-foreground/65">Bagikan undangan, bangun jaringan, dan pantau rabat harian dari satu dasbor.</p>
            <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-4 py-2">
              <Medal className="h-4 w-4 text-primary-glow" /><span className="text-xs">{currentVipTitle}</span><span className="h-3 w-px bg-primary-foreground/20" /><span className="text-[10px] text-primary-foreground/60">VIP {currentVipLevel}</span>
            </div>
          </div>

          <div className="rounded-[1.5rem] bg-card p-5 text-card-foreground shadow-card">
            <div className="flex items-center justify-between"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Kode undanganmu</p><Link2 className="h-5 w-5 text-primary" /></div>
            <p className="mt-3 break-all font-heading text-3xl text-primary">{referralCode || "Belum tersedia"}</p>
            <p className="mt-2 break-all text-[10px] leading-relaxed text-muted-foreground">{referralCode ? referralLink : "Tautan tersedia setelah kode undangan akunmu siap."}</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="outline" disabled={!referralCode} onClick={() => copy(referralLink, "Tautan undangan")} className="h-10 rounded-xl text-[11px]"><Copy className="mr-1.5 h-3.5 w-3.5" /> Salin tautan</Button>
              <Button disabled={!referralCode} onClick={shareWhatsApp} className="h-10 rounded-xl text-[11px]"><WhatsAppIcon size={14} /> Bagikan</Button>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-3 -mt-1 grid grid-cols-3 overflow-hidden rounded-b-3xl border border-t-0 border-border bg-card shadow-card sm:mx-8">
        <div className="p-4 sm:p-5"><p className="text-[10px] text-muted-foreground">Tim aktif untuk VIP</p><p className="mt-2 font-heading text-2xl text-primary">{vipTeam?.total ?? "—"}</p><p className="mt-1 text-[9px] text-muted-foreground">{vipTeamError ? "Belum bisa dimuat" : "≥Rp120 ribu · A+B+C"}</p></div>
        <div className="border-x border-border p-4 sm:p-5"><p className="text-[10px] text-muted-foreground">Pendapatan tim</p><p className="mt-2 break-all font-heading text-sm sm:text-xl">{formatCurrency(profile?.team_income || 0)}</p><p className="mt-1 text-[9px] text-muted-foreground">akumulasi</p></div>
        <div className="p-4 sm:p-5"><p className="text-[10px] text-muted-foreground">Rabat harian</p><p className="mt-2 break-all font-heading text-sm sm:text-xl">{formatCurrency(profile?.rabat_income || 0)}</p><Link to="/commission-history" className="mt-1 inline-flex items-center gap-1 text-[9px] text-primary">Riwayat <ArrowRight className="h-2.5 w-2.5" /></Link></div>
      </section>

      <section aria-label="Syarat tim VIP" className="mt-4 rounded-2xl border border-primary/20 bg-secondary p-4">
        <p className="text-[11px] font-semibold leading-relaxed text-primary">Hanya anggota yang memiliki produk aktif yang dapat dihitung untuk level VIP.</p>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Naik VIP membutuhkan total deposit pribadi dan jumlah tim A+B+C sesuai syarat. Deposit bawahan tidak menggantikan depositmu.</p>
        <p className="mt-2 text-[11px] font-semibold text-primary">Total deposit pribadimu: {formatCurrency(profile?.total_recharge || 0)}</p>
        <p className="mt-2 text-[11px] font-semibold text-primary">A: {vipTeam?.A ?? "—"} · B: {vipTeam?.B ?? "—"} · C: {vipTeam?.C ?? "—"}</p>
      </section>

      <section className="mt-8 grid gap-5">
        <div className="rounded-[1.75rem] border border-border bg-card p-5 shadow-card">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Skema rabat</p>
          <h2 className="mt-2 text-xl">Tiga tingkat, otomatis.</h2>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Rabat dihitung dari profit harian anggota sesuai tingkat jaringannya.</p>
          <div className="mt-5 space-y-2">
            {(["A", "B", "C"] as const).map((level) => (
              <div key={level} className="flex items-center gap-3 rounded-xl bg-secondary px-3 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-heading text-xs text-primary-foreground">{level}</span>
                <span className="flex-1 text-[11px] text-muted-foreground">Level {level}</span>
                <span className="font-heading text-xl text-primary">{RABAT_RATES[level]}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-card">
          <div className="flex items-center justify-between px-5 pb-3 pt-5"><div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Direktori jaringan</p><h2 className="mt-1 text-xl">Anggota tim</h2><p className="mt-1 text-[10px] text-muted-foreground">{team.total} anggota terdaftar · bukan hitungan VIP</p></div><Users className="h-6 w-6 text-primary" /></div>
          <div className="flex gap-2 overflow-x-auto px-5 pb-4 no-scrollbar" role="tablist" aria-label="Level anggota">
            {filters.map((item) => (
              <button key={item.key} role="tab" aria-selected={filter === item.key} onClick={() => setFilter(item.key)} className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-[10px] transition-colors",
                filter === item.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
              )}>
                {item.label}<span className={cn("rounded-full px-1.5 py-0.5 text-[9px]", filter === item.key ? "bg-primary-foreground/15" : "bg-secondary")}>{item.count}</span>
              </button>
            ))}
          </div>

          {allMembers.length === 0 ? (
            <div className="border-t border-border px-5 py-10 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary"><Users className="h-6 w-6 text-primary" /></span>
              <h3 className="mt-4 text-base">{filter === "all" ? "Mulai dari satu undangan" : `Belum ada anggota Level ${filter}`}</h3>
              <p className="mx-auto mt-2 max-w-xs text-[11px] leading-relaxed text-muted-foreground">{filter === "all" ? "Teman yang mendaftar melalui tautanmu akan muncul di direktori ini." : "Anggota pada tingkatan ini akan muncul setelah bergabung dengan tim."}</p>
            </div>
          ) : (
            <div className="divide-y divide-border border-t border-border px-5">
              {allMembers.map(({ member, level }) => {
                const deposit = Number(member.total_recharge || 0);
                return (
                  <article key={member.id} className="flex items-center gap-3 py-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary font-heading text-primary">{initial(member.name)}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{member.name}</p><p className="mt-1 truncate text-[10px] text-muted-foreground">{displayPhone(member.phone)} · {titleFor(member.vip_level)}{longTermIds.has(member.user_id) ? " · Mitra aktif" : ""}</p></div>
                    <div className="max-w-[40%] text-right"><span className="rounded-full bg-secondary px-2 py-1 text-[9px] text-primary">Level {level}</span><p className="mt-1 break-words text-[10px] text-muted-foreground">{deposit > 0 ? formatCurrency(deposit) : "Belum deposit"}</p></div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Team;
