"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { useStudent } from "@/components/StudentContext";
import Avatar from "@/components/Avatar";

const CHALLENGES = [
  { kind: "beat_clock", icon: "⏱️", ms: "Lawan Masa", en: "Beat the Clock", dMs: "Jawab sebanyak mungkin dalam 90 saat!", dEn: "Answer as many as you can in 90 seconds!", c: "from-rose-400 to-orange-400" },
  { kind: "perfect", icon: "💯", ms: "Markah Penuh", en: "Perfect Score", dMs: "10 soalan. Betul semua = bonus +50 🪙", dEn: "10 questions. All correct = +50 🪙 bonus", c: "from-amber-400 to-yellow-300" },
  { kind: "ten", icon: "🔟", ms: "Cabaran 10 Soalan", en: "10 Question Challenge", dMs: "10 soalan campuran tahun kamu", dEn: "10 questions from your year", c: "from-sky-400 to-cyan-300" },
  { kind: "mixed", icon: "🌈", ms: "Subjek Campuran", en: "Mixed Subjects", dMs: "Satu soalan dari setiap subjek!", dEn: "One question from every subject!", c: "from-violet-400 to-fuchsia-400" },
  { kind: "streak", icon: "🔥", ms: "Streak Harian", en: "Daily Streak", dMs: "5 soalan pantas untuk kekalkan streak. +30 🪙 sekali sehari", dEn: "5 quick questions to keep your streak. +30 🪙 once a day", c: "from-orange-400 to-red-400" },
];
const GAMES = [
  { kind: "math", icon: "🔢", ms: "Cabaran Nombor", en: "Number Challenge", dMs: "Kira cepat! 2 minit", dEn: "Quick maths! 2 minutes" },
  { kind: "spelling", icon: "🔤", ms: "Cabaran Ejaan", en: "Spelling Challenge", dMs: "Eja perkataan Inggeris", dEn: "Spell English words" },
  { kind: "vocab_match", icon: "🧩", ms: "Padanan Kosa Kata", en: "Vocabulary Matching", dMs: "Padankan BI ↔ BM", dEn: "Match English ↔ Malay" },
  { kind: "science", icon: "🔬", ms: "Cabaran Sains", en: "Science Challenge", dMs: "10 soalan Sains", dEn: "10 Science questions" },
  { kind: "memory", icon: "🧠", ms: "Kad Ingatan", en: "Memory Cards", dMs: "Cari pasangan kad", dEn: "Find matching pairs" },
  { kind: "tf_speed", icon: "⚡", ms: "Betul/Salah Pantas", en: "True/False Speed", dMs: "60 saat — cepat!", dEn: "60 seconds — be quick!" },
];

export default function Challenges() {
  const { L } = useLang();
  const fx = useFx();
  const router = useRouter();
  const { home } = useStudent();
  const [board, setBoard] = useState<any[] | null | "off">(null);
  useEffect(() => { api("/leaderboard").then(setBoard).catch(() => setBoard("off")); }, []);
  // Pendidikan Islam or Pendidikan Moral in challenges (a non-Muslim child always gets Moral).
  const enabled: string[] = home?.settings.enabledSubjects ?? [];
  const canChoose = home?.challenge?.canChoose !== false;
  const [rel, setRel] = useState<"pi" | "pm">("pi");
  useEffect(() => { if (home?.challenge?.subject) setRel(home.challenge.subject); }, [home?.challenge?.subject]);
  const relOptions = (canChoose ? ["pi", "pm"] : ["pm"]).filter((x) => enabled.includes(x)) as ("pi" | "pm")[];
  const relSubject = relOptions.includes(rel) ? rel : relOptions[0];

  async function start(mode: "challenge" | "game", kind: string) {
    try {
      const withRel = mode === "challenge" || kind === "tf_speed";
      const r = await api("/session/start", { body: { mode, kind, ...(withRel && relSubject ? { religiousSubject: relSubject } : {}) } });
      router.push(`/play/session/${r.id}`);
    } catch (e: any) { fx.toast(e.message, "error"); }
  }
  const sciOff = home && !home.settings.enabledSubjects.includes("sn");

  return (
    <div className="space-y-6">
      <section>
        <h1 className="mb-3 text-3xl font-black">🏁 {L("Cabaran", "Challenges")}</h1>
        {relOptions.length > 0 && (
          <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
            <span className="mr-1 text-sm font-black">{canChoose ? L("Soalan agama dan moral dalam cabaran:", "Religion and moral questions in challenges:") : L("Cabaran kamu termasuk:", "Your challenges include:")}</span>
            {relOptions.map((id) => (
              <button key={id} type="button" onClick={() => setRel(id)} disabled={!canChoose} aria-pressed={relSubject === id}
                className={`rounded-full px-4 py-2 text-sm font-black transition ${relSubject === id ? "bg-violet-600 text-white shadow" : "bg-violet-50 text-violet-800 hover:bg-violet-100"}`}>
                {id === "pi" ? `☪️ ${L("Pendidikan Islam", "Islamic Education")}` : `🤝 ${L("Pendidikan Moral", "Moral Education")}`}
              </button>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CHALLENGES.map((c) => (
            <button key={c.kind} onClick={() => start("challenge", c.kind)} className={`group rounded-3xl bg-gradient-to-br ${c.c} p-5 text-left text-white shadow-lg transition hover:-translate-y-1`}>
              <div className="text-5xl transition group-hover:scale-110">{c.icon}</div>
              <div className="mt-2 text-xl font-black drop-shadow">{L(c.ms, c.en)}</div>
              <div className="text-sm font-bold opacity-95">{L(c.dMs, c.dEn)}</div>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-2xl font-black">🎮 {L("Permainan Mini", "Mini Games")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {GAMES.filter((g) => !(g.kind === "science" && sciOff)).map((g) => (
            <button key={g.kind} onClick={() => start("game", g.kind)} className="card group p-4 text-left transition hover:-translate-y-1">
              <div className="text-4xl transition group-hover:rotate-12">{g.icon}</div>
              <div className="mt-1 font-black">{L(g.ms, g.en)}</div>
              <div className="text-xs font-bold text-slate-500">{L(g.dMs, g.dEn)}</div>
            </button>
          ))}
        </div>
      </section>
      {board !== "off" && (
        <section className="card p-5">
          <h2 className="text-2xl font-black">🏆 {L("Papan Juara Keluarga", "Family Leaderboard")}</h2>
          <p className="text-sm font-bold text-slate-500">{L("XP minggu ini · hanya untuk keluarga kamu", "This week's XP · family only")}</p>
          <div className="mt-3 space-y-2">
            {board === null ? "…" : board.map((b: any, i: number) => (
              <div key={b.id} className={`flex items-center gap-3 rounded-2xl p-2 ${b.me ? "bg-violet-100" : "bg-indigo-50"}`}>
                <div className="w-8 text-center text-2xl font-black">{["🥇", "🥈", "🥉"][i] ?? i + 1}</div>
                <Avatar config={b.avatar} size={44} />
                <div className="flex-1"><div className="font-black">{b.name}</div><div className="text-xs font-bold text-slate-500">Lv {b.level} · 🔥 {b.streak}</div></div>
                <div className="text-lg font-black text-violet-700">{b.weekXp} XP</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
