"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { TIERS, call, tierName } from "./adminApi";

type Access = { tier: string; perSubject: number; from: { tier: string }; subjects: number; entitled: number; available: number };
type Child = { id: string; name: string; year: number; active: boolean; playSec: number; lastPlayed: string | null; override: { tier?: string | null } | null; access: Access };
type Login = { id: string; name: string; email: string; isOwner: boolean; mustChange: boolean; passwordChangedAt: string | null };
type Family = { id: string; name: string; email: string; logins: Login[]; tier: string; registeredAt: string; children: Child[]; totalPlaySec: number };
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
            <RegistrationLinks />
            <DemoLink />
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

/** Parent-level Question Bank tier. Every child inherits it unless overridden. The school year is the child's own (set by the parent). */
function FamilyAccess({ family, onChanged }: { family: Family; onChanged: () => void }) {
  const { save, note } = useSaver(onChanged);
  return (
    <div className="mt-3 rounded-xl border border-gray-200 px-4 py-3 text-sm">
      <div className="font-semibold text-black">Question Bank</div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-gray-500">
        <label htmlFor={`tier-${family.id}`} className="w-16 font-semibold text-black">Tier</label>
        <select id={`tier-${family.id}`} aria-label={`Question Bank tier for ${family.name}`} className="rounded-lg border border-gray-300 bg-white px-2 py-1 font-semibold text-black outline-none focus:border-black" value={family.tier} onChange={(e) => save(`/admin/parents/${family.id}/tier`, { tier: e.target.value })}>
          {TIERS.map((t) => <option key={t.id} value={t.id}>{t.name} · {n(t.limit)} per subject</option>)}
        </select>
        {note}
      </div>
    </div>
  );
}

/** A child's tier (inherited from the parent, or overridden for this child only). */
function ChildAccessRow({ child, onChanged }: { child: Child; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, note } = useSaver(onChanged);
  const a = child.access;
  const overridden = a.from.tier === "child";
  return (
    <div className="mt-2 text-xs text-gray-500">
      <span className="font-semibold text-black">{tierName(a.tier)}</span>
      {" · "}{a.subjects} subjects × {n(a.perSubject)} = <b className="text-black">{n(a.entitled)}</b> questions
      <span className="text-gray-400"> ({n(a.available)} in the bank now)</span>
      {overridden ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">Override</span> : <span className="ml-2 text-gray-400">inherited from parent</span>}
      <button className="ml-2 font-semibold text-black underline" onClick={() => setOpen(!open)}>{open ? "Close" : "Change for this child"}</button>
      {open && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-3">
          <span className="w-16 font-semibold text-black">Tier</span>
          <select aria-label={`Tier override for ${child.name}`} className="rounded-lg border border-gray-300 px-2 py-1 font-semibold text-black" value={child.override?.tier || ""} onChange={(e) => save(`/admin/students/${child.id}/access`, { tier: e.target.value || null })}>
            <option value="">Same as parent</option>
            {TIERS.map((t) => <option key={t.id} value={t.id}>{t.name} · {n(t.limit)} per subject</option>)}
          </select>
          {note}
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
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/questions" className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold hover:border-black">Question Bank →</Link>
          <Link href="/admin/images" className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold hover:border-black">Pictures →</Link>
        </div>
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
              <ParentLogins logins={f.logins} onChanged={onChanged} />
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

type RegLink = { id: string; url: string; used: number; capacity: number; remaining: number; status: "ACTIVE" | "FULL"; createdAt: string };

function LinkStatus({ status }: { status: RegLink["status"] }) {
  return status === "ACTIVE"
    ? <span className="whitespace-nowrap rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">ACTIVE</span>
    : <span className="whitespace-nowrap rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">FULL / EXPIRED</span>;
}

function CopyLink({ url }: { url: string }) {
  const [label, setLabel] = useState("Copy Link");
  async function copy() {
    // The clipboard is only available on https and localhost.
    try { await navigator.clipboard.writeText(url); setLabel("Copied"); }
    catch { setLabel("Select the link to copy it"); }
    setTimeout(() => setLabel("Copy Link"), 2500);
  }
  return <button className="whitespace-nowrap rounded-full border border-gray-300 bg-white px-3 py-1 text-sm font-semibold hover:border-black" onClick={copy}>{label}</button>;
}

/** Parent registration links: each click makes one new link with its own places; earlier links keep working. */
function RegistrationLinks() {
  const [links, setLinks] = useState<RegLink[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    try { setLinks(await call("/admin/registration-links")); setErr(""); } catch (e: any) { setErr(e.message); }
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    window.addEventListener("focus", load);
    return () => { clearInterval(t); window.removeEventListener("focus", load); };
  }, [load]);
  async function generate() {
    setBusy(true);
    try { await call("/admin/registration-links", { method: "POST", body: "{}" }); await load(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  const current = links?.[0];
  const cell = "flex items-center justify-between gap-4 py-1 before:shrink-0 before:text-gray-500 before:content-[attr(data-label)] sm:table-cell sm:py-3 sm:pr-4 sm:before:content-none";
  return (
    <section className="mt-16 rounded-2xl border border-gray-200 p-6 sm:mt-20" data-testid="registration-links">
      <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Registration Link Generator</h2>
      <p className="mt-2 max-w-2xl text-gray-500">Each click makes one new link that lets up to 100 parents register. Earlier links keep working until they are full.</p>
      <button data-testid="registration-generate" className="mt-4 rounded-full bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50" disabled={busy} onClick={generate}>Generate New Registration Link</button>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      {current && (
        <div className="mt-4 rounded-xl bg-gray-50 p-4" data-testid="registration-current">
          <div className="flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-white px-2 py-1 text-sm">{current.url}</code>
            <CopyLink key={current.id} url={current.url} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span>Registration: <b className="tabular-nums">{current.used} / {current.capacity}</b></span>
            <LinkStatus status={current.status} />
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-label="Registrations" aria-valuemin={0} aria-valuemax={current.capacity} aria-valuenow={current.used}>
            <div className="h-full bg-black" style={{ width: `${(current.used / current.capacity) * 100}%` }} />
          </div>
        </div>
      )}
      <h3 className="mt-8 text-lg font-bold">Registration link history</h3>
      {links === null ? <p className="mt-2 text-sm text-gray-400">Loading…</p> : links.length === 0 ? <p className="mt-2 text-sm text-gray-500">No registration links yet.</p> : (
        <table className="mt-2 block w-full text-left text-sm sm:table" data-testid="registration-history">
          <thead className="hidden text-gray-500 sm:table-header-group">
            <tr>{["Link", "Total Registrations", "Remaining Slots", "Status", "Created Date", "Copy Link"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="block divide-y divide-gray-200 border-t border-gray-200 sm:table-row-group">
            {links.map((l) => (
              <tr key={l.id} className="block py-3 sm:table-row sm:py-0">
                <td className="block break-all py-1 font-mono text-xs sm:table-cell sm:py-3 sm:pr-4">{l.url}</td>
                <td data-label="Total Registrations" className={cell}><span className="whitespace-nowrap tabular-nums">{l.used} / {l.capacity}</span></td>
                <td data-label="Remaining Slots" className={cell}><span className="tabular-nums">{l.remaining}</span></td>
                <td data-label="Status" className={cell}><LinkStatus status={l.status} /></td>
                <td data-label="Created Date" className={cell}><span className="sm:whitespace-nowrap">{new Date(l.createdAt).toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short" })}</span></td>
                <td data-label="Copy Link" className={cell}><CopyLink url={l.url} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** Private demo link: lets the owner open a Pro demo child or parent without logging in. */
function DemoLink() {
  const [st, setSt] = useState<{ enabled: boolean; createdAt: string | null } | null>(null);
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => { call("/admin/demo").then(setSt).catch((e) => setErr(e.message)); }, []);
  async function make() {
    if (st?.enabled && !confirm("Make a new demo link? The old link will stop working.")) return;
    try { const r = await call("/admin/demo", { method: "POST", body: "{}" }); setLink(`${location.origin}/demo/${r.token}`); setSt(r); setCopied(false); } catch (e: any) { setErr(e.message); }
  }
  async function off() {
    if (!confirm("Turn the demo link off? It will stop working at once.")) return;
    try { setSt(await call("/admin/demo", { method: "DELETE" })); setLink(""); } catch (e: any) { setErr(e.message); }
  }
  return (
    <section className="mt-16 rounded-2xl border border-gray-200 p-6 sm:mt-20" data-testid="demo-card">
      <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Demo account</h2>
      <p className="mt-2 max-w-2xl text-gray-500">A private link that opens a demo child (any year, Pro access) or the demo parent dashboard without a password, so you can check new questions and features. Keep the link to yourself: anyone who has it can open the demo. The demo family is left out of the numbers above.</p>
      <p className="mt-3 text-sm">{st === null ? "Loading…" : st.enabled ? <>Status: <b className="text-green-700">On</b>{st.createdAt && <> · made {new Date(st.createdAt).toLocaleString()}</>}</> : <>Status: <b>Off</b></>}</p>
      {link && (
        <div className="mt-4 rounded-xl bg-green-50 p-4">
          <p className="text-sm font-semibold text-green-800">Your demo link (shown only now, so bookmark or copy it):</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code data-testid="demo-link" className="break-all rounded bg-white px-2 py-1 text-sm">{link}</code>
            <button className="rounded-full border border-gray-300 px-3 py-1 text-sm font-semibold hover:border-black" onClick={async () => { await navigator.clipboard?.writeText(link); setCopied(true); }}>{copied ? "Copied" : "Copy"}</button>
            <a className="rounded-full bg-black px-3 py-1 text-sm font-semibold text-white" href={link} target="_blank" rel="noreferrer">Open</a>
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button data-testid="demo-make" className="rounded-full bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800" onClick={make}>{st?.enabled ? "Make a new demo link" : "Make demo link"}</button>
        {st?.enabled && <button className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold hover:border-black" onClick={off}>Turn off</button>}
      </div>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
    </section>
  );
}

/**
 * Parent logins of a family with "Reset password". Passwords are stored only as hashes, so they can never
 * be shown; resetting makes a temporary password (shown once) that the parent must change at the next login.
 */
function ParentLogins({ logins, onChanged }: { logins: Login[]; onChanged: () => void }) {
  const [temp, setTemp] = useState<{ id: string; email: string; tempPassword: string } | null>(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  async function reset(l: Login) {
    if (!confirm(`Reset the password of ${l.name} (${l.email})?\n\nTheir current password stops working at once and they are logged out on every device. You will get a temporary password to give them.`)) return;
    setErr(""); setCopied(false);
    try { const r = await call(`/admin/parents/${l.id}/reset-password`, { method: "POST", body: "{}" }); setTemp({ id: l.id, ...r }); onChanged(); }
    catch (e: any) { setErr(e.message); }
  }
  return (
    <div className="mt-3 rounded-xl border border-gray-200 px-4 py-3 text-sm" data-testid="parent-logins">
      <div className="font-semibold text-black">Parent logins</div>
      <ul className="mt-1 space-y-1">
        {logins.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold">{l.name}</span>
            <span className="text-gray-500">{l.email}</span>
            {!l.isOwner && <span className="rounded bg-gray-100 px-1.5 text-xs text-gray-600">additional parent</span>}
            {l.mustChange && <span className="rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-800">temporary password: must change at next login</span>}
            <button data-testid="reset-parent-password" className="ml-auto rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold hover:border-black" onClick={() => reset(l)}>Reset password</button>
            {temp?.id === l.id && (
              <div className="w-full rounded-lg bg-green-50 p-3" data-testid="temp-password-box">
                <div className="text-green-800">New temporary password for <b>{temp.email}</b> (shown only now):</div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <code data-testid="temp-password" className="rounded bg-white px-2 py-1 text-base font-bold tracking-wider">{temp.tempPassword}</code>
                  <button className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold hover:border-black" onClick={async () => { await navigator.clipboard?.writeText(temp.tempPassword); setCopied(true); }}>{copied ? "Copied" : "Copy"}</button>
                </div>
                <div className="mt-1 text-xs text-gray-500">Give it to the parent privately (e.g. WhatsApp or a phone call). At their next login they must choose their own password.</div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {err && <p className="mt-2 text-red-600">{err}</p>}
    </div>
  );
}
