"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { Modal, dt, mins, subName } from "./ui";

export default function ExamReview({ id, onClose }: { id: string; onClose: () => void }) {
  const { L, lang } = useLang();
  const [r, setR] = useState<any>(null);
  useEffect(() => { api(`/parent/exams/${id}`).then(setR); }, [id]);
  const fmt = (a: string, type?: string) => {
    if (type === "tf") return a === "true" ? "Betul/True" : a === "false" ? "Salah/False" : a;
    if (type === "match" && a?.startsWith("{")) { try { return Object.entries(JSON.parse(a)).map(([x, y]) => `${x} → ${y}`).join(" · "); } catch { /* */ } }
    return a || "—";
  };
  return (
    <Modal onClose={onClose} wide>
      {!r ? "…" : (
        <div>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold">{r.studentName} · {subName(r.subject, lang)} · {L("Tahun", "Year")} {r.year}</h3>
              <p className="text-sm text-slate-500">{dt(r.finishedAt)} · {r.correct}/{r.total} ({r.score}%) · {mins(r.durationSec || 0)}</p>
            </div>
            <button className="p-btn-ghost" onClick={onClose}>✕</button>
          </div>
          <div className="mt-4 space-y-2">
            {r.review.map((x: any) => (
              <div key={x.idx} className={`rounded-lg border-l-4 p-3 text-sm ${x.correct ? "border-emerald-400 bg-emerald-50" : "border-rose-400 bg-rose-50"}`}>
                <div className="text-xs text-slate-500">#{x.idx + 1} · {x.topic}</div>
                <div className="font-semibold">{x.question}</div>
                <div>{L("Jawapan anak", "Child's answer")}: <b>{fmt(x.yourAnswer, x.type)}</b> {x.correct ? "✅" : "❌"}</div>
                {!x.correct && <div className="text-emerald-700">{L("Jawapan betul", "Correct")}: <b>{fmt(x.correctAnswer, x.type)}</b></div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
