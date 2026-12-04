"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStudent } from "@/components/StudentContext";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { api } from "@/lib/client/api";
import { SUBJECTS, isEnrichment } from "@/lib/subjects";
import Loading from "@/components/Loading";
import type { SubjectId } from "@/lib/types";

function Learn() {
  const { home } = useStudent();
  const { L, lang } = useLang();
  const fx = useFx();
  const router = useRouter();
  const params = useSearchParams();
  const [year, setYear] = useState<number | null>(null);
  const [subject, setSubject] = useState<SubjectId | null>(null);
  const [topics, setTopics] = useState<any[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!home) return;
    setYear((y) => y ?? home.student.year);
    const s = params.get("subject") as SubjectId | null;
    if (s && home.settings.enabledSubjects.includes(s)) setSubject(s);
  }, [home, params]);
  useEffect(() => {
    if (!subject || !year) return;
    setTopic(null);
    api(`/student/topics?year=${year}&subject=${subject}`).then(setTopics);
  }, [subject, year]);

  if (!home) return <Loading />;
  const years = home.settings.allowLowerYearPractice ? Array.from({ length: home.student.year }, (_, i) => i + 1) : [home.student.year];

  async function start() {
    setBusy(true);
    try {
      const r = await api("/session/start", { body: { mode: "practice", year, subject, topic, difficulty, count: 10 } });
      router.push(`/play/session/${r.id}`);
    } catch (e: any) { fx.toast(e.code === "empty" ? L("Tiada soalan untuk pilihan ini. Cuba pilihan lain!", "No questions for this choice. Try another!") : e.message, "error"); setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h1 className="text-3xl font-black">📚 {L("Mod Latihan", "Practice Mode")}</h1>
        <p className="text-slate-600">{L("Latihan tanpa had! Lihat jawapan dan penerangan selepas setiap soalan.", "Unlimited practice! See the answer and explanation after every question.")}</p>
      </div>

      {years.length > 1 && (
        <section>
          <h2 className="mb-2 font-black">1. {L("Pilih Tahun", "Choose Year")}</h2>
          <div className="flex flex-wrap gap-2">
            {years.map((y) => (
              <button key={y} onClick={() => setYear(y)} className={`btn ${year === y ? "bg-violet-600 text-white" : "bg-white"} px-4 py-2`}>{L("Tahun", "Year")} {y}</button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-black">{years.length > 1 ? 2 : 1}. {L("Pilih Subjek", "Choose Subject")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {home.settings.enabledSubjects.map((id: SubjectId) => {
            const m = SUBJECTS[id];
            return (
              <button key={id} onClick={() => setSubject(id)} className={`card p-4 text-left transition ${subject === id ? "ring-4" : "hover:-translate-y-1"}`} style={{ ["--tw-ring-color" as any]: m.color, borderBottom: `6px solid ${m.color}` }}>
                <div className="text-3xl">{m.icon}</div>
                <div className="font-black">{lang === "ms" ? m.ms : m.en}</div>
                {year && isEnrichment(id, year) && <div className="text-xs font-bold text-amber-600">{L("Pengayaan", "Enrichment")}</div>}
              </button>
            );
          })}
        </div>
      </section>

      {subject && (
        <section>
          <h2 className="mb-2 font-black">{years.length > 1 ? 3 : 2}. {L("Pilih Topik", "Choose Topic")}</h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setTopic(null)} className={`btn px-4 py-2 ${topic === null ? "bg-violet-600 text-white" : "bg-white"}`}>🎲 {L("Semua topik", "All topics")}</button>
            {topics.map((t) => (
              <button key={t.topic} onClick={() => setTopic(t.topic)} className={`btn px-4 py-2 ${topic === t.topic ? "bg-violet-600 text-white" : "bg-white"}`}>
                {t.topic} <span className="text-xs opacity-70">({t.count}{t.accuracy !== null ? ` · ${t.accuracy}%` : ""})</span>
              </button>
            ))}
          </div>
          <h2 className="mb-2 mt-4 font-black">{L("Tahap kesukaran", "Difficulty")}</h2>
          <div className="flex flex-wrap gap-2">
            {[[null, "🎯", L("Semua", "All")], [1, "⭐", L("Mudah", "Easy")], [2, "⭐⭐", L("Sederhana", "Medium")], [3, "⭐⭐⭐", L("Sukar", "Hard")]].map(([d, icon, label]) => (
              <button key={String(d)} onClick={() => setDifficulty(d as number | null)} className={`btn px-4 py-2 ${difficulty === d ? "bg-violet-600 text-white" : "bg-white"}`}>{icon} {label}</button>
            ))}
          </div>
          <button onClick={start} disabled={busy} className="btn-green mt-5 w-full text-xl">▶ {L("Mula Latihan", "Start Practice")}</button>
        </section>
      )}
    </div>
  );
}

export default function LearnPage() {
  return <Suspense fallback={<Loading />}><Learn /></Suspense>;
}
