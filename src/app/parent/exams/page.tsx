"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import ExamReview from "@/components/parent/ExamReview";
import { Empty, dt, mins, subName } from "@/components/parent/ui";

export default function Exams() {
  const { L, lang } = useLang();
  const [rows, setRows] = useState<any[] | null>(null);
  const [child, setChild] = useState("");
  const [review, setReview] = useState<string | null>(null);
  useEffect(() => { api("/parent/exams").then(setRows); }, []);
  if (!rows) return <p>…</p>;
  const kids = [...new Map(rows.map((r) => [r.studentId, r.student])).entries()];
  const list = rows.filter((r) => !child || r.studentId === child);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{L("Sejarah Peperiksaan", "Examination History")}</h1>
        <select className="p-input w-auto" value={child} onChange={(e) => setChild(e.target.value)}><option value="">{L("Semua anak", "All children")}</option>{kids.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
      </div>
      <div className="p-card overflow-x-auto">
        {list.length === 0 ? <Empty>{L("Belum ada peperiksaan", "No exams yet")}</Empty> : (
          <table className="w-full"><thead><tr><th className="p-th">{L("Tarikh", "Date")}</th><th className="p-th">{L("Anak", "Child")}</th><th className="p-th">{L("Subjek", "Subject")}</th><th className="p-th">{L("Tahun", "Year")}</th><th className="p-th">{L("Markah", "Marks")}</th><th className="p-th">%</th><th className="p-th">{L("Betul", "Correct")}</th><th className="p-th">{L("Salah", "Incorrect")}</th><th className="p-th">{L("Masa", "Time")}</th><th className="p-th"></th></tr></thead>
            <tbody>{list.map((e) => (
              <tr key={e.id} className="border-t border-slate-100"><td className="p-td whitespace-nowrap">{dt(e.finishedAt)}</td><td className="p-td">{e.student}</td><td className="p-td">{subName(e.subject, lang)}</td><td className="p-td">{e.year}</td><td className="p-td">{e.correct}/{e.total}</td><td className={`p-td font-bold ${e.score >= 80 ? "text-emerald-600" : e.score >= 50 ? "text-amber-600" : "text-rose-600"}`}>{e.score}%</td><td className="p-td">{e.correct}</td><td className="p-td">{e.incorrect}</td><td className="p-td">{mins(e.durationSec)}</td><td className="p-td"><button className="p-btn-ghost" onClick={() => setReview(e.id)}>{L("Semak", "Review")}</button></td></tr>
            ))}</tbody></table>
        )}
      </div>
      {review && <ExamReview id={review} onClose={() => setReview(null)} />}
    </div>
  );
}
