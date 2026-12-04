"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import ActivityTable from "@/components/parent/ActivityTable";
import { SUBJECT_IDS } from "@/lib/subjects";
import { subName } from "@/components/parent/ui";

export default function Activity() {
  const { L, lang } = useLang();
  const [kids, setKids] = useState<any[]>([]);
  const [f, setF] = useState({ studentId: "", subject: "", mode: "", from: "", to: "" });
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { api("/parent/overview").then((o) => setKids(o.children)); }, []);
  useEffect(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
    api(`/parent/activity?${q}`).then(setRows);
  }, [f]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{L("Pemantauan Aktiviti", "Activity Monitoring")}</h1>
      <div className="p-card grid gap-2 sm:grid-cols-5">
        <select className="p-input" value={f.studentId} onChange={set("studentId")}><option value="">{L("Semua anak", "All children")}</option>{kids.map((k) => <option key={k.id} value={k.id}>{k.fullName}</option>)}</select>
        <select className="p-input" value={f.subject} onChange={set("subject")}><option value="">{L("Semua subjek", "All subjects")}</option><option value="all">{L("Campuran", "Mixed")}</option>{SUBJECT_IDS.map((s) => <option key={s} value={s}>{subName(s, lang)}</option>)}</select>
        <select className="p-input" value={f.mode} onChange={set("mode")}><option value="">{L("Semua mod", "All modes")}</option><option value="practice">{L("Latihan", "Practice")}</option><option value="exam">{L("Peperiksaan", "Exam")}</option><option value="challenge">{L("Cabaran", "Challenge")}</option><option value="game">{L("Permainan", "Game")}</option></select>
        <input type="date" className="p-input" value={f.from} onChange={set("from")} aria-label="from" />
        <input type="date" className="p-input" value={f.to} onChange={set("to")} aria-label="to" />
      </div>
      {rows ? <ActivityTable rows={rows} showChild /> : <p>…</p>}
    </div>
  );
}
