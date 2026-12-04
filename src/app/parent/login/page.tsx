"use client";
import { useState } from "react";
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
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await api("/auth/parent", { body: { email, password } }); router.replace("/parent"); }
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
        <button className="btn-primary w-full" disabled={busy}>{L("Log Masuk", "Log In")}</button>
        <Link href="/" className="block text-center text-sm font-bold text-violet-600">← {L("Kembali", "Back")}</Link>
      </form>
    </main>
  );
}
