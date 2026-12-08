"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client/api";
import { LangToggle, useLang } from "@/lib/client/i18n";

/** Forgotten parent password: ask for the email, then a reset link is emailed. */
export default function ForgotPassword() {
  const { L } = useLang();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => { api("/auth/forgot/status").then((r) => setReady(r.emailReady)).catch(() => setReady(null)); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await api("/auth/forgot", { body: { email } }); setSent(true); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <LangToggle className="absolute right-4 top-4" />
      <div className="card space-y-4 p-6">
        <div className="text-center">
          <div className="text-5xl">🔑</div>
          <h1 className="text-2xl font-black">{L("Lupa kata laluan", "Forgot password")}</h1>
        </div>
        {sent ? (
          <div data-testid="forgot-sent" className="space-y-3 text-center">
            <p className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">
              {L(`Jika ${email} mempunyai akaun EduQuest, kami telah menghantar pautan untuk menetapkan semula kata laluan. Semak peti masuk (dan folder spam). Pautan sah selama 30 minit.`,
                 `If ${email} has an EduQuest account, we have sent a link to reset the password. Check your inbox (and spam folder). The link works for 30 minutes.`)}
            </p>
            <button className="text-sm font-bold text-violet-600" onClick={() => setSent(false)}>{L("Hantar semula", "Send again")}</button>
          </div>
        ) : ready === false ? (
          <p data-testid="forgot-off" className="rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">
            {L("Tetapan semula kata laluan melalui emel belum disediakan di laman web ini. Sila hubungi pemilik laman web.", "Password reset by email is not set up on this website yet. Please contact the website owner.")}
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-600">{L("Masukkan emel akaun ibu bapa anda. Kami akan menghantar pautan untuk memilih kata laluan baharu.", "Enter your parent account email. We will send you a link to choose a new password.")}</p>
            <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            {err && <p className="rounded-xl bg-rose-100 p-3 font-bold text-rose-700">{err}</p>}
            <button className="btn-primary w-full" disabled={busy}>{busy ? L("Menghantar…", "Sending…") : L("Hantar pautan", "Send reset link")}</button>
          </form>
        )}
        <Link href="/parent/login" className="block text-center text-sm font-bold text-violet-600">← {L("Kembali ke log masuk", "Back to login")}</Link>
      </div>
    </main>
  );
}
