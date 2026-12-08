"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";

export default function ParentLogin() {
  const { L } = useLang();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusErr, setStatusErr] = useState("");
  useEffect(() => { api("/auth/status").then(() => {}).catch((e) => setStatusErr(e.message)); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { const r = await api("/auth/parent", { body: { email, password } }); router.replace(r.mustChange ? "/parent/change-password" : "/parent"); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div className="text-center">
          <div className="text-5xl">👨‍👩‍👧</div>
          <h1 className="text-2xl font-black">{L("Log Masuk Ibu Bapa", "Parent Login")}</h1>
        </div>
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        <input className="input" type="password" placeholder={L("Kata laluan", "Password")} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        {err && <p className="rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{err}</p>}
        <div className="text-right"><Link href="/parent/forgot" data-testid="forgot-link" className="text-sm font-bold text-violet-600">{L("Lupa kata laluan?", "Forgot password?")}</Link></div>
        {statusErr && <p className="rounded-xl bg-rose-100 p-3 text-sm font-bold text-rose-700">⚠️ {statusErr}</p>}
        <button className="btn-primary w-full" disabled={busy}>{L("Log Masuk", "Log In")}</button>
        <div className="flex items-center gap-3 text-xs font-bold text-slate-400"><div className="h-px flex-1 bg-slate-200" />{L("Belum ada akaun?", "No account yet?")}<div className="h-px flex-1 bg-slate-200" /></div>
        <Link href="/setup" className="btn-green w-full">✨ {L("Daftar akaun ibu bapa", "Sign up as parent")}</Link>
        <Link href="/" className="block text-center text-sm font-bold text-violet-600">← {L("Kembali", "Back")}</Link>
      </form>
    </main>
  );
}
