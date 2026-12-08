"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";

/** After the Super Admin gave a temporary password, the parent must choose their own before using the dashboard. */
export default function ChangePassword() {
  const { L } = useLang();
  const router = useRouter();
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== pw2) { setErr(L("Kedua-dua kata laluan tidak sama.", "The two passwords do not match.")); return; }
    setBusy(true); setErr("");
    try { await api("/parent/password", { body: { currentPassword: cur, newPassword: pw, confirm: pw2 } }); router.replace("/parent"); }
    catch (e: any) { setErr(e.message); setBusy(false); }
  }
  async function logout() { await api("/auth/logout", { method: "POST" }); router.replace("/parent/login"); }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div className="text-center">
          <div className="text-5xl">🔐</div>
          <h1 className="text-2xl font-black">{L("Pilih kata laluan baharu", "Choose a new password")}</h1>
          <p className="mt-2 text-sm text-slate-600">{L("Anda log masuk dengan kata laluan sementara. Sila pilih kata laluan anda sendiri untuk meneruskan.", "You logged in with a temporary password. Please choose your own password to continue.")}</p>
        </div>
        <input className="input" type="password" placeholder={L("Kata laluan sementara", "Temporary password")} value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" />
        <input className="input" type="password" placeholder={L("Kata laluan baharu (sekurang-kurangnya 8 aksara)", "New password (at least 8 characters)")} value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} autoComplete="new-password" />
        <input className="input" type="password" placeholder={L("Taip semula kata laluan baharu", "Type the new password again")} value={pw2} onChange={(e) => setPw2(e.target.value)} required minLength={8} autoComplete="new-password" />
        {err && <p className="rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{L("Simpan dan teruskan", "Save and continue")}</button>
        <button type="button" onClick={logout} className="block w-full text-center text-sm font-bold text-violet-600">{L("Log keluar", "Log out")}</button>
      </form>
    </main>
  );
}
