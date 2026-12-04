"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStudent } from "@/components/StudentContext";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import Avatar from "@/components/Avatar";
import { SUBJECTS, isEnrichment } from "@/lib/subjects";
import { levelTitle } from "@/lib/game";
import { api } from "@/lib/client/api";
import { useState } from "react";
import Loading from "@/components/Loading";

export default function StudentHome() {
  const { home, refresh, applyResult } = useStudent();
  const { L, lang } = useLang();
  const fx = useFx();
  const router = useRouter();
  const [busy, setBusy] = useState("");
  if (!home) return <Loading />;
  const s = home.student;
  const hour = new Date().getHours();
  const greet = hour < 12 ? L("Selamat pagi", "Good morning") : hour < 19 ? L("Selamat petang", "Good afternoon") : L("Selamat malam", "Good evening");

  async function claim(id: string) {
    setBusy(id);
    try { const r = await api(`/quests/${id}/claim`, { method: "POST" }); applyResult(r); fx.confetti(); await refresh(); }
    catch (e: any) { fx.toast(e.message, "error"); } finally { setBusy(""); }
  }
  async function continueLearning() {
    if (home.activeExamId) return router.push(`/play/session/${home.activeExamId}`);
    // Pick the subject with the lowest progress for a quick practice round.
    const sub = [...home.subjects].sort((a: any, b: any) => a.progress - b.progress)[0];
    try {
      const r = await api("/session/start", { body: { mode: "practice", subject: sub.id, count: 10 } });
      router.push(`/play/session/${r.id}`);
    } catch (e: any) { fx.toast(e.message, "error"); }
  }
  const unlocked = home.achievements.filter((a: any) => a.unlockedAt).sort((a: any, b: any) => b.unlockedAt.localeCompare(a.unlockedAt));

  return (
    <div className="space-y-5">
      {/* hero */}
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-violet-200/60" />
        <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-amber-200/50" />
        <div className="relative flex flex-col items-center gap-4 sm:flex-row">
          <Avatar config={s.avatar} size={140} animate />
          <div className="flex-1 text-center sm:text-left">
            <div className="font-bold text-violet-600">{greet}! 👋</div>
            <h1 className="text-3xl font-black sm:text-4xl">{s.fullName}</h1>
            <div className="mt-1 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="chip bg-indigo-100 text-indigo-800">🎓 {L("Tahun", "Year")} {s.year}</span>
              <span className="chip bg-violet-100 text-violet-800">⚔️ {levelTitle(home.level.level, lang)}</span>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-sm font-bold"><span>{L("Tahap", "Level")} {home.level.level}</span><span>{home.level.into} / {home.level.need} XP</span></div>
              <div className="mt-1 h-4 overflow-hidden rounded-full bg-indigo-100">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 transition-all" style={{ width: `${home.level.pct}%` }} />
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">{home.level.need - home.level.into} {L("XP lagi untuk naik tahap", "XP to the next level")}</div>
            </div>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:grid-cols-1">
            <Stat icon={<span className="coin text-2xl" />} value={s.coins} label={L("Syiling", "Coins")} color="bg-amber-50" />
            <Stat icon="🔥" value={home.streak.current} label={L("Hari berturut", "Day streak")} color="bg-orange-50" />
            <Stat icon="📈" value={`${home.overallProgress}%`} label={L("Kemajuan", "Progress")} color="bg-emerald-50" />
          </div>
        </div>
        <button onClick={continueLearning} className="btn-green relative mt-5 w-full text-xl">
          ▶ {home.activeExamId ? L("Sambung Peperiksaan", "Resume Exam") : L("Teruskan Belajar", "Continue Learning")}
        </button>
      </section>

      {/* streak */}
      {!home.streak.learnedToday && (
        <div className="card flex items-center gap-3 bg-orange-50 p-4">
          <div className="text-4xl">🔥</div>
          <div className="font-bold text-orange-800">{L("Jawab sekurang-kurangnya 1 soalan hari ini untuk kekalkan streak anda! Streak 7 hari = ", "Answer at least 1 question today to keep your streak! A 7-day streak = ")}<b>+{home.settings.rewards.streak7} 🪙</b></div>
        </div>
      )}

      {/* daily quests */}
      <section>
        <h2 className="mb-2 text-xl font-black">🗺️ {L("Misi Harian", "Daily Quests")}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {home.quests.map((q: any) => (
            <div key={q.id} className={`card p-4 ${q.claimed ? "opacity-70" : ""}`}>
              <div className="flex items-start gap-3">
                <div className="text-3xl">{q.icon}</div>
                <div className="flex-1">
                  <div className="font-black leading-tight">{lang === "ms" ? q.ms : q.en}</div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-indigo-100">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(q.progress / q.target) * 100}%` }} />
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-500">{q.progress}/{q.target}</div>
                </div>
              </div>
              {q.claimed ? (
                <div className="mt-3 text-center font-black text-emerald-600">✅ {L("Sudah dituntut", "Claimed")}</div>
              ) : (
                <button disabled={!q.done || busy === q.id} onClick={() => claim(q.id)} className="btn-yellow mt-3 w-full py-2">
                  {q.done ? L("Tuntut", "Claim") : L("Ganjaran", "Reward")} +{q.reward} 🪙
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* subjects */}
      <section>
        <h2 className="mb-2 text-xl font-black">🌍 {L("Dunia Pembelajaran", "Learning Worlds")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {home.subjects.map((sub: any) => {
            const meta = SUBJECTS[sub.id as keyof typeof SUBJECTS];
            return (
              <Link key={sub.id} href={`/play/learn?subject=${sub.id}`} className="card group p-4 transition hover:-translate-y-1" style={{ borderBottom: `6px solid ${meta.color}` }}>
                <div className="text-4xl transition group-hover:scale-110">{meta.icon}</div>
                <div className="mt-1 font-black leading-tight">{lang === "ms" ? meta.ms : meta.en}</div>
                <div className="text-xs font-bold text-slate-500">{lang === "ms" ? meta.world.ms : meta.world.en}{isEnrichment(sub.id, s.year) ? " · " + L("Pengayaan", "Enrichment") : ""}</div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${sub.progress}%`, background: meta.color }} /></div>
                <div className="mt-1 text-xs font-bold text-slate-500">{sub.mastered}/{sub.total} {L("dikuasai", "mastered")}</div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* achievements */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xl font-black">🏅 {L("Pencapaian Terkini", "Recent Achievements")}</h2>
          <Link href="/play/collection?tab=badges" className="text-sm font-bold text-violet-600">{L("Lihat semua", "See all")} →</Link>
        </div>
        {unlocked.length === 0 ? (
          <div className="card p-4 text-center text-slate-500">{L("Jawab soalan pertama kamu untuk mendapat lencana! 🌱", "Answer your first question to earn a badge! 🌱")}</div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {unlocked.slice(0, 8).map((a: any) => (
              <div key={a.id} className="card flex min-w-[120px] flex-col items-center p-3 text-center">
                <div className="text-4xl">{a.icon}</div>
                <div className="text-sm font-black leading-tight">{lang === "ms" ? a.ms : a.en}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, value, label, color }: { icon: React.ReactNode; value: React.ReactNode; label: string; color: string }) {
  return (
    <div className={`flex items-center gap-2 rounded-2xl ${color} px-3 py-2`}>
      <div className="text-2xl">{icon}</div>
      <div><div className="text-xl font-black leading-none">{value}</div><div className="text-[11px] font-bold text-slate-500">{label}</div></div>
    </div>
  );
}
