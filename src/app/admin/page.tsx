"use client";
import { useCallback, useEffect, useState } from "react";

type Stats = { websiteVisitors: number; parentsRegistered: number; childrenRegistered: number; childrenPlayed: number };
type State = "loading" | "unconfigured" | "login" | "ready";

async function call(path: string, init?: RequestInit) {
  const res = await fetch("/api" + path, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Error"), { status: res.status });
  return data;
}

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
