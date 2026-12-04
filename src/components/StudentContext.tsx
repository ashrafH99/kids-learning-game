"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/client/api";
import { useFx } from "./Fx";
import { useLang } from "@/lib/client/i18n";

export type Home = any;
const Ctx = createContext<{ home: Home | null; refresh: () => Promise<void>; applyResult: (r: any) => void }>({ home: null, refresh: async () => {}, applyResult: () => {} });
export const useStudent = () => useContext(Ctx);

export function StudentProvider({ children }: { children: ReactNode }) {
  const [home, setHome] = useState<Home | null>(null);
  const fx = useFx();
  const { L } = useLang();
  const refresh = useCallback(async () => { setHome(await api("/student/home")); }, []);
  useEffect(() => { refresh().catch(() => {}); }, [refresh]);
  /** Apply a server response containing coins/xp/achievement info, trigger effects. */
  const applyResult = useCallback((r: any) => {
    const coins = r.coins ?? r.coinsNow ?? 0;
    if (coins > 0) fx.coins(coins);
    if (r.capped) fx.toast(L("🪙 Had syiling harian dicapai — teruskan belajar untuk XP!", "🪙 Daily coin limit reached — keep learning for XP!"), "info");
    if (r.newAchievements?.length) fx.achievements(r.newAchievements);
    if (r.levelUp && r.student) fx.levelUp(r.student.level.level);
    if (r.student) setHome((h: Home) => (h ? { ...h, student: { ...h.student, coins: r.student.coins, xp: r.student.xp }, level: r.student.level } : h));
  }, [fx, L]);
  return <Ctx.Provider value={{ home, refresh, applyResult }}>{children}</Ctx.Provider>;
}
