"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { SUBJECT_IDS } from "@/lib/subjects";
import { Empty, Modal, subName } from "@/components/parent/ui";

const TEMPLATE = `year,subject,topic,subtopic,difficulty,type,question,options,answer,explanation
3,mt,Pecahan,Pecahan setara,2,mcq,"Pecahan manakah setara dengan 1/2?",2/4;1/3;3/4;2/3,2/4,"2/4 dipermudahkan menjadi 1/2."
2,en,Grammar,Plurals,1,fill,"One child, two ___",,children,"Child is irregular: children."
4,sn,Haiwan,Tabiat makan,1,tf,"Lembu ialah herbivor.",,true,"Lembu makan tumbuhan sahaja."
1,bm,Kosa Kata,Warna,1,match,"Padankan benda dengan warnanya.",langit=biru;daun=hijau,,"Kenal warna."
`;

const blank = { year: 1, subject: "mt", topic: "", subtopic: "", difficulty: 1, type: "mcq", question: "", options: "", answer: "", explanation: "", reference: "", verified: false };

export default function Questions() {
  const { L, lang } = useLang();
  const [f, setF] = useState({ year: "", subject: "", q: "" });
  const [rows, setRows] = useState<any[] | null>(null);
  const [edit, setEdit] = useState<any>(null);
  const [importing, setImporting] = useState(false);
  const load = () => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
    api(`/parent/questions?${q}`).then(setRows);
  };
  useEffect(load, [f]);

  async function toggle(q: any) { await api(`/parent/questions/${q.id}`, { method: "PATCH", body: { enabled: !q.enabled } }); load(); }
  async function del(q: any) { if (confirm(L("Padam soalan ini?", "Delete this question?"))) { await api(`/parent/questions/${q.id}`, { method: "DELETE" }); load(); } }
  const typeName: Record<string, string> = { mcq: L("Aneka pilihan", "Multiple choice"), tf: L("Betul/Salah", "True/False"), fill: L("Isi tempat kosong", "Fill in blank"), match: L("Padanan", "Matching") };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">{L("Bank Soalan", "Question Bank")}</h1>
          <p className="text-sm text-slate-500">{L("Semua soalan sampel ditanda ‘belum disahkan’ — rujukan DSKP perlu disemak oleh guru.", "All sample questions are flagged ‘unverified’ — DSKP references need teacher verification.")}</p>
          <p className="text-xs text-slate-500">{L("Soalan sampel dikongsi oleh semua keluarga: mengedit akan mencipta salinan untuk keluarga anda; memadam/mematikan hanya menyembunyikannya untuk anak-anak anda. Soalan yang anda tambah adalah peribadi.", "Sample questions are shared by all families: editing one makes your family's own copy; deleting or switching off only hides it for your children. Questions you add are private to your family.")}</p>
        </div>
        <div className="flex gap-2">
          <button className="p-btn-ghost" onClick={() => setImporting(true)}>⬆ {L("Import CSV", "Import CSV")}</button>
          <button className="p-btn" onClick={() => setEdit({ ...blank })}>+ {L("Tambah soalan", "Add question")}</button>
        </div>
      </div>
      <div className="p-card grid gap-2 sm:grid-cols-3">
        <select className="p-input" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}><option value="">{L("Semua tahun", "All years")}</option>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>{L("Tahun", "Year")} {y}</option>)}</select>
        <select className="p-input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}><option value="">{L("Semua subjek", "All subjects")}</option>{SUBJECT_IDS.map((s) => <option key={s} value={s}>{subName(s, lang)}</option>)}</select>
        <input className="p-input" placeholder={L("Cari…", "Search…")} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      </div>
      <p className="text-sm text-slate-500">{rows?.length ?? 0} {L("soalan", "questions")}</p>
      <div className="p-card overflow-x-auto">
        {!rows ? "…" : rows.length === 0 ? <Empty>{L("Tiada soalan", "No questions")}</Empty> : (
          <table className="w-full"><thead><tr><th className="p-th">{L("Tahun", "Yr")}</th><th className="p-th">{L("Subjek", "Subject")}</th><th className="p-th">{L("Topik", "Topic")}</th><th className="p-th">{L("Soalan", "Question")}</th><th className="p-th">{L("Jenis", "Type")}</th><th className="p-th">{L("Aras", "Diff")}</th><th className="p-th">{L("Rujukan", "Ref")}</th><th className="p-th">{L("Aktif", "On")}</th><th className="p-th"></th></tr></thead>
            <tbody>{rows.slice(0, 300).map((q) => (
              <tr key={q.id} className={`border-t border-slate-100 ${q.enabled ? "" : "opacity-50"}`}>
                <td className="p-td">{q.year}</td><td className="p-td whitespace-nowrap">{subName(q.subject, lang)}</td><td className="p-td">{q.topic}<div className="text-xs text-slate-400">{q.subtopic}</div><span className={`mt-1 inline-block rounded px-1 text-[10px] font-semibold ${q.shared ? "bg-slate-100 text-slate-500" : "bg-indigo-100 text-indigo-700"}`}>{q.shared ? L("Sampel", "Sample") : L("Keluarga anda", "Your family")}</span></td>
                <td className="p-td max-w-md">{q.question}<div className="text-xs text-emerald-700">✓ {q.type === "tf" ? q.answer : q.type === "match" ? q.options.join(", ") : q.answer.split("~").join(" / ")}</div></td>
                <td className="p-td text-xs">{typeName[q.type]}</td><td className="p-td">{"⭐".repeat(q.difficulty)}</td>
                <td className="p-td text-xs">{q.verified ? <span className="text-emerald-600">✔ {L("Disahkan", "Verified")}</span> : <span className="text-amber-600" title={q.reference}>⚠ {L("Belum disahkan", "Unverified")}</span>}</td>
                <td className="p-td"><input type="checkbox" checked={q.enabled} onChange={() => toggle(q)} /></td>
                <td className="p-td whitespace-nowrap"><button className="p-btn-ghost px-2 py-1" onClick={() => setEdit({ ...q, options: q.options.join(";") })}>✏️</button> <button className="p-btn-ghost px-2 py-1" onClick={() => del(q)}>🗑</button></td>
              </tr>
            ))}</tbody></table>
        )}
        {rows && rows.length > 300 && <p className="mt-2 text-xs text-slate-500">{L("Menunjukkan 300 pertama — gunakan penapis.", "Showing first 300 — use the filters.")}</p>}
      </div>
      {edit && <EditQuestion q={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
      {importing && <ImportCsv onClose={() => setImporting(false)} onDone={load} />}
    </div>
  );
}

function EditQuestion({ q, onClose, onDone }: { q: any; onClose: () => void; onDone: () => void }) {
  const { L, lang } = useLang();
  const [f, setF] = useState(q);
  const [err, setErr] = useState("");
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...f, year: Number(f.year), difficulty: Number(f.difficulty), options: String(f.options || "") };
    try {
      if (q.id) await api(`/parent/questions/${q.id}`, { method: "PATCH", body }); else await api("/parent/questions", { body });
      onDone();
    } catch (e: any) { setErr(e.message); }
  }
  const help: Record<string, string> = {
    mcq: L("Pilihan dipisahkan dengan ; — jawapan mesti sama dengan salah satu pilihan.", "Options separated by ; — answer must match one option exactly."),
    tf: L("Jawapan: true atau false. Biarkan pilihan kosong.", "Answer: true or false. Leave options empty."),
    fill: L("Jawapan yang diterima dipisahkan dengan ~ (cth. 0.7~0,7). Biarkan pilihan kosong.", "Accepted answers separated by ~ (e.g. 0.7~0,7). Leave options empty."),
    match: L("Pilihan: kiri=kanan;kiri=kanan. Biarkan jawapan kosong.", "Options: left=right;left=right. Leave answer empty."),
  };
  return (
    <Modal onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-3">
        <h3 className="text-lg font-bold">{q.id ? L("Sunting soalan", "Edit question") : L("Tambah soalan", "Add question")}</h3>
        <div className="grid gap-2 sm:grid-cols-4">
          <label className="text-sm font-semibold">{L("Tahun", "Year")}<select className="p-input mt-1" value={f.year} onChange={set("year")}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y}>{y}</option>)}</select></label>
          <label className="text-sm font-semibold">{L("Subjek", "Subject")}<select className="p-input mt-1" value={f.subject} onChange={set("subject")} disabled={!!q.id}>{SUBJECT_IDS.map((s) => <option key={s} value={s}>{subName(s, lang)}</option>)}</select></label>
          <label className="text-sm font-semibold">{L("Jenis", "Type")}<select className="p-input mt-1" value={f.type} onChange={set("type")}><option value="mcq">MCQ</option><option value="tf">True/False</option><option value="fill">Fill blank</option><option value="match">Matching</option></select></label>
          <label className="text-sm font-semibold">{L("Kesukaran", "Difficulty")}<select className="p-input mt-1" value={f.difficulty} onChange={set("difficulty")}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option></select></label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm font-semibold">{L("Topik", "Topic")}<input className="p-input mt-1" value={f.topic} onChange={set("topic")} required /></label>
          <label className="text-sm font-semibold">{L("Subtopik", "Subtopic")}<input className="p-input mt-1" value={f.subtopic} onChange={set("subtopic")} /></label>
        </div>
        <label className="block text-sm font-semibold">{L("Soalan", "Question")}<textarea className="p-input mt-1" rows={2} value={f.question} onChange={set("question")} required /></label>
        <label className="block text-sm font-semibold">{L("Pilihan", "Options")}<input className="p-input mt-1" value={f.options} onChange={set("options")} /></label>
        <label className="block text-sm font-semibold">{L("Jawapan betul", "Correct answer")}<input className="p-input mt-1" value={f.answer} onChange={set("answer")} /></label>
        <p className="text-xs text-slate-500">ℹ️ {help[f.type]}</p>
        <label className="block text-sm font-semibold">{L("Penerangan", "Explanation")}<textarea className="p-input mt-1" rows={2} value={f.explanation} onChange={set("explanation")} /></label>
        <label className="block text-sm font-semibold">{L("Rujukan kurikulum (DSKP)", "Curriculum reference (DSKP)")}<input className="p-input mt-1" value={f.reference} onChange={set("reference")} placeholder={L("cth. DSKP Matematik Tahun 3, SP 3.1.1", "e.g. DSKP Matematik Year 3, SP 3.1.1")} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.verified} onChange={set("verified")} /> {L("Rujukan telah disahkan oleh guru", "Reference verified by a teacher")}</label>
        {err && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="p-btn-ghost" onClick={onClose}>{L("Batal", "Cancel")}</button><button className="p-btn">{L("Simpan", "Save")}</button></div>
      </form>
    </Modal>
  );
}

function ImportCsv({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { L } = useLang();
  const [csv, setCsv] = useState("");
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState("");
  async function run() {
    setErr("");
    try { const r = await api("/parent/questions/import", { body: { csv } }); setRes(r); onDone(); } catch (e: any) { setErr(e.message); }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    a.download = "eduquest-questions-template.csv";
    a.click();
  }
  return (
    <Modal onClose={onClose} wide>
      <h3 className="text-lg font-bold">{L("Import soalan dari CSV", "Import questions from CSV")}</h3>
      <p className="mt-1 text-sm text-slate-500">{L("Lajur: year, subject (bm/en/mt/sn/sj/pi/pm), topic, subtopic, difficulty, type, question, options, answer, explanation", "Columns: year, subject (bm/en/mt/sn/sj/pi/pm), topic, subtopic, difficulty, type, question, options, answer, explanation")}</p>
      <div className="mt-3 flex gap-2">
        <button className="p-btn-ghost" onClick={download}>⬇ {L("Muat turun templat", "Download template")}</button>
        <label className="p-btn-ghost cursor-pointer">📂 {L("Pilih fail", "Choose file")}<input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setCsv(await file.text()); }} /></label>
      </div>
      <textarea className="p-input mt-3 font-mono text-xs" rows={8} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={TEMPLATE} />
      {err && <p className="mt-2 rounded bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
      {res && (
        <div className="mt-2 rounded bg-slate-50 p-3 text-sm">
          ✅ {res.added} {L("ditambah", "added")} · ⏭ {res.skipped} {L("pendua dilangkau", "duplicates skipped")} · ⚠ {res.errorCount} {L("ralat", "errors")}
          {res.errors.map((e: string) => <div key={e} className="text-xs text-rose-600">{e}</div>)}
        </div>
      )}
      <div className="mt-3 flex justify-end gap-2"><button className="p-btn-ghost" onClick={onClose}>{L("Tutup", "Close")}</button><button className="p-btn" disabled={!csv.trim()} onClick={run}>{L("Import", "Import")}</button></div>
    </Modal>
  );
}
