"use client";
import { SUBJECTS } from "@/lib/subjects";

export const subName = (id: string, lang: string) => (id === "all" ? (lang === "ms" ? "Semua subjek" : "All subjects") : SUBJECTS[id as keyof typeof SUBJECTS]?.[lang === "ms" ? "ms" : "en"] ?? id);
export const mins = (sec: number) => (sec > 0 && sec < 60 ? "<1m" : sec >= 3600 ? `${Math.floor(sec / 3600)}j ${Math.round((sec % 3600) / 60)}m` : `${Math.round(sec / 60)}m`);
export const dt = (s: string | null) => (s ? new Date(s).toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short" }) : "-");

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="p-card">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export function Bar({ pct, color }: { pct: number | null; color?: string }) {
  const p = pct ?? 0;
  const c = color || (p >= 80 ? "#10b981" : p >= 60 ? "#f59e0b" : "#ef4444");
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${p}%`, background: c }} /></div>;
}

export function Modal({ onClose, children, wide }: { onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4" onClick={onClose}>
      <div className={`my-8 w-full ${wide ? "max-w-3xl" : "max-w-md"} rounded-xl bg-white p-5 shadow-xl`} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</div>;
}
