"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StudentProvider, useStudent } from "@/components/StudentContext";
import { LangToggle, useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import { api } from "@/lib/client/api";
import { setSound, soundOn } from "@/lib/client/sound";

const NAV = [
  { href: "/play", icon: "🏠", ms: "Utama", en: "Home" },
  { href: "/play/learn", icon: "📚", ms: "Belajar", en: "Learn" },
  { href: "/play/exams", icon: "📝", ms: "Peperiksaan", en: "Exams" },
  { href: "/play/challenges", icon: "🏁", ms: "Cabaran", en: "Challenges" },
  { href: "/play/character", icon: "🧑‍🎨", ms: "Watak Saya", en: "My Character" },
  { href: "/play/shop", icon: "🛍️", ms: "Kedai", en: "Shop" },
  { href: "/play/collection", icon: "🎒", ms: "Koleksi", en: "Collection" },
];

function Shell({ children }: { children: React.ReactNode }) {
  const { home } = useStudent();
  const { L } = useLang();
  const path = usePathname();
  const router = useRouter();
  const [sound, setS] = useState(true);
  useEffect(() => setS(soundOn()), []);
  const inSession = path.startsWith("/play/session");

  async function logout() {
    await api("/auth/logout", { method: "POST" });
    router.replace("/student/login");
  }

  return (
    <div className="mx-auto min-h-screen max-w-6xl pb-28 md:pb-8">
      <header className="sticky top-0 z-40 px-3 pt-3">
        <div className="card flex items-center gap-3 px-3 py-2">
          <Link href="/play/character" className="shrink-0 rounded-2xl bg-indigo-50">
            {home ? <Avatar config={home.student.avatar} size={46} /> : <div className="h-16 w-12" />}
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate font-black leading-tight">{home?.student.fullName.split(" ")[0] ?? "…"}</div>
            <div className="flex items-center gap-2">
              <span className="chip shrink-0 whitespace-nowrap bg-violet-600 px-2 py-0 text-xs text-white">Lv {home?.level.level ?? 1}</span>
              <div className="h-2.5 w-full max-w-[160px] overflow-hidden rounded-full bg-indigo-100">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all" style={{ width: `${home?.level.pct ?? 0}%` }} />
              </div>
            </div>
          </div>
          <span className="chip bg-orange-100 text-orange-700" title={L("Streak", "Streak")}>🔥 {home?.streak.current ?? 0}</span>
          <Link href="/play/coins" className="chip bg-amber-100 text-amber-800" title={L("Sejarah syiling", "Coin history")}><span className="coin" /> {home?.student.coins ?? 0}</Link>
          <div className="hidden items-center gap-2 sm:flex">
            <LangToggle />
            <button className="chip bg-white shadow" onClick={() => { setSound(!sound); setS(!sound); }} aria-label="sound">{sound ? "🔊" : "🔇"}</button>
            <button className="chip bg-white text-rose-600 shadow" onClick={logout}>{L("Keluar", "Log out")}</button>
          </div>
        </div>
        {!inSession && (
          <nav className="mt-2 hidden gap-1 overflow-x-auto md:flex">
            {NAV.map((n) => {
              const active = n.href === "/play" ? path === "/play" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={`chip whitespace-nowrap px-4 py-2 text-base transition ${active ? "bg-violet-600 text-white shadow" : "bg-white/80 text-indigo-900 hover:bg-white"}`}>
                  {n.icon} {L(n.ms, n.en)}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
      <main className="px-3 pt-4">{children}</main>
      {!inSession && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-indigo-100 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          <div className="flex justify-around">
            {NAV.map((n) => {
              const active = n.href === "/play" ? path === "/play" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={`flex min-w-0 flex-1 flex-col items-center rounded-xl py-2 text-[10px] font-bold ${active ? "text-violet-600" : "text-slate-500"}`}>
                  <span className={`text-2xl transition ${active ? "scale-125" : ""}`}>{n.icon}</span>
                  <span className="w-full truncate text-center">{L(n.ms, n.en)}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
      <div className="mt-6 flex justify-center gap-2 px-3 sm:hidden">
        <LangToggle />
        <button className="chip bg-white shadow" onClick={() => { setSound(!sound); setS(!sound); }}>{sound ? "🔊" : "🔇"}</button>
        <button className="chip bg-white text-rose-600 shadow" onClick={logout}>{L("Keluar", "Log out")}</button>
      </div>
    </div>
  );
}

export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudentProvider>
      <Shell>{children}</Shell>
    </StudentProvider>
  );
}
