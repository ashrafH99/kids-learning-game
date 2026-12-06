"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SCHOOL_YEARS, SUBJECT_IDS } from "@/lib/subjects";
import { Modal, subName } from "@/components/parent/ui";
import { TIERS, call, tierName } from "../adminApi";
import { ExtraEditor, QuestionPreview } from "../media";

const TEMPLATE = `year,subject,topic,subtopic,difficulty,type,question,options,answer,explanation,tier,extra
3,mt,Pecahan,Pecahan setara,2,mcq,"Pecahan manakah setara dengan 1/2?",2/4;1/3;3/4;2/3,2/4,"2/4 dipermudahkan menjadi 1/2.",normal,
2,en,Grammar,Plurals,1,fill,"One child, two ___",,children,"Child is irregular: children.",premium,
4,sn,Haiwan,Tabiat makan,1,tf,"Lembu ialah herbivor.",,true,"Lembu makan tumbuhan sahaja.",pro,
1,bm,Kosa Kata,Warna,1,match,"Padankan benda dengan warnanya.",langit=biru;daun=hijau,,"Kenal warna.",normal,
1,mt,Nombor Bulat,Membilang,1,mcq,"Berapakah bilangan epal?",4;5;6;7,5,"Kira satu demi satu: 5 biji epal.",normal,"{""visual"":{""k"":""count"",""items"":[{""e"":""🍎"",""n"":5}]},""check"":""count"",""format"":""count_select""}"
2,mt,Nombor Bulat,Susun nombor,1,order,"Susun nombor dari yang terkecil.",12;25;38;41,,"12 < 25 < 38 < 41",normal,"{""join"":"", "",""format"":""number_order""}"
`;
const blank = { year: 1, subject: "mt", topic: "", subtopic: "", difficulty: 1, type: "mcq", question: "", options: "", answer: "", explanation: "", reference: "", verified: false, tier: "normal" };
const typeName: Record<string, string> = { mcq: "Multiple choice", tf: "True/False", fill: "Fill in blank", match: "Matching", order: "Put in order", spot: "Spot the mistake", numberline: "Number line" };
const tierStyle: Record<string, string> = { normal: "bg-gray-100 text-gray-700", premium: "bg-amber-100 text-amber-800", pro: "bg-violet-100 text-violet-800" };
type Summary = { limits: Record<string, number>; subjects: string[]; years: number[]; rows: { subject: string; year: number; normal: number; premium: number; pro: number; available: Record<string, number>; inactive: number }[] };

export default function QuestionBankAdmin() {
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");
  const [f, setF] = useState({ year: "", subject: "", tier: "", q: "" });
  const [rows, setRows] = useState<any[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [edit, setEdit] = useState<any>(null);
  const [importing, setImporting] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
      const [r, s] = await Promise.all([call(`/admin/questions?${q}`), call("/admin/questions/summary")]);
      setRows(r); setSummary(s); setState("ready"); setErr("");
    } catch (e: any) { if (e.status === 401) setState("denied"); else setErr(e.message); }
  }, [f]);
  useEffect(() => { load(); }, [load]);

  async function patch(q: any, body: any) {
    setErr("");
    try { await call(`/admin/questions/${q.id}`, { method: "PATCH", body: JSON.stringify(body) }); } catch (e: any) { setErr(e.message); }
    load();
  }
  async function del(q: any) {
    if (!confirm("Delete this question from the bank? Children in every tier will stop seeing it.")) return;
    try { await call(`/admin/questions/${q.id}`, { method: "DELETE" }); } catch (e: any) { setErr(e.message); }
    load();
  }

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16">
        <Link href="/admin" className="text-sm text-gray-500 hover:text-black">← Owner Control Panel</Link>
        <header className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">QUESTION BANK</h1>
          <span className="whitespace-nowrap rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-700">Super Admin Only</span>
        </header>

        {state === "loading" && <p className="mt-12 text-gray-400">Loading…</p>}
        {state === "denied" && <p className="mt-12 text-gray-500">Please <Link href="/admin" className="font-semibold text-black underline">log in as the owner</Link> first.</p>}
        {state === "ready" && (
          <>
            <p className="mt-6 max-w-3xl text-gray-500">
              Every subject has a separate bank for each school year (for example Mathematics Year 1, Mathematics Year 2…). Limits apply to each bank on its own.
              Each parent sees only their tier and the tiers below it, up to the tier&apos;s limit per subject, per school year:
              {" "}{TIERS.map((t, i) => <span key={t.id}><b className="text-black">{t.name}</b> {t.limit.toLocaleString("en-US")}{i < TIERS.length - 1 ? ", " : "."}</span>)}
              {" "}Assign parents a tier on the <Link href="/admin" className="font-semibold text-black underline">Control Panel</Link>.
            </p>

            {summary && <TierTable summary={summary} open={(subject, year) => { setF({ ...f, subject, year: String(year), tier: "" }); setTimeout(() => document.getElementById("questions")?.scrollIntoView({ behavior: "smooth" }), 50); }} />}

            <div id="questions" className="mt-10 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-black tracking-tight">{f.subject && f.year ? `${subName(f.subject, "en")} · Year ${f.year} bank` : "Questions"}</h2>
              <div className="flex flex-wrap gap-2">
                <Link className="p-btn-ghost" href="/admin/drafts">✨ AI drafts</Link>
                <Link className="p-btn-ghost" href="/admin/images">🖼 Pictures</Link>
                <button className="p-btn-ghost" onClick={() => setImporting(true)}>⬆ Import CSV</button>
                <button className="p-btn !bg-black hover:!bg-gray-800" onClick={() => setEdit({ ...blank, subject: f.subject || blank.subject, year: Number(f.year) || blank.year, tier: f.tier || blank.tier })}>+ Add question</button>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-4">
              <select className="p-input" aria-label="Year" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}><option value="">All years</option>{(summary?.years || []).map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
              <select className="p-input" aria-label="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}><option value="">All subjects</option>{(summary?.subjects || SUBJECT_IDS).map((s) => <option key={s} value={s}>{subName(s, "en")}</option>)}</select>
              <select className="p-input" aria-label="Tier" value={f.tier} onChange={(e) => setF({ ...f, tier: e.target.value })}><option value="">All tiers</option>{TIERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
              <input className="p-input" placeholder="Search…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
            </div>
            {err && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
            <p className="mt-3 text-sm text-gray-500">{rows?.length ?? 0} questions</p>
            <div className="mt-2 overflow-x-auto border-t border-gray-200">
              {rows && rows.length === 0 ? <p className="py-8 text-center text-gray-400">No questions match.</p> : (
                <table className="w-full">
                  <thead><tr><th className="p-th">Year</th><th className="p-th">Subject</th><th className="p-th">Question</th><th className="p-th">Type</th><th className="p-th">Tier</th><th className="p-th">On</th><th className="p-th"></th></tr></thead>
                  <tbody>{(rows || []).slice(0, 300).map((q) => (
                    <tr key={q.id} className={`border-t border-gray-100 ${q.enabled ? "" : "opacity-50"}`}>
                      <td className="p-td">{q.year}</td>
                      <td className="p-td whitespace-nowrap">{subName(q.subject, "en")}<div className="text-xs text-gray-400">{q.topic}</div></td>
                      <td className="p-td max-w-md">{q.question}{q.extra?.kbat && <span className="ml-1 rounded-full bg-fuchsia-100 px-1.5 text-[10px] font-bold text-fuchsia-700">KBAT</span>}{(q.extra?.visual || q.extra?.image || q.extra?.opt || q.extra?.optImg) && <span className="ml-1" title="Has a picture">🖼</span>}<div className="text-xs text-emerald-700">✓ {q.type === "tf" ? q.answer : q.type === "match" || q.type === "order" ? q.options.join(q.type === "order" ? " → " : ", ") : q.type === "spot" ? q.options[Number(q.answer)] : q.answer.split("~").join(" / ")}</div></td>
                      <td className="p-td text-xs">{typeName[q.type]}</td>
                      <td className="p-td">
                        <select aria-label="Question tier" className={`rounded-md px-2 py-1 text-xs font-semibold ${tierStyle[q.tier]}`} value={q.tier} onChange={(e) => patch(q, { tier: e.target.value })}>
                          {TIERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </td>
                      <td className="p-td"><input type="checkbox" aria-label="Enabled" checked={q.enabled} onChange={() => patch(q, { enabled: !q.enabled })} /></td>
                      <td className="p-td whitespace-nowrap"><button className="p-btn-ghost px-2 py-1" aria-label="Edit" onClick={() => setEdit({ ...q, options: q.options.join(";") })}>✏️</button> <button className="p-btn-ghost px-2 py-1" aria-label="Delete" onClick={() => del(q)}>🗑</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
              {rows && rows.length > 300 && <p className="mt-2 text-xs text-gray-500">Showing the first 300. Use the filters to narrow down.</p>}
            </div>
          </>
        )}
      </div>
      {edit && <EditQuestion q={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
      {importing && <ImportCsv onClose={() => setImporting(false)} onDone={load} />}
    </main>
  );
}

/** One cell per bank (subject × school year): what each tier gets from it. Click a cell to open that bank. */
function TierTable({ summary, open }: { summary: Summary; open: (subject: string, year: number) => void }) {
  const cell = (sub: string, year: number) => summary.rows.find((r) => r.subject === sub && r.year === year)!;
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-black tracking-tight">Banks by subject and school year</h2>
      <p className="mt-1 text-sm text-gray-500">Each cell is a separate bank. Numbers are counted from the questions stored in the database: how many active questions a family on each tier really gets from that bank, against the target (a tier includes the tiers below it). Click a bank to manage its questions.</p>
      {(() => {
        const full = summary.rows.filter((r) => TIERS.every((t) => r.available[t.id] >= t.limit)).length;
        return <p className={`mt-2 text-sm font-semibold ${full === summary.rows.length ? "text-green-700" : "text-amber-700"}`}>{full} of {summary.rows.length} banks are full.</p>;
      })()}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr><th className="p-th">Subject</th>{summary.years.map((y) => <th key={y} className="p-th text-center">Year {y}</th>)}</tr></thead>
          <tbody>{summary.subjects.map((s) => (
            <tr key={s} className="border-t border-gray-100">
              <td className="p-td whitespace-nowrap font-semibold">{subName(s, "en")}</td>
              {summary.years.map((y) => {
                const c = cell(s, y);
                return (
                  <td key={y} className="p-1 text-center tabular-nums">
                    <button onClick={() => open(s, y)} aria-label={`${subName(s, "en")} Year ${y} bank`} className="w-full rounded-lg px-2 py-1.5 hover:bg-gray-100">
                      {TIERS.map((t) => {
                        const have = c.available[t.id];
                        return <div key={t.id} className="whitespace-nowrap text-xs"><span className="text-gray-400">{t.name}</span> <span className={have >= t.limit ? "text-green-700" : "font-bold text-amber-700"}>{have}</span><span className="text-gray-400">/{t.limit}</span></div>;
                      })}
                      {c.inactive > 0 && <div className="text-[10px] text-gray-400">{c.inactive} switched off</div>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

function EditQuestion({ q, onClose, onDone }: { q: any; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState(q);
  const [err, setErr] = useState("");
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...f, year: Number(f.year), difficulty: Number(f.difficulty) || 1, options: String(f.options || "") };
    delete body.id; delete body.source; delete body.updatedAt; delete body.ownerId; delete body.lang;
    body.extra = f.extra ?? null;
    try {
      if (q.id) await call(`/admin/questions/${q.id}`, { method: "PATCH", body: JSON.stringify(body) });
      else await call("/admin/questions", { method: "POST", body: JSON.stringify(body) });
      onDone();
    } catch (e: any) { setErr(e.message); }
  }
  const help: Record<string, string> = {
    mcq: "Options separated by ; and the answer must match one option exactly.",
    tf: "Answer: true or false. Leave options empty.",
    fill: "Accepted answers separated by ~ (e.g. 0.7~0,7). Leave options empty.",
    match: "Options: left=right;left=right. Leave the answer empty.",
    order: "Options: the items IN THE CORRECT ORDER separated by ; (the game shuffles them). Leave the answer empty.",
    spot: "Options: the parts separated by ; with exactly one wrong. Answer: the position of the wrong part, counting from 0.",
    numberline: "Answer: the number. Set the line under Advanced (JSON), e.g. {\"line\":{\"min\":0,\"max\":20,\"step\":1}}.",
  };
  const optList = String(f.options || "").split(";").map((o: string) => o.trim()).filter(Boolean);
  return (
    <Modal onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-3">
        <h3 className="text-lg font-bold">{q.id ? "Edit question" : "Add question"}</h3>
        <div className="grid gap-2 sm:grid-cols-5">
          <label className="text-sm font-semibold">Year<select className="p-input mt-1" value={f.year} onChange={set("year")}>{SCHOOL_YEARS.map((y) => <option key={y}>{y}</option>)}</select></label>
          <label className="text-sm font-semibold">Subject<select className="p-input mt-1" value={f.subject} onChange={set("subject")} disabled={!!q.id}>{SUBJECT_IDS.map((s) => <option key={s} value={s}>{subName(s, "en")}</option>)}</select></label>
          <label className="text-sm font-semibold">Type<select className="p-input mt-1" value={f.type} onChange={set("type")}>{Object.entries(typeName).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="text-sm font-semibold">Difficulty<select className="p-input mt-1" value={f.difficulty} onChange={set("difficulty")}><option value={1}>1 · Easy</option><option value={2}>2 · Medium</option><option value={3}>3 · Hard / KBAT</option></select></label>
          <label className="text-sm font-semibold">Tier<select className="p-input mt-1" value={f.tier} onChange={set("tier")}>{TIERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm font-semibold">Topic<input className="p-input mt-1" value={f.topic} onChange={set("topic")} required /></label>
          <label className="text-sm font-semibold">Subtopic<input className="p-input mt-1" value={f.subtopic} onChange={set("subtopic")} /></label>
        </div>
        <label className="block text-sm font-semibold">Question<textarea className="p-input mt-1" rows={2} value={f.question} onChange={set("question")} required /></label>
        <label className="block text-sm font-semibold">Options<input className="p-input mt-1" value={f.options} onChange={set("options")} /></label>
        <label className="block text-sm font-semibold">Correct answer<input className="p-input mt-1" value={f.answer} onChange={set("answer")} /></label>
        <p className="text-xs text-gray-500">ℹ️ {help[f.type]}</p>
        <label className="block text-sm font-semibold">Explanation<textarea className="p-input mt-1" rows={2} value={f.explanation} onChange={set("explanation")} /></label>
        <ExtraEditor value={f.extra} type={f.type} options={optList} onChange={(extra) => setF({ ...f, extra })} />
        <div><p className="mb-1 text-sm font-semibold">Preview</p><QuestionPreview q={{ type: f.type, question: f.question, options: optList, answer: String(f.answer || ""), extra: f.extra }} /></div>
        <label className="block text-sm font-semibold">Curriculum reference (DSKP)<input className="p-input mt-1" value={f.reference} onChange={set("reference")} placeholder="e.g. DSKP Matematik Year 3, SP 3.1.1" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.verified} onChange={set("verified")} /> Reference verified by a teacher</label>
        {err && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="p-btn-ghost" onClick={onClose}>Cancel</button><button className="p-btn !bg-black hover:!bg-gray-800">Save</button></div>
      </form>
    </Modal>
  );
}

function ImportCsv({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [csv, setCsv] = useState("");
  const [tier, setTier] = useState("normal");
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState("");
  async function run() {
    setErr("");
    try { setRes(await call("/admin/questions/import", { method: "POST", body: JSON.stringify({ csv, tier }) })); onDone(); } catch (e: any) { setErr(e.message); }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    a.download = "eduquest-questions-template.csv";
    a.click();
  }
  return (
    <Modal onClose={onClose} wide>
      <h3 className="text-lg font-bold">Import questions from CSV</h3>
      <p className="mt-1 text-sm text-gray-500">Columns: year, subject (bm/en/mt/sn/sj/pi/pm), topic, subtopic, type (mcq/tf/fill/match/order/spot/numberline), question, options, answer, explanation, and optionally difficulty (1–3), tier (normal/premium/pro) and extra (JSON: pictures, passage, learning standard, KBAT — see the template).</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="p-btn-ghost" onClick={download}>⬇ Download template</button>
        <label className="p-btn-ghost cursor-pointer">📂 Choose file<input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setCsv(await file.text()); }} /></label>
        <label className="ml-auto flex items-center gap-2 text-sm">Rows without a tier go to
          <select className="p-input w-auto" value={tier} onChange={(e) => setTier(e.target.value)}>{TIERS.map((t) => <option key={t.id} value={t.id}>{tierName(t.id)}</option>)}</select>
        </label>
      </div>
      <textarea className="p-input mt-3 font-mono text-xs" rows={8} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={TEMPLATE} />
      {err && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      {res && (
        <div className="mt-2 rounded bg-gray-50 p-3 text-sm">
          ✅ {res.added} added · ⏭ {res.skipped} duplicates skipped · ⚠ {res.errorCount} errors
          {res.errors.map((e: string) => <div key={e} className="text-xs text-red-600">{e}</div>)}
        </div>
      )}
      <div className="mt-3 flex justify-end gap-2"><button className="p-btn-ghost" onClick={onClose}>Close</button><button className="p-btn !bg-black hover:!bg-gray-800" disabled={!csv.trim()} onClick={run}>Import</button></div>
    </Modal>
  );
}
