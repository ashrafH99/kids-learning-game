"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";

/** Page opened from the reset email: choose a new parent password. */
function Reset() {
  const { L } = useLang();
  const token = useSearchParams().get("token") || "";
  const [state, setState] = useState<"checking" | "bad" | "form" | "done">("checking");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api("/auth/reset/check", { body: { token } }).then((r) => { setEmail(r.email); setState("form"); }).catch((e) => { setErr(e.message); setState("bad"); });
  }, [token]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== pw2) { setErr(L("Kedua-dua kata laluan tidak sama.", "The two passwords do not match.")); return; }
    setBusy(true); setErr("");
    try { await api("/auth/reset", { body: { token, password: pw, confirm: pw2 } }); setState("done"); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <div className="card space-y-4 p-6">
        <div className="text-center">
          <div className="text-5xl">🔐</div>
          <h1 className="text-2xl font-black">{L("Kata laluan baharu", "New password")}</h1>
        </div>
        {state === "checking" && <p className="text-center text-slate-500">…</p>}
        {state === "bad" && (
          <div className="space-y-3 text-center">
            <p data-testid="reset-bad" className="rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{L("Pautan ini telah tamat tempoh atau sudah digunakan. Sila minta pautan baharu.", "This reset link has expired or was already used. Please ask for a new one.")}</p>
            <Link href="/parent/forgot" className="btn-primary block w-full">{L("Minta pautan baharu", "Ask for a new link")}</Link>
          </div>
        )}
        {state === "form" && (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-600">{L("Akaun", "Account")}: <b>{email}</b></p>
            <input className="input" type="password" placeholder={L("Kata laluan baharu (sekurang-kurangnya 8 aksara)", "New password (at least 8 characters)")} value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} autoComplete="new-password" />
            <input className="input" type="password" placeholder={L("Taip semula kata laluan baharu", "Type the new password again")} value={pw2} onChange={(e) => setPw2(e.target.value)} required minLength={8} autoComplete="new-password" />
            {err && <p className="rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{err}</p>}
            <button className="btn-primary w-full" disabled={busy}>{L("Simpan kata laluan baharu", "Save new password")}</button>
          </form>
        )}
        {state === "done" && (
          <div data-testid="reset-done" className="space-y-3 text-center">
            <p className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">{L("Kata laluan anda telah ditukar. Sila log masuk dengan kata laluan baharu.", "Your password has been changed. Please log in with your new password.")}</p>
            <Link href="/parent/login" className="btn-primary block w-full">{L("Log masuk", "Log in")}</Link>
          </div>
        )}
      </div>
    </main>
  );
}

export default function ResetPage() {
  return <Suspense><Reset /></Suspense>;
}
