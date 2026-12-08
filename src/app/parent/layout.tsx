"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";

const NAV = [
  { href: "/parent", icon: "📊", ms: "Ringkasan", en: "Overview" },
  { href: "/parent/exams", icon: "📝", ms: "Peperiksaan", en: "Exams" },
  { href: "/parent/activity", icon: "🕒", ms: "Aktiviti", en: "Activity" },
  { href: "/parent/rewards", icon: "🪙", ms: "Ganjaran & Kedai", en: "Rewards & Shop" },
  { href: "/parent/reports", icon: "📄", ms: "Laporan", en: "Reports" },
  { href: "/parent/settings", icon: "⚙️", ms: "Tetapan", en: "Settings" },
];

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { L } = useLang();
  const [open, setOpen] = useState(false);
  if (path === "/parent/login" || path === "/parent/forgot" || path === "/parent/reset" || path === "/parent/change-password") return <>{children}</>;
  async function logout() { await api("/auth/logout", { method: "POST" }); router.replace("/parent/login"); }
  return (
    <div className="parent-bg min-h-screen text-slate-800">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <button className="p-btn-ghost md:hidden" onClick={() => setOpen(!open)} aria-label="menu">☰</button>
        <Link href="/parent" className="font-black text-indigo-700">EduQuest <span className="text-slate-400">· {L("Panel Ibu Bapa", "Parent Panel")}</span></Link>
        <div className="ml-auto flex items-center gap-2">
          <LangToggle />
          <button className="p-btn-ghost" onClick={logout}>{L("Log keluar", "Log out")}</button>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl">
        <aside className={`${open ? "block" : "hidden"} fixed inset-x-0 top-[57px] z-20 border-b border-slate-200 bg-white p-3 md:sticky md:block md:h-[calc(100vh-57px)] md:w-56 md:border-b-0 md:border-r`}>
          {NAV.map((n) => {
            const active = n.href === "/parent" ? path === "/parent" || path.startsWith("/parent/child") : path.startsWith(n.href);
            return <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}>{n.icon} {L(n.ms, n.en)}</Link>;
          })}
        </aside>
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
