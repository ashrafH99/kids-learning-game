"use client";
// Super Admin helpers shared by the Question Bank editor and the AI draft review page:
// picture upload (shrunk in the browser first), picture picker, the editor for a question's
// extra data (learning standard, KBAT, format, pictures, passage...) and a live preview that
// uses the same picture renderer as the game.
import { useEffect, useState } from "react";
import Visual from "@/components/Visual";
import { Modal } from "@/components/parent/ui";
import { FORMATS } from "@/lib/qformat";
import { call } from "./adminApi";

export type LibImage = { id: string; url: string; name: string; alt: string; width: number; height: number; size: number; used: number; version: number };

/** Shrinks a picture to at most `max` px on its longest side and encodes it as WebP (JPEG if the browser cannot). */
export async function downscale(file: File, max = 1024): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error("Choose a PNG, JPEG or WebP picture");
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  for (const [type, q] of [["image/webp", 0.85], ["image/webp", 0.7], ["image/jpeg", 0.8], ["image/jpeg", 0.6]] as const) {
    const url = c.toDataURL(type, q);
    if (url.startsWith(`data:${type}`) && url.length * 0.75 < 680 * 1024) return url;
  }
  throw new Error("This picture is still too large after shrinking. Try a smaller picture.");
}

export async function uploadImage(file: File, details: { name?: string; alt?: string }, replaceId?: string) {
  const data = await downscale(file);
  return call(replaceId ? `/admin/images/${replaceId}/replace` : "/admin/images", { method: "POST", body: JSON.stringify({ data, name: details.name ?? file.name.replace(/\.[^.]+$/, ""), alt: details.alt }) });
}

/** Choose a picture from the library, or upload a new one. */
export function ImagePicker({ onPick, onClose }: { onPick: (img: LibImage) => void; onClose: () => void }) {
  const [list, setList] = useState<LibImage[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const load = () => call("/admin/images").then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); setErr("");
    try { const m = await uploadImage(file, {}); await load(); onPick({ ...m, url: `/api/img/${m.id}?v=${m.version}`, used: 0 }); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  }
  const shown = (list || []).filter((m) => !q || (m.name + " " + m.alt).toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal onClose={onClose} wide>
      <h3 className="text-lg font-bold">Choose a picture</h3>
      <p className="mt-1 text-xs text-gray-500">Use your own pictures or ones you have the right to use. No copyrighted cartoon characters or brands.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="p-btn-ghost cursor-pointer">{busy ? "Uploading…" : "⬆ Upload new"}<input data-testid="picker-upload" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} /></label>
        <input className="p-input flex-1" placeholder="Search pictures…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {err && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <div className="mt-3 grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
        {list === null ? <p className="text-gray-400">Loading…</p> : shown.length === 0 ? <p className="col-span-full text-sm text-gray-400">No pictures yet. Upload one.</p> : shown.map((m) => (
          <button key={m.id} type="button" data-testid="picker-image" onClick={() => onPick(m)} className="rounded-lg border border-gray-200 p-1 text-left hover:border-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.alt || m.name} className="h-20 w-full rounded object-contain" />
            <div className="truncate text-[11px] text-gray-600">{m.name || m.id}</div>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/**
 * Edits a question's extra data. `value` is the extra object (or undefined); `onChange`
 * receives the new object. Common fields have their own inputs; everything (pictures drawn
 * by the app, passage, number line...) can be edited as JSON under Advanced.
 */
export function ExtraEditor({ value, onChange, type, options }: { value: any; onChange: (x: any) => void; type: string; options: string[] }) {
  const x = value || {};
  const [json, setJson] = useState(() => (value ? JSON.stringify(value, null, 1) : ""));
  const [jsonErr, setJsonErr] = useState("");
  const [picking, setPicking] = useState<null | { slot: "q" } | { slot: "opt"; i: number }>(null);
  // Keep the JSON box in step with the other inputs, without rewriting it while it is being typed in.
  useEffect(() => {
    setJson((cur) => { try { if (JSON.stringify(cur.trim() ? JSON.parse(cur) : null) === JSON.stringify(value ?? null)) return cur; } catch { /* typing */ } return value ? JSON.stringify(value, null, 1) : ""; });
  }, [value]);
  const put = (patch: Record<string, unknown>) => {
    const n: any = { ...x, ...patch };
    for (const k of Object.keys(n)) if (n[k] === undefined || n[k] === "" || n[k] === false) delete n[k];
    onChange(Object.keys(n).length ? n : undefined);
  };
  const optImg: (string | null)[] = Array.isArray(x.optImg) && x.optImg.length === options.length ? x.optImg : options.map(() => null);
  return (
    <fieldset className="space-y-2 rounded-lg border border-gray-200 p-3">
      <legend className="px-1 text-sm font-semibold">Learning standard, pictures and format</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-sm font-semibold sm:col-span-2">Learning standard (in words)<input className="p-input mt-1" value={x.std || ""} onChange={(e) => put({ std: e.target.value })} placeholder="e.g. Matematik Tahun 2 · Pecahan setara" /></label>
        <label className="text-sm font-semibold">Format<select className="p-input mt-1" value={x.format || ""} onChange={(e) => put({ format: e.target.value || undefined })}><option value="">—</option>{Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!x.kbat} onChange={(e) => put({ kbat: e.target.checked })} /> KBAT / HOTS question (higher-order thinking)</label>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">Question picture:</span>
        {x.image ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/img/${x.image}`} alt="" className="h-12 w-12 rounded border object-contain" />
            <input className="p-input w-56" placeholder="Describe the picture (for screen readers)" value={x.imageAlt || ""} onChange={(e) => put({ imageAlt: e.target.value })} />
            <button type="button" className="p-btn-ghost px-2 py-1" onClick={() => setPicking({ slot: "q" })}>Change</button>
            <button type="button" className="p-btn-ghost px-2 py-1" onClick={() => put({ image: undefined, imageAlt: undefined })}>Remove</button>
          </>
        ) : <button type="button" data-testid="pick-question-image" className="p-btn-ghost px-2 py-1" onClick={() => setPicking({ slot: "q" })}>🖼 Add picture</button>}
      </div>
      {type === "mcq" && options.length > 1 && (
        <div className="text-sm">
          <span className="font-semibold">Pictures on options:</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-1 rounded border border-gray-200 px-2 py-1">
                <span className="max-w-[8rem] truncate text-xs">{o}</span>
                {optImg[i] ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/img/${optImg[i]}`} alt="" className="h-8 w-8 rounded object-contain" />
                    <button type="button" className="text-xs text-red-600" aria-label="Remove option picture" onClick={() => { const n = [...optImg]; n[i] = null; put({ optImg: n.some(Boolean) ? n : undefined }); }}>✕</button>
                  </>
                ) : <button type="button" className="text-xs underline" onClick={() => setPicking({ slot: "opt", i })}>+ picture</button>}
              </div>
            ))}
          </div>
        </div>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-semibold">Advanced (JSON): drawn pictures, passage, number line…</summary>
        <textarea data-testid="extra-json" className="p-input mt-1 font-mono text-xs" rows={6} value={json} placeholder='{"visual":{"k":"count","items":[{"e":"🍎","n":5}]},"check":"count"}'
          onChange={(e) => {
            setJson(e.target.value);
            if (!e.target.value.trim()) { setJsonErr(""); onChange(undefined); return; }
            try { const v = JSON.parse(e.target.value); if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("must be an object"); setJsonErr(""); onChange(v); }
            catch (er: any) { setJsonErr(`Not valid JSON yet: ${er.message}`); }
          }} />
        {jsonErr && <p className="text-xs text-amber-700">{jsonErr}</p>}
        <p className="text-xs text-gray-500">Picture kinds: count, add, groups, share, fraction, fracset, clock, money, ruler, scale, jug, bars, picto, seq, place, grid, hgrid, cubes, coord, shape, shapes, diagram, pic, pics, table. Add &quot;check&quot; (e.g. &quot;count&quot;) so the server confirms the picture matches the answer.</p>
      </details>
      {picking && <ImagePicker onClose={() => setPicking(null)} onPick={(m) => {
        if (picking.slot === "q") put({ image: m.id, imageAlt: x.imageAlt || m.alt || undefined });
        else { const n = [...optImg]; n[picking.i] = m.id; put({ optImg: n }); }
        setPicking(null);
      }} />}
    </fieldset>
  );
}

/** How the question will look to the child (pictures drawn by the same renderer as the game). */
export function QuestionPreview({ q }: { q: { type: string; question: string; options: string[]; answer: string; extra?: any } }) {
  const x = q.extra || {};
  const optVis = (i: number) => x.opt?.[i] ? <Visual v={x.opt[i]} small /> : x.optImg?.[i] ? <img src={`/api/img/${x.optImg[i]}`} alt="" className="mx-auto h-12 object-contain" /> : null; // eslint-disable-line @next/next/no-img-element
  const correct = q.type === "mcq" ? q.answer : q.type === "tf" ? (q.answer === "true" ? "Betul / True" : "Salah / False") : q.type === "order" ? q.options.join(x.join ?? ", ") : q.type === "spot" ? q.options[Number(q.answer)] : q.type === "match" ? q.options.join(", ") : q.answer.split("~").join(" / ");
  return (
    <div data-testid="preview" className="rounded-xl bg-indigo-50/60 p-3 text-sm">
      {x.kbat && <span className="mr-2 rounded-full bg-fuchsia-100 px-2 py-0.5 text-[11px] font-bold text-fuchsia-700">KBAT</span>}
      {x.passage && <div className="mb-2 rounded-lg bg-white p-2 text-xs">{x.passage.title && <b>{x.passage.title}<br /></b>}{x.passage.text}</div>}
      <p className="font-semibold">{q.question || <span className="text-gray-400">Question text…</span>}</p>
      {x.en && <p className="text-xs italic text-gray-500">{x.en}</p>}
      {x.visual && <div className="my-2 flex justify-center rounded-lg bg-white p-2"><Visual v={x.visual} /></div>}
      {x.image && <div className="my-2 flex justify-center rounded-lg bg-white p-2"><img src={`/api/img/${x.image}`} alt={x.imageAlt || ""} className="max-h-40 object-contain" /></div>/* eslint-disable-line @next/next/no-img-element */}
      {x.line && <p className="text-xs text-gray-500">Number line {x.line.min} to {x.line.max}, step {x.line.step}</p>}
      {(q.type === "mcq" || q.type === "spot" || q.type === "order") && (
        <div className="mt-2 grid grid-cols-2 gap-1">
          {q.options.map((o, i) => <div key={i} className="rounded-lg bg-white px-2 py-1 text-center">{optVis(i)}{o}</div>)}
        </div>
      )}
      {q.type === "match" && <ul className="mt-2 space-y-1">{q.options.map((o, i) => { const [l, r] = o.split("="); return <li key={i} className="flex items-center gap-2 rounded bg-white px-2 py-1">{x.matchVis?.[i] && <Visual v={x.matchVis[i]} small />}<span>{l}</span><span className="text-gray-400">↔</span><span>{r}</span></li>; })}</ul>}
      <p className="mt-2 text-xs text-emerald-700">✓ {correct}</p>
    </div>
  );
}
