"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { ACHIEVEMENTS } from "@/lib/game";
import { useLang } from "@/lib/client/i18n";
import { sfx } from "@/lib/client/sound";

type Toast = { id: number; text: string; kind: "info" | "error" | "success" };
type Burst = { id: number; amount: number };

const Ctx = createContext<{
  coins: (n: number) => void;
  toast: (text: string, kind?: Toast["kind"]) => void;
  achievements: (ids: string[]) => void;
  levelUp: (level: number) => void;
  confetti: () => void;
}>({ coins: () => {}, toast: () => {}, achievements: () => {}, levelUp: () => {}, confetti: () => {} });

export const useFx = () => useContext(Ctx);

let seq = 1;

export function FxProvider({ children }: { children: ReactNode }) {
  const { L, lang } = useLang();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [badge, setBadge] = useState<string[]>([]);
  const [lvl, setLvl] = useState<number | null>(null);
  const [conf, setConf] = useState(0);

  const toast = useCallback((text: string, kind: Toast["kind"] = "info") => {
    const id = seq++;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  const coins = useCallback((amount: number) => {
    if (amount <= 0) return;
    const id = seq++;
    sfx.coin();
    setBursts((b) => [...b, { id, amount }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1300);
  }, []);
  const confetti = useCallback(() => {
    setConf(seq++);
    setTimeout(() => setConf(0), 2500);
  }, []);
  const achievements = useCallback((ids: string[]) => {
    if (ids.length) { setBadge(ids); sfx.levelUp(); confetti(); }
  }, [confetti]);
  const levelUp = useCallback((level: number) => { setLvl(level); sfx.levelUp(); confetti(); }, [confetti]);

  const badgeDef = badge.length ? ACHIEVEMENTS.find((a) => a.id === badge[0]) : null;

  return (
    <Ctx.Provider value={{ coins, toast, achievements, levelUp, confetti }}>
      {children}
      {/* toasts */}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-pop rounded-2xl px-4 py-2 font-bold shadow-lg ${t.kind === "error" ? "bg-rose-500 text-white" : t.kind === "success" ? "bg-emerald-500 text-white" : "bg-indigo-900 text-white"}`}>{t.text}</div>
        ))}
      </div>
      {/* coin bursts */}
      <div className="pointer-events-none fixed inset-0 z-[55] flex items-center justify-center">
        {bursts.map((b) => (
          <div key={b.id} className="absolute">
            {Array.from({ length: Math.min(10, 3 + Math.floor(b.amount / 10)) }).map((_, i) => (
              <span key={i} className="coin absolute animate-float-up text-3xl" style={{ left: (i - 4) * 26, animationDelay: `${i * 60}ms` }} />
            ))}
            <div className="animate-float-up whitespace-nowrap text-4xl font-black text-amber-500 drop-shadow-[0_2px_0_#fff]">+{b.amount} 🪙</div>
          </div>
        ))}
      </div>
      {/* confetti */}
      {conf > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[58] overflow-hidden" key={conf}>
          {Array.from({ length: 60 }).map((_, i) => (
            <span key={i} className="absolute block h-3 w-2 rounded-sm" style={{
              left: `${(i * 37) % 100}%`, top: -20, background: ["#f43f5e", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"][i % 5],
              animation: `confetti-fall ${1.6 + (i % 5) * 0.2}s ${(i % 10) * 0.05}s ease-in forwards`, transform: `rotate(${i * 30}deg)`,
            }} />
          ))}
          <style>{`@keyframes confetti-fall { to { transform: translateY(110vh) rotate(720deg); } }`}</style>
        </div>
      )}
      {/* achievement modal */}
      {badgeDef && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-indigo-950/60 p-4" onClick={() => setBadge((b) => b.slice(1))}>
          <div className="card !bg-white animate-pop max-w-sm p-8 text-center">
            <div className="text-sm font-black uppercase tracking-widest text-violet-500">{L("Lencana Baharu!", "New Badge!")}</div>
            <div className="my-4 animate-bob text-7xl">{badgeDef.icon}</div>
            <div className="text-2xl font-black">{lang === "ms" ? badgeDef.ms : badgeDef.en}</div>
            <p className="mt-1 text-slate-600">{lang === "ms" ? badgeDef.descMs : badgeDef.descEn}</p>
            {badgeDef.rewardItem && <p className="mt-3 rounded-xl bg-amber-100 p-2 font-bold text-amber-800">🎁 {L("Item istimewa dibuka dalam Koleksi!", "Special item unlocked in your Collection!")}</p>}
            <button className="btn-primary mt-5 w-full">{L("Hebat!", "Awesome!")}</button>
          </div>
        </div>
      )}
      {/* level up modal */}
      {lvl !== null && !badgeDef && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-indigo-950/60 p-4" onClick={() => setLvl(null)}>
          <div className="card !bg-white animate-pop max-w-sm p-8 text-center">
            <div className="text-6xl">⬆️</div>
            <div className="mt-2 text-sm font-black uppercase tracking-widest text-violet-500">{L("Naik Tahap!", "Level Up!")}</div>
            <div className="my-2 text-7xl font-black text-violet-600">{lvl}</div>
            <p className="text-slate-600">{L("Teruskan belajar untuk jadi lebih hebat!", "Keep learning to become even stronger!")}</p>
            <button className="btn-yellow mt-5 w-full">{L("Yeay!", "Yay!")}</button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
