import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { defaultVipTitle } from "@/lib/database";
import { VIP_LEVELS } from "@/lib/vipLevels";

type TitlesMap = Record<number, string>;

let cache: TitlesMap | null = null;
let levelsCache: number[] | null = null;
const listeners = new Set<(m: TitlesMap, l: number[]) => void>();

const fetchTitles = async () => {
  const { data } = await supabase
    .from("vip_settings")
    .select("vip_level, title")
    .order("vip_level", { ascending: true });
  const map: TitlesMap = Object.fromEntries(VIP_LEVELS.map((level) => [level, defaultVipTitle(level)]));
  (data || []).forEach((r: any) => {
    if (VIP_LEVELS.includes(r.vip_level)) {
      map[r.vip_level] = (r.title && String(r.title).trim()) || defaultVipTitle(r.vip_level);
    }
  });
  cache = map;
  levelsCache = VIP_LEVELS;
  listeners.forEach((listener) => listener(map, VIP_LEVELS));
};

export const refreshVipTitles = () => fetchTitles();

export const useVipTitles = () => {
  const [titles, setTitles] = useState<TitlesMap>(cache || {});
  const [levels, setLevels] = useState<number[]>(levelsCache || VIP_LEVELS);

  useEffect(() => {
    const cb = (m: TitlesMap, l: number[]) => { setTitles(m); setLevels(l); };
    listeners.add(cb);
    if (!cache) fetchTitles();
    return () => {
      listeners.delete(cb);
    };
  }, []);

  const titleFor = (level: number) => titles[level] || defaultVipTitle(level);
  return { titles, titleFor, levels };
};
