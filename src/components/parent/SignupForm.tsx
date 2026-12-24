"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError, api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";

/** Parent sign-up form: open sign-up (/setup), or through a Super Admin registration link (/register/<token>). */
export default function SignupForm({ registrationToken, onLinkRefused }: { registrationToken?: string; onLinkRefused?: (e: ApiError) => void }) {
  const { L } = useLang();
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", setupCode: "" });
  const [needCode, setNeedCode] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (registrationToken) return; // the link replaces the sign-up code
    api("/auth/status").then((s) => setNeedCode(s.setupCodeRequired)).catch((e) => setErr(e.message));
  }, [registrationToken]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (f.password !== f.confirm) return setErr(L("Kata laluan tidak sepadan", "Passwords do not match"));
    setBusy(true);
    try {
      await api("/auth/signup", { body: registrationToken ? { ...f, registrationToken } : f });
      router.replace("/parent?welcome=1");
    } catch (e: any) {
      if (onLinkRefused && e.code?.startsWith("registration_link_")) onLinkRefused(e);
      else setErr(e.message);
    } finally { setBusy(false); }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div className="text-center">
          <div className="text-5xl">🏰</div>
          <h1 className="text-2xl font-black">{L("Daftar Akaun Ibu Bapa", "Parent Sign Up")}</h1>
          <p className="text-sm text-slate-500">{L("Akaun peribadi untuk keluarga anda. Selepas mendaftar, tambah anak-anak anda dan tetapkan PIN untuk setiap seorang.", "A private account for your family. After signing up, add your children and give each one a PIN.")}</p>
        </div>
        <input className="input" placeholder={L("Nama anda", "Your name")} value={f.name} onChange={set("name")} required />
        <input className="input" type="email" placeholder="Email" value={f.email} onChange={set("email")} required autoComplete="username" />
        <input className="input" type="password" placeholder={L("Kata laluan (min 8 aksara)", "Password (min 8 characters)")} value={f.password} onChange={set("password")} required autoComplete="new-password" />
        <input className="input" type="password" placeholder={L("Sahkan kata laluan", "Confirm password")} value={f.confirm} onChange={set("confirm")} required autoComplete="new-password" />
        {needCode && <input className="input" placeholder={L("Kod pendaftaran", "Sign-up code")} value={f.setupCode} onChange={set("setupCode")} required />}
        {err && <p className="rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{L("Daftar", "Sign Up")}</button>
        <p className="text-center text-sm text-slate-600">{L("Sudah ada akaun?", "Already have an account?")} <Link href="/parent/login" className="font-bold text-violet-600">{L("Log masuk", "Log in")}</Link></p>
      </form>
    </main>
  );
}
