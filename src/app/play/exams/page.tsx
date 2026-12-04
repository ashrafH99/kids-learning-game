"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStudent } from "@/components/StudentContext";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { api } from "@/lib/client/api";
import { SUBJECTS } from "@/lib/subjects";
import Loading from "@/components/Loading";

export default function Exams() {
  const { home } = useStudent();
  const { L, lang } = useLang();
  const fx = useFx();
  const router = useRouter();
  const [subject, setSubject] = useState<string>("all");
  const [count, setCount] = useState(10);
  const [timer, setTimer] = useState(false);
  const [history, setHistory] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api("/student/exams").then(setHistory); }, []);
  if (!home) return <Loading />;

  const pool = subject === "all" ? home.subjects.reduce((a: number, s: any) => a + s.total, 0) : home.subjects.find((s: any) => s.id === subject)?.total ?? 0;
  const subName = (id: string) => (id === "all" ? L("Semua Subjek", "All Subjects") : lang === "ms" ? SUBJECTS[id as keyof typeof SUBJECTS].ms : SUBJECTS[id as keyof typeof SUBJECTS].en);

  async function start() {
    setBusy(true);
    try {
      const r = await api("/session/start", { body: { mode: "exam", subject, count, timer } });
      router.push(`/play/session/${r.id}`);
    } catch (e: any) { fx.toast(e.message, "error"); setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h1 className="text-3xl font-black">📝 {L("Peperiksaan", "Exams")} — {L("Tahun", "Year")} {home.access?.mainYear ?? home.student.year}</h1>
        <p className="text-slate-600">{L("Jawapan hanya didedahkan selepas kamu hantar. Kemajuan disimpan secara automatik.", "Answers are revealed only after you submit. Progress is saved automatically.")}</p>
        {home.activeExamId && <Link href={`/play/session/${home.activeExamId}`} className="btn-yellow mt-3">⏯ {L("Sambung peperiksaan yang belum selesai", "Resume your unfinished exam")}</Link>}
      </div>
      <div className="card space-y-4 p-5">
        <div>
          <h2 className="mb-2 font-black">{L("Subjek", "Subject")}</h2>
          <div className="flex flex-wrap gap-2">
            {["all", ...home.settings.enabledSubjects].map((id: string) => (
              <button key={id} onClick={() => setSubject(id)} className={`btn px-4 py-2 ${subject === id ? "bg-violet-600 text-white" : "bg-indigo-50"}`}>
                {id === "all" ? "🌈" : SUBJECTS[id as keyof typeof SUBJECTS].icon} {subName(id)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-2 font-black">{L("Bilangan soalan", "Number of questions")}</h2>
          <div className="flex flex-wrap gap-2">
            {[10, 20, 30, 50].map((n) => (
              <button key={n} disabled={pool < n} onClick={() => setCount(n)} className={`btn px-5 py-2 ${count === n ? "bg-violet-600 text-white" : "bg-indigo-50"}`}>{n}</button>
            ))}
          </div>
          <p className="mt-1 text-xs font-bold text-slate-500">{pool} {L("soalan tersedia", "questions available")}{pool < 20 ? " · " + L("Pilih 'Semua Subjek' untuk peperiksaan lebih panjang", "Choose 'All Subjects' for longer exams") : ""}</p>
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-indigo-50 p-3 font-bold">
          <input type="checkbox" checked={timer} onChange={(e) => setTimer(e.target.checked)} className="h-6 w-6 accent-violet-600" />
          ⏱️ {L("Gunakan pemasa", "Use timer")} ({count} {L("minit", "minutes")})
        </label>
        <button onClick={start} disabled={busy || pool < count} className="btn-primary w-full text-xl">🚀 {L("Mula Peperiksaan", "Start Exam")}</button>
      </div>
      <div className="card p-5">
        <h2 className="mb-3 text-xl font-black">📜 {L("Sejarah Peperiksaan", "Exam History")}</h2>
        {!history ? <Loading /> : history.length === 0 ? <p className="text-slate-500">{L("Belum ada peperiksaan.", "No exams yet.")}</p> : (
          <div className="space-y-2">
            {history.map((h) => (
              <Link key={h.id} href={`/play/session/${h.id}`} className="flex items-center gap-3 rounded-2xl bg-indigo-50 p-3 hover:bg-indigo-100">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-black text-white ${h.score >= 80 ? "bg-emerald-500" : h.score >= 50 ? "bg-amber-500" : "bg-rose-500"}`}>{h.score}%</div>
                <div className="flex-1">
                  <div className="font-black">{subName(h.subject)}</div>
                  <div className="text-xs font-bold text-slate-500">{new Date(h.finishedAt).toLocaleString()} · {h.correct}/{h.total} · {Math.round(h.durationSec / 60)} min</div>
                </div>
                <span className="text-sm font-bold text-violet-600">{L("Semak", "Review")} →</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
