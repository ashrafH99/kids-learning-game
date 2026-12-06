"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SCHOOL_YEARS, SUBJECT_IDS } from "@/lib/subjects";
import { FORMATS } from "@/lib/qformat";
import { Modal, subName } from "@/components/parent/ui";
import { TIERS, call, tierName } from "../adminApi";
import { ExtraEditor, QuestionPreview } from "../media";

type Draft = {
  id: string; status: "pending" | "approved" | "rejected"; createdAt: string; tier: string; model: string; issues: string[]; reason?: string; questionId?: string;
  params: { subject: string; year: number; topic: string; std: string; difficulty: number; format: string; tier: string };
  q: { topic: string; subtopic: string; difficulty: number; type: string; question: string; options: string[]; answer: string; explanation: string; extra?: any };
};
type Status = { configured: boolean; model: string; help?: string };

/**
 * AI question drafts: the Super Admin asks the AI for KSSR-style questions, then reviews each
 * one (approve, edit, reject, regenerate). Nothing reaches children until it is approved.
 */
export default function DraftsAdmin() {
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [data, setData] = useState<{ drafts: Draft[]; counts: Record<string, number>; ai: Status } | null>(null);
  const [form, setForm] = useState({ subject: "mt", year: "1", topic: "", std: "", difficulty: "2", format: "auto", tier: "normal", count: "5", note: "" });
  const [busy, setBusy] = useState<string>("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    try { setData(await call(`/admin/drafts?status=${tab}`)); setState("ready"); }
    catch (e: any) { if (e.status === 401) setState("denied"); else { setErr(e.message); setState("ready"); } }
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy("generate"); setErr(""); setMsg("");
    try {
      const r = await call("/admin/drafts/generate", { method: "POST", body: JSON.stringify({ ...form, year: Number(form.year), difficulty: Number(form.difficulty), count: Number(form.count) }) });
      setMsg(`${r.drafts.length} draft(s) ready for review (${r.ok} passed every check). Nothing is published until you approve it.`);
      setTab("pending");
    } catch (e: any) { setErr(e.message); }
    setBusy(""); load();
  }
  async function act(d: Draft, what: "approve" | "reject" | "regenerate", body: any = {}) {
    setBusy(d.id + what); setErr(""); setMsg("");
    try {
      await call(`/admin/drafts/${d.id}/${what}`, { method: "POST", body: JSON.stringify(body) });
      setMsg(what === "approve" ? "Approved and added to the Question Bank." : what === "reject" ? "Rejected." : "A new version was written. Review it below.");
    } catch (e: any) {
      // Full bank: the question can still be added switched off, then swapped in from the Question Bank.
      if (what === "approve" && e.status === 409 && /full/i.test(e.message) && confirm(`${e.message}\n\nAdd it to the bank switched OFF instead? You can switch it on in the Question Bank after switching another question off.`)) {
        try { await call(`/admin/drafts/${d.id}/approve`, { method: "POST", body: JSON.stringify({ ...body, enabled: false }) }); setMsg("Approved and added to the Question Bank, switched off."); }
        catch (e2: any) { setErr(e2.message); }
      } else setErr(e.message);
    }
    setBusy(""); load();
  }
  const set = (k: keyof typeof form) => (e: any) => setForm({ ...form, [k]: e.target.value });

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16">
        <Link href="/admin/questions" className="text-sm text-gray-500 hover:text-black">← Question Bank</Link>
        <header className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">AI QUESTION DRAFTS</h1>
          <span className="whitespace-nowrap rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-700">Super Admin Only</span>
        </header>
        {state === "loading" && <p className="mt-12 text-gray-400">Loading…</p>}
        {state === "denied" && <p className="mt-12 text-gray-500">Please <Link href="/admin" className="font-semibold text-black underline">log in as the owner</Link> first.</p>}
        {state === "ready" && data && (
          <>
            <p className="mt-6 max-w-3xl text-gray-500">
              The AI writes KSSR-style practice questions as <b className="text-black">drafts</b>. Every draft is checked automatically (answer key, pictures match the answer, duplicates, no &quot;UASA&quot; labels)
              and stays hidden from children until you approve it. Questions are practice material aligned to KSSR learning standards, not official exam questions.
            </p>
            {!data.ai.configured && (
              <div data-testid="ai-setup" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                <b>AI generation is not connected.</b> {data.ai.help} You can still review, edit and approve existing drafts.
              </div>
            )}

            <form onSubmit={generate} className="mt-6 grid gap-2 rounded-xl border border-gray-200 p-4 sm:grid-cols-4">
              <label className="text-sm font-semibold">Subject<select className="p-input mt-1" value={form.subject} onChange={set("subject")}>{SUBJECT_IDS.map((s) => <option key={s} value={s}>{subName(s, "en")}</option>)}</select></label>
              <label className="text-sm font-semibold">Year<select className="p-input mt-1" value={form.year} onChange={set("year")}>{SCHOOL_YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}</select></label>
              <label className="text-sm font-semibold sm:col-span-2">Topic<input className="p-input mt-1" value={form.topic} onChange={set("topic")} required placeholder="e.g. Pecahan / Fractions" /></label>
              <label className="text-sm font-semibold sm:col-span-2">Learning standard (optional, in words)<input className="p-input mt-1" value={form.std} onChange={set("std")} placeholder="e.g. Menamakan dan menulis pecahan wajar" /></label>
              <label className="text-sm font-semibold">Difficulty<select className="p-input mt-1" value={form.difficulty} onChange={set("difficulty")}><option value="1">1 · Easy</option><option value="2">2 · Medium</option><option value="3">3 · KBAT</option></select></label>
              <label className="text-sm font-semibold">Format<select className="p-input mt-1" value={form.format} onChange={set("format")}><option value="auto">Mixed (AI chooses)</option>{Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="text-sm font-semibold">Tier for approved questions<select className="p-input mt-1" value={form.tier} onChange={set("tier")}>{TIERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
              <label className="text-sm font-semibold">How many<select className="p-input mt-1" value={form.count} onChange={set("count")}>{[1, 3, 5, 8, 10].map((n) => <option key={n}>{n}</option>)}</select></label>
              <label className="text-sm font-semibold sm:col-span-2">Extra instructions (optional)<input className="p-input mt-1" value={form.note} onChange={set("note")} placeholder="e.g. use food and festival contexts" /></label>
              <div className="flex items-end sm:col-span-4"><button data-testid="generate" className="p-btn !bg-black hover:!bg-gray-800" disabled={!!busy || !data.ai.configured}>{busy === "generate" ? "Writing questions… (up to a minute)" : "✨ Generate drafts"}</button></div>
            </form>

            {err && <p data-testid="error" className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
            {msg && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-700">{msg}</p>}

            <div className="mt-8 flex gap-2">
              {(["pending", "approved", "rejected"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t ? "bg-black text-white" : "border border-gray-300"}`}>
                  {t === "pending" ? "To review" : t === "approved" ? "Approved" : "Rejected"} ({data.counts[t] || 0})
                </button>
              ))}
            </div>
            {data.drafts.length === 0 && <p className="mt-6 text-gray-400">No drafts here.</p>}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {data.drafts.map((d) => (
                <div key={d.id} data-testid="draft" className="rounded-xl border border-gray-200 p-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <b className="text-black">{subName(d.params.subject, "en")} · Year {d.params.year}</b>
                    <span>{d.q.topic} › {d.q.subtopic}</span><span>· difficulty {d.q.difficulty}</span><span>· {tierName(d.tier)}</span>
                    {d.q.extra?.format && <span>· {FORMATS[d.q.extra.format] || d.q.extra.format}</span>}
                  </div>
                  {d.q.extra?.std && <p className="mt-1 text-xs text-indigo-700">📘 {d.q.extra.std}</p>}
                  <div className="mt-2"><QuestionPreview q={d.q} /></div>
                  {d.q.explanation && <p className="mt-2 text-xs text-gray-600">💡 {d.q.explanation}</p>}
                  {d.issues.length > 0 && <ul data-testid="issues" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-800">{d.issues.map((i) => <li key={i}>⚠ {i}</li>)}</ul>}
                  {d.reason && <p className="mt-2 text-xs text-gray-500">Rejected: {d.reason}</p>}
                  {d.status !== "approved" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button data-testid="approve" className="p-btn !bg-green-700 px-3 py-1 text-sm hover:!bg-green-800" disabled={!!busy || d.issues.length > 0} title={d.issues.length ? "Fix the problems first" : ""} onClick={() => act(d, "approve")}>✓ Approve</button>
                      <button data-testid="edit" className="p-btn-ghost px-3 py-1 text-sm" onClick={() => setEdit(d)}>✏️ Edit</button>
                      {d.status === "pending" && <button data-testid="reject" className="p-btn-ghost px-3 py-1 text-sm text-red-600" disabled={!!busy} onClick={() => { const reason = prompt("Why reject? (optional, used when regenerating)") ?? undefined; act(d, "reject", { reason }); }}>✕ Reject</button>}
                      <button data-testid="regenerate" className="p-btn-ghost px-3 py-1 text-sm" disabled={!!busy || !data.ai.configured} onClick={() => act(d, "regenerate")}>{busy === d.id + "regenerate" ? "Writing…" : "↻ Regenerate"}</button>
                    </div>
                  ) : <p className="mt-3 text-xs text-green-700">✓ In the Question Bank ({d.questionId})</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {edit && <EditDraft d={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
    </main>
  );
}

function EditDraft({ d, onClose, onDone }: { d: Draft; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ ...d.q, options: d.q.options.join(";"), tier: d.tier });
  const [err, setErr] = useState("");
  const [issues, setIssues] = useState(d.issues);
  const optList = f.options.split(";").map((o) => o.trim()).filter(Boolean);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const r = await call(`/admin/drafts/${d.id}`, { method: "PATCH", body: JSON.stringify({ ...f, difficulty: Number(f.difficulty), extra: f.extra ?? null }) });
      setIssues(r.issues);
      if (!r.issues.length) onDone();
    } catch (er: any) { setErr(er.message); }
  }
  return (
    <Modal onClose={onClose} wide>
      <form onSubmit={save} className="space-y-3">
        <h3 className="text-lg font-bold">Edit draft</h3>
        <div className="grid gap-2 sm:grid-cols-4">
          <label className="text-sm font-semibold">Type<select className="p-input mt-1" value={f.type} onChange={set("type")}>{["mcq", "tf", "fill", "match", "order", "spot", "numberline"].map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="text-sm font-semibold">Difficulty<select className="p-input mt-1" value={f.difficulty} onChange={set("difficulty")}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
          <label className="text-sm font-semibold">Tier<select className="p-input mt-1" value={f.tier} onChange={set("tier")}>{TIERS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm font-semibold">Topic<input className="p-input mt-1" value={f.topic} onChange={set("topic")} /></label>
          <label className="text-sm font-semibold">Subtopic<input className="p-input mt-1" value={f.subtopic} onChange={set("subtopic")} /></label>
        </div>
        <label className="block text-sm font-semibold">Question<textarea className="p-input mt-1" rows={2} value={f.question} onChange={set("question")} /></label>
        <label className="block text-sm font-semibold">Options (separated by ;)<input className="p-input mt-1" value={f.options} onChange={set("options")} /></label>
        <label className="block text-sm font-semibold">Answer<input className="p-input mt-1" value={f.answer} onChange={set("answer")} /></label>
        <label className="block text-sm font-semibold">Explanation<textarea className="p-input mt-1" rows={2} value={f.explanation} onChange={set("explanation")} /></label>
        <ExtraEditor value={f.extra} type={f.type} options={optList} onChange={(extra) => setF({ ...f, extra })} />
        <QuestionPreview q={{ ...f, options: optList }} />
        {issues.length > 0 && <ul className="rounded bg-amber-50 p-2 text-xs text-amber-800">{issues.map((i) => <li key={i}>⚠ {i}</li>)}</ul>}
        {err && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="p-btn-ghost" onClick={onClose}>Close</button><button className="p-btn !bg-black hover:!bg-gray-800">Save &amp; check</button></div>
      </form>
    </Modal>
  );
}
