"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { TIERS, call, tierName } from "./adminApi";
import { SCHOOL_YEARS } from "@/lib/subjects";

type Access = { tier: string; years: number[]; mainYear: number; perSubject: number; from: { tier: string; years: string }; subjects: number; entitled: number; available: number };
type Child = { id: string; name: string; year: number; active: boolean; playSec: number; lastPlayed: string | null; override: { tier?: string | null; years?: number[] | null } | null; access: Access };
type Family = { id: string; name: string; tier: string; years: number[] | null; registeredAt: string; children: Child[]; totalPlaySec: number };
type Stats = { websiteVisitors: number; parentsRegistered: number; childrenRegistered: number; childrenPlayed: number; families: Family[] };

function playTime(sec: number) {
  if (sec <= 0) return "0m";
  if (sec < 60) return "<1m";
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
type State = "loading" | "unconfigured" | "login" | "ready";

export default function OwnerControlPanel() {
  const [state, setState] = useState<State>("loading");
  const [stats, setStats] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  const [setup, setSetup] = useState<any>(null);

  const load = useCallback(async () => {
    try { setStats(await call("/admin/stats")); setErr(""); }
    catch (e: any) { if (e.status === 401) setState("login"); else setErr(e.message); }
  }, []);

  useEffect(() => {
    call("/admin/session")
      .then((s) => { if (!s.configured) { setSetup(s.setup); setState("unconfigured"); } else if (!s.authed) setState("login"); else { setState("ready"); load(); } })
      .catch((e) => { setErr(e.message); setState("login"); });
  }, [load]);

  // Live numbers: refresh every 30 seconds and whenever the tab regains focus.
  useEffect(() => {
    if (state !== "ready") return;
    const t = setInterval(load, 30000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [state, load]);

  return (
    <main className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-5xl px-6 py-12 sm:px-12 sm:py-20">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">OWNER CONTROL PANEL</h1>
          <span className="whitespace-nowrap rounded-full bg-green-100 px-4 py-1.5 text-sm font-semibold text-green-700">Super Admin Only</span>
        </header>

        {state === "loading" && <p className="mt-16 text-gray-400">Loading…</p>}
        {state === "unconfigured" && (
          <p className="mt-16 max-w-xl text-gray-500">
            Super Admin is not set up yet. Add <b className="text-black">ADMIN_EMAIL</b> and <b className="text-black">ADMIN_PASSWORD</b> (at least 12 characters) in Vercel → Settings → Environment Variables, then redeploy.
          </p>
        )}
        {state === "unconfigured" && setup && (
          <ul className="mt-6 space-y-1 text-sm text-gray-500">
            <li>{setup.emailSet ? "✓" : "✗"} ADMIN_EMAIL {setup.emailSet ? "found" : "not found in this deployment"}</li>
            <li>{setup.passwordSet ? "✓" : "✗"} ADMIN_PASSWORD {setup.passwordSet ? "found" : "not found in this deployment"}</li>
            {setup.passwordSet && !setup.passwordLongEnough && <li>✗ ADMIN_PASSWORD is shorter than 12 characters</li>}
            <li>Deployment environment: {setup.environment}</li>
          </ul>
        )}
        {state === "login" && <Login onDone={() => { setState("ready"); load(); }} />}
        {state === "ready" && (
          <>
            <section className="mt-14 grid grid-cols-2 gap-x-8 gap-y-12 sm:mt-20 sm:gap-x-16 sm:gap-y-16" aria-live="polite">
              <Stat label="Website Visitors" value={stats?.websiteVisitors} />
              <Stat label="Parents Registered" value={stats?.parentsRegistered} />
              <Stat label="Children Registered" value={stats?.childrenRegistered} />
              <Stat label="Children Played" value={stats?.childrenPlayed} />
            </section>
            {err && <p className="mt-8 text-sm text-red-600">{err}</p>}
            {stats && <Families families={stats.families} onChanged={load} />}
          </>
        )}

        <hr className="mt-14 border-gray-200 sm:mt-20" />
        {state === "ready" && (
          <div className="mt-4 text-right">
            <button className="text-sm text-gray-400 hover:text-black" onClick={async () => { await call("/admin/logout", { method: "POST", body: "{}" }); setStats(null); setState("login"); }}>Log out</button>
          </div>
        )}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div>
      <div className="text-base font-medium text-gray-500 sm:text-lg">{label}</div>
      <div className="mt-2 text-5xl font-black tabular-nums tracking-tight sm:text-7xl">{value === undefined ? "—" : value.toLocaleString("en-US")}</div>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await call("/admin/login", { method: "POST", body: JSON.stringify({ email, password }) }); onDone(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="mt-14 max-w-sm space-y-4 sm:mt-20">
      <input className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-black" type="email" placeholder="Owner email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
      <input className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-black" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="w-full rounded-xl bg-black py-3 font-semibold text-white disabled:opacity-50" disabled={busy}>Log in</button>
    </form>
  );
}

const n = (x: number) => x.toLocaleString("en-US");
const yearsText = (ys: number[]) => (ys.length === 1 ? `Year ${ys[0]}` : `Years ${ys.join(", ")}`);

function useSaver(onChanged: () => void) {
  const [msg, setMsg] = useState("");
  async function save(path: string, body: any) {
    setMsg("Saving…");
    try { await call(path, { method: "PATCH", body: JSON.stringify(body) }); setMsg("Saved"); onChanged(); }
    catch (e: any) { setMsg(e.message); }
    setTimeout(() => setMsg(""), 2500);
  }
  const note = msg && <span className={msg === "Saved" || msg === "Saving…" ? "text-green-700" : "text-red-600"}>{msg}</span>;
  return { save, note };
}

/** Year chips. `value` null = default (inherit / own year), shown as the first chip. */
function YearChips({ value, onChange, defaultLabel, label }: { value: number[] | null; onChange: (v: number[] | null) => void; defaultLabel: string; label: string }) {
  const on = (y: number) => !!value?.includes(y);
  function toggle(y: number) {
    const next = on(y) ? value!.filter((x) => x !== y) : [...(value || []), y].sort((a, b) => a - b);
    onChange(next.length ? next : null);
  }
  const chip = (active: boolean) => `rounded-full border px-2.5 py-0.5 text-xs font-semibold ${active ? "border-black bg-black text-white" : "border-gray-300 bg-white text-gray-600 hover:border-black"}`;
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={label}>
      <button type="button" className={chip(!value)} aria-pressed={!value} onClick={() => onChange(null)}>{defaultLabel}</button>
      {SCHOOL_YEARS.map((y) => <button type="button" key={y} className={chip(on(y))} aria-pressed={on(y)} onClick={() => toggle(y)}>Year {y}</button>)}
    </div>
  );
}

/** Parent-level access: tier + school years. Every child inherits it unless overridden. */
function FamilyAccess({ family, onChanged }: { family: Family; onChanged: () => void }) {
  const { save, note } = useSaver(onChanged);
  const path = `/admin/parents/${family.id}/access`;
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-gray-200 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-gray-500">
        <span className="w-28 font-semibold text-black">Question Bank</span>
        <select aria-label={`Question Bank tier for ${family.name}`} className="rounded-lg border border-gray-300 bg-white px-2 py-1 font-semibold text-black outline-none focus:border-black" value={family.tier} onChange={(e) => save(path, { tier: e.target.value })}>
          {TIERS.map((t) => <option key={t.id} value={t.id}>{t.name} · {n(t.limit)} per subject</option>)}
        </select>
        {note}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-gray-500">
        <span className="w-28 font-semibold text-black">School years</span>
        <YearChips label={`School years for ${family.name}`} value={family.years} defaultLabel="Each child's own year" onChange={(v) => save(path, { years: v })} />
      </div>
    </div>
  );
}

/** A child's effective access, and an optional override. */
function ChildAccessRow({ child, onChanged }: { child: Child; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, note } = useSaver(onChanged);
  const a = child.access, path = `/admin/students/${child.id}/access`;
  const overridden = a.from.tier === "child" || a.from.years === "child";
  return (
    <div className="mt-2 text-xs text-gray-500">
      <span className="font-semibold text-black">{tierName(a.tier)} · {yearsText(a.years)}</span>
      {" · "}{a.subjects} subjects × {n(a.perSubject)}{a.years.length > 1 ? ` × ${a.years.length} years` : ""} = <b className="text-black">{n(a.entitled)}</b> questions
      <span className="text-gray-400"> ({n(a.available)} in the bank now)</span>
      {overridden ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">Override</span> : <span className="ml-2 text-gray-400">inherited from parent</span>}
      <button className="ml-2 font-semibold text-black underline" onClick={() => setOpen(!open)}>{open ? "Close" : "Change for this child"}</button>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-gray-200 bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-24 font-semibold text-black">Tier</span>
            <select aria-label={`Tier override for ${child.name}`} className="rounded-lg border border-gray-300 px-2 py-1 font-semibold text-black" value={child.override?.tier || ""} onChange={(e) => save(path, { tier: e.target.value || null })}>
              <option value="">Same as parent</option>
              {TIERS.map((t) => <option key={t.id} value={t.id}>{t.name} · {n(t.limit)} per subject</option>)}
            </select>
            {note}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-24 font-semibold text-black">School years</span>
            <YearChips label={`School years override for ${child.name}`} value={child.override?.years || null} defaultLabel="Same as parent" onChange={(v) => save(path, { years: v })} />
          </div>
        </div>
      )}
    </div>
  );
}

function Families({ families, onChanged }: { families: Family[]; onChanged: () => void }) {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Parents &amp; Children</h2>
        <Link href="/admin/questions" className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold hover:border-black">Question Bank →</Link>
      </div>
      {families.length === 0 ? (
        <p className="mt-6 text-gray-500">No parents registered yet.</p>
      ) : (
        <ul className="mt-6 divide-y divide-gray-200 border-t border-gray-200">
          {families.map((f) => (
            <li key={f.id} className="py-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <div className="text-lg font-bold sm:text-xl">{f.name}</div>
                <div className="text-sm text-gray-500">
                  {f.children.length} {f.children.length === 1 ? "child" : "children"} · {playTime(f.totalPlaySec)} played · joined {new Date(f.registeredAt).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
              <FamilyAccess family={f} onChanged={onChanged} />
              {f.children.length === 0 ? (
                <p className="mt-2 text-sm text-gray-400">No children registered yet</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {f.children.map((c) => (
                    <li key={c.id} className="rounded-xl bg-gray-50 px-4 py-3">
                      <div className="flex items-baseline justify-between gap-4">
                        <div className="min-w-0">
                          <span className="font-semibold">{c.name}</span>
                          <span className="ml-2 text-sm text-gray-500">Year {c.year}{!c.active && " · inactive"}</span>
                          <div className="text-xs text-gray-400">{c.lastPlayed ? `Last played ${new Date(c.lastPlayed).toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short" })}` : "Has not played yet"}</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-xl font-black tabular-nums">{playTime(c.playSec)}</div>
                          <div className="text-xs text-gray-400">time played</div>
                        </div>
                      </div>
                      <ChildAccessRow child={c} onChanged={onChanged} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
