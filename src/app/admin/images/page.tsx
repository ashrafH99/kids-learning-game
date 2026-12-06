"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { call } from "../adminApi";
import { type LibImage, uploadImage } from "../media";

/** Super Admin picture library: upload, replace, rename / describe and remove pictures used by questions. */
export default function PicturesAdmin() {
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");
  const [list, setList] = useState<LibImage[]>([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setList(await call("/admin/images")); setState("ready"); }
    catch (e: any) { if (e.status === 401) setState("denied"); else { setErr(e.message); setState("ready"); } }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setErr(""); setMsg("");
    let n = 0;
    for (const f of Array.from(files)) {
      try { await uploadImage(f, {}); n++; } catch (e: any) { setErr(`${f.name}: ${e.message}`); }
    }
    setBusy(false);
    if (n) setMsg(`${n} picture(s) uploaded.`);
    load();
  }
  async function replace(m: LibImage, file?: File) {
    if (!file) return;
    setErr(""); setMsg("");
    try { await uploadImage(file, { name: m.name, alt: m.alt }, m.id); setMsg(`Replaced "${m.name}". ${m.used} question(s) now show the new picture.`); } catch (e: any) { setErr(e.message); }
    load();
  }
  async function save(m: LibImage, patch: Partial<LibImage>) {
    try { await call(`/admin/images/${m.id}`, { method: "PATCH", body: JSON.stringify(patch) }); } catch (e: any) { setErr(e.message); }
    load();
  }
  async function remove(m: LibImage) {
    if (!confirm(m.used ? `"${m.name}" is used by ${m.used} question(s). Remove it? Those questions will be shown without it.` : `Remove "${m.name}"?`)) return;
    try { const r = await call(`/admin/images/${m.id}${m.used ? "?force=1" : ""}`, { method: "DELETE" }); setMsg(`Removed. ${r.questionsUpdated} question(s) updated.`); } catch (e: any) { setErr(e.message); }
    load();
  }

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-12 sm:px-12 sm:py-16">
        <Link href="/admin/questions" className="text-sm text-gray-500 hover:text-black">← Question Bank</Link>
        <header className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">PICTURES</h1>
          <span className="whitespace-nowrap rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-700">Super Admin Only</span>
        </header>
        {state === "loading" && <p className="mt-12 text-gray-400">Loading…</p>}
        {state === "denied" && <p className="mt-12 text-gray-500">Please <Link href="/admin" className="font-semibold text-black underline">log in as the owner</Link> first.</p>}
        {state === "ready" && (
          <>
            <p className="mt-6 max-w-3xl text-gray-500">
              Pictures for questions and answer options. Pictures are shrunk in your browser (at most 1024 px) before upload; PNG, JPEG and WebP are accepted.
              Only upload pictures you own or may use. No copyrighted cartoon characters, logos or photos of real children.
              Add a picture to a question in the Question Bank editor (✏️ → Add picture).
            </p>
            <label className="p-btn mt-6 inline-block cursor-pointer !bg-black hover:!bg-gray-800">{busy ? "Uploading…" : "⬆ Upload pictures"}
              <input data-testid="upload" type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => add(e.target.files)} />
            </label>
            {err && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
            {msg && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-700">{msg}</p>}
            <p className="mt-4 text-sm text-gray-500">{list.length} picture(s)</p>
            <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((m) => (
                <div key={m.id + m.version} data-testid="image-card" className="rounded-xl border border-gray-200 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.alt || m.name} className="h-40 w-full rounded-lg bg-gray-50 object-contain" />
                  <input className="p-input mt-2" aria-label="Name" defaultValue={m.name} onBlur={(e) => e.target.value !== m.name && save(m, { name: e.target.value })} />
                  <input className="p-input mt-1" aria-label="Description" placeholder="Describe the picture (read aloud / screen readers)" defaultValue={m.alt} onBlur={(e) => e.target.value !== m.alt && save(m, { alt: e.target.value })} />
                  <p className="mt-1 text-xs text-gray-500">{m.width}×{m.height} · {Math.round(m.size / 1024)} KB · used by {m.used} question(s)</p>
                  <div className="mt-2 flex gap-2">
                    <label className="p-btn-ghost cursor-pointer px-2 py-1 text-sm">Replace<input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => replace(m, e.target.files?.[0])} /></label>
                    <button className="p-btn-ghost px-2 py-1 text-sm text-red-600" onClick={() => remove(m)}>Remove</button>
                    <code className="ml-auto self-center text-[10px] text-gray-400">{m.id}</code>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
