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
            <DemoLink />
            <EmailStatus />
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
          <Link href="/admin/drafts" className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold hover:border-black">AI Drafts →</Link>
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

/** Whether parents can reset a forgotten password by email (needs RESEND_API_KEY and EMAIL_FROM). */
function EmailStatus() {
  const [st, setSt] = useState<{ ready: boolean; apiKeySet: boolean; fromSet: boolean } | null>(null);
  useEffect(() => { call("/admin/email").then(setSt).catch(() => {}); }, []);
  if (!st) return null;
  return (
    <section className="mt-8 rounded-2xl border border-gray-200 p-6" data-testid="email-status">
      <h2 className="text-xl font-black tracking-tight">Password reset emails: {st.ready ? <span className="text-green-700">On</span> : <span className="text-amber-600">Not set up</span>}</h2>
      {st.ready ? (
        <p className="mt-2 text-sm text-gray-500">Parents who forget their password can get a reset link by email (Parent Login → Forgot password?).</p>
      ) : (
        <div className="mt-2 text-sm text-gray-500">
          <p>To let parents reset a forgotten password by email, add these in Vercel → Settings → Environment Variables, then redeploy:</p>
          <ul className="mt-2 space-y-1">
            <li>{st.apiKeySet ? "✓" : "✗"} <code>RESEND_API_KEY</code>: an API key from resend.com</li>
            <li>{st.fromSet ? "✓" : "✗"} <code>EMAIL_FROM</code>: the sender on a domain you verified in Resend, e.g. <code>EduQuest &lt;noreply@yourdomain.com&gt;</code></li>
          </ul>
        </div>
      )}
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
