"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BarChart, Bar as RBar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import { Empty, Modal, Stat, mins } from "@/components/parent/ui";

function Overview() {
  const { L } = useLang();
  const params = useSearchParams();
  const [d, setD] = useState<any>(null);
  const [adding, setAdding] = useState(false);
  const load = () => api("/parent/overview").then(setD);
  useEffect(() => { load(); }, []);
  useEffect(() => { if (params.get("welcome")) setAdding(true); }, [params]);
  if (!d) return <p>…</p>;
  const t = d.totals;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{L("Selamat datang", "Welcome")}, {d.parent.name} 👋</h1>
          <p className="text-sm text-slate-500">{L("Ringkasan pembelajaran keluarga anda", "Your family's learning summary")}</p>
        </div>
        <button className="p-btn" onClick={() => setAdding(true)}>+ {L("Tambah anak", "Add child")}</button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Stat label={L("Anak berdaftar", "Children")} value={t.children} />
        <Stat label={L("Soalan dijawab", "Questions answered")} value={t.answered} sub={t.accuracy !== null ? `${t.accuracy}% ${L("tepat", "accuracy")}` : undefined} />
        <Stat label={L("Purata peperiksaan", "Avg exam score")} value={t.avgExam !== null ? `${t.avgExam}%` : "—"} />
        <Stat label={L("Sesi pembelajaran", "Learning sessions")} value={t.sessions} />
        <Stat label={L("Masa belajar", "Learning time")} value={mins(t.learningSec)} />
        <Stat label={L("Kemajuan keseluruhan", "Overall progress")} value={`${t.overallProgress}%`} sub={L("soalan tahun semasa dikuasai", "of own-year questions mastered")} />
      </div>
      {d.children.length === 0 ? (
        <Empty>{L("Belum ada akaun anak. Klik “Tambah anak” untuk bermula.", "No child accounts yet. Click “Add child” to begin.")}</Empty>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {d.children.map((c: any) => (
              <Link key={c.id} href={`/parent/child/${c.id}`} className="p-card flex gap-3 transition hover:border-indigo-300 hover:shadow-md">
                <div className="rounded-lg bg-indigo-50"><Avatar config={c.avatar} size={70} /></div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex items-center gap-2"><span className="truncate text-base font-bold">{c.fullName}</span>{!c.active && <span className="rounded bg-slate-200 px-1 text-xs">{L("Tidak aktif", "Inactive")}</span>}</div>
                  <div className="text-slate-500">@{c.username} · {L("Tahun", "Year")} {c.year} · Lv {c.level} · {c.xp} XP</div>
                  <div className="mt-2 grid grid-cols-3 gap-1 text-center">
                    <div className="rounded bg-amber-50 p-1"><div className="font-bold">{c.coins}</div><div className="text-[10px] text-slate-500">{L("Syiling", "Coins")}</div></div>
                    <div className="rounded bg-emerald-50 p-1"><div className="font-bold">{c.correct}/{c.answered}</div><div className="text-[10px] text-slate-500">{L("Betul", "Correct")}</div></div>
                    <div className="rounded bg-orange-50 p-1"><div className="font-bold">🔥 {c.streak.current}</div><div className="text-[10px] text-slate-500">Streak</div></div>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{L("Purata peperiksaan", "Avg exam")}: {c.avgExam ?? "—"}{c.avgExam !== null && "%"} · {L("Masa", "Time")}: {mins(c.learningSec)}</div>
                </div>
              </Link>
            ))}
          </div>
          <div className="p-card">
            <h2 className="mb-2 font-bold">{L("Perbandingan anak", "Children comparison")}</h2>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={d.children.map((c: any) => ({ name: c.fullName.split(" ")[0], [L("Betul", "Correct")]: c.correct, [L("Salah", "Incorrect")]: c.incorrect }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
                  <RBar dataKey={L("Betul", "Correct")} stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <RBar dataKey={L("Salah", "Incorrect")} stackId="a" fill="#f87171" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
      {adding && <AddChild onClose={() => setAdding(false)} onDone={() => { setAdding(false); load(); }} />}
    </div>
  );
}

function AddChild({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { L } = useLang();
  const [f, setF] = useState({ fullName: "", username: "", pin: "", year: 1 });
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api("/parent/students", { body: f }); onDone(); } catch (e: any) { setErr(e.message); }
  }
  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <h3 className="text-lg font-bold">{L("Tambah akaun anak", "Add child account")}</h3>
        <label className="block text-sm font-semibold">{L("Nama penuh", "Full name")}<input className="p-input mt-1" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} required /></label>
        <label className="block text-sm font-semibold">{L("Nama pengguna (untuk log masuk)", "Username (for login)")}<input className="p-input mt-1" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, "") })} required placeholder="aina" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">{L("PIN 4 digit", "4-digit PIN")}<input className="p-input mt-1 tracking-widest" inputMode="numeric" maxLength={4} pattern="\d{4}" value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, "") })} required /></label>
          <label className="block text-sm font-semibold">{L("Tahun sekolah", "School year")}
            <select className="p-input mt-1" value={f.year} onChange={(e) => setF({ ...f, year: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>{L("Tahun", "Year")} {y}</option>)}</select>
          </label>
        </div>
        <p className="text-xs text-slate-500">{L("PIN disimpan dalam bentuk hash yang selamat. Anda boleh menetapkan semula PIN pada bila-bila masa.", "PINs are stored securely hashed. You can reset a PIN at any time.")}</p>
        {err && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="p-btn-ghost" onClick={onClose}>{L("Batal", "Cancel")}</button><button className="p-btn">{L("Cipta", "Create")}</button></div>
      </form>
    </Modal>
  );
}

export default function ParentHome() {
  return <Suspense fallback={<p>…</p>}><Overview /></Suspense>;
}
