"use client";
import { use, useEffect, useState } from "react";
import { BarChart, Bar as RBar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, Legend, Cell } from "recharts";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import Avatar from "@/components/Avatar";
import ExamReview from "@/components/parent/ExamReview";
import ActivityTable from "@/components/parent/ActivityTable";
import { Bar, Empty, Modal, Stat, dt, mins, subName } from "@/components/parent/ui";
import { SUBJECTS } from "@/lib/subjects";

export default function ChildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { L, lang } = useLang();
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState("progress");
  const [review, setReview] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const load = () => api(`/parent/students/${id}`).then(setD);
  useEffect(() => { load(); }, [id]);
  if (!d) return <p>…</p>;
  const c = d.child;
  const subjData = d.subjects.filter((s: any) => s.attempted > 0).map((s: any) => ({ name: subName(s.subject, lang), pct: s.pct, color: SUBJECTS[s.subject as keyof typeof SUBJECTS].color }));
  const TABS = [["progress", L("Kemajuan", "Progress")], ["exams", L("Peperiksaan", "Exams")], ["activity", L("Aktiviti", "Activity")], ["rewards", L("Ganjaran", "Rewards")]];

  return (
    <div className="space-y-5">
      <div className="p-card flex flex-wrap items-center gap-4">
        <div className="rounded-lg bg-indigo-50"><Avatar config={c.avatar} size={80} /></div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{c.fullName} {!c.active && <span className="rounded bg-slate-200 px-2 text-sm">{L("Tidak aktif", "Inactive")}</span>}</h1>
          <p className="text-sm text-slate-500">@{c.username} · {L("Tahun", "Year")} {c.year} · Lv {c.level} · {c.xp} XP · 🔥 {c.streak.current} ({L("terbaik", "best")} {c.streak.best})</p>
        </div>
        <button className="p-btn-ghost" onClick={() => setEdit(true)}>✏️ {L("Urus profil / PIN", "Manage profile / PIN")}</button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Stat label={L("Syiling", "Coins")} value={c.coins} />
        <Stat label={L("Soalan dijawab", "Answered")} value={c.answered} />
        <Stat label={L("Betul", "Correct")} value={c.correct} sub={c.accuracy !== null ? `${c.accuracy}%` : undefined} />
        <Stat label={L("Salah", "Incorrect")} value={c.incorrect} />
        <Stat label={L("Purata peperiksaan", "Avg exam")} value={c.avgExam !== null ? `${c.avgExam}%` : "—"} sub={`${c.examsTaken} ${L("peperiksaan", "exams")}`} />
        <Stat label={L("Masa belajar", "Learning time")} value={mins(c.learningSec)} />
      </div>
      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map(([k, v]) => <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500"}`}>{v}</button>)}
      </div>

      {tab === "progress" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="p-card">
            <h2 className="mb-3 font-bold">{L("Prestasi mengikut subjek", "Subject performance")}</h2>
            <div className="space-y-2">
              {d.subjects.map((s: any) => (
                <div key={s.subject}>
                  <div className="flex justify-between text-sm"><span>{SUBJECTS[s.subject as keyof typeof SUBJECTS].icon} {subName(s.subject, lang)}</span><span className="font-semibold">{s.pct !== null ? `${s.pct}%` : "—"} <span className="text-xs text-slate-400">({s.correct}/{s.attempted})</span></span></div>
                  <Bar pct={s.pct} />
                </div>
              ))}
            </div>
          </div>
          <div className="p-card">
            <h2 className="mb-3 font-bold">{L("Ketepatan subjek (carta)", "Subject accuracy (chart)")}</h2>
            {subjData.length === 0 ? <Empty>{L("Belum ada data", "No data yet")}</Empty> : (
              <div className="h-64"><ResponsiveContainer><BarChart data={subjData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={10} interval={0} /><YAxis domain={[0, 100]} unit="%" /><Tooltip /><RBar dataKey="pct" name="%" radius={[4, 4, 0, 0]}>{subjData.map((s: any, i: number) => <Cell key={i} fill={s.color} />)}</RBar></BarChart></ResponsiveContainer></div>
            )}
          </div>
          <div className="p-card">
            <h2 className="mb-1 font-bold">⚠️ {L("Topik lemah", "Weak topics")}</h2>
            <p className="mb-3 text-xs text-slate-500">{L("Topik dengan ketepatan bawah 60% (sekurang-kurangnya 3 cubaan)", "Topics below 60% accuracy (at least 3 attempts)")}</p>
            {d.weak.length === 0 ? <Empty>{L("Tiada topik lemah dikesan setakat ini 🎉", "No weak topics detected so far 🎉")}</Empty> : (
              <div className="space-y-3">
                {d.weak.map((t: any) => (
                  <div key={t.subject + t.topic} className="rounded-lg bg-rose-50 p-3 text-sm">
                    <div className="flex justify-between"><b>{subName(t.subject, lang)} — {t.topic}</b><span className="font-bold text-rose-600">{t.pct}%</span></div>
                    <Bar pct={t.pct} />
                    <p className="mt-1 text-slate-600">💡 {L(`Cadangan: buat Latihan "${t.topic}" (tahap Mudah dahulu), kemudian semak penerangan untuk jawapan salah.`, `Recommendation: practise "${t.topic}" (start with Easy), then review explanations for wrong answers.`)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="p-card">
            <h2 className="mb-3 font-bold">{L("Semua topik", "All topics")}</h2>
            {d.topics.length === 0 ? <Empty>{L("Belum ada data", "No data yet")}</Empty> : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {d.topics.map((t: any) => (
                  <div key={t.subject + t.topic} className="text-sm">
                    <div className="flex justify-between"><span>{SUBJECTS[t.subject as keyof typeof SUBJECTS].icon} {t.topic}</span><span>{t.pct}% <span className="text-xs text-slate-400">({t.correct}/{t.attempted})</span></span></div>
                    <Bar pct={t.pct} />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="p-card lg:col-span-2">
            <h2 className="mb-3 font-bold">{L("Aktiviti 14 hari", "Last 14 days")}</h2>
            <div className="h-56"><ResponsiveContainer><LineChart data={d.days}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" fontSize={11} /><YAxis allowDecimals={false} /><Tooltip /><Legend />
              <Line dataKey="answered" name={L("Dijawab", "Answered")} stroke="#6366f1" strokeWidth={2} /><Line dataKey="correct" name={L("Betul", "Correct")} stroke="#10b981" strokeWidth={2} /></LineChart></ResponsiveContainer></div>
          </div>
        </div>
      )}

      {tab === "exams" && (
        <div className="p-card overflow-x-auto">
          {d.exams.length === 0 ? <Empty>{L("Belum ada peperiksaan", "No exams yet")}</Empty> : (
            <table className="w-full"><thead><tr><th className="p-th">{L("Tarikh", "Date")}</th><th className="p-th">{L("Subjek", "Subject")}</th><th className="p-th">{L("Tahun", "Year")}</th><th className="p-th">{L("Markah", "Marks")}</th><th className="p-th">%</th><th className="p-th">{L("Masa", "Time")}</th><th className="p-th"></th></tr></thead>
              <tbody>{d.exams.map((e: any) => (
                <tr key={e.id} className="border-t border-slate-100"><td className="p-td">{dt(e.finishedAt)}</td><td className="p-td">{subName(e.subject, lang)}</td><td className="p-td">{e.year}</td><td className="p-td">{e.correct}/{e.total}</td><td className="p-td font-bold">{e.score}%</td><td className="p-td">{mins(e.durationSec)}{e.timed ? " ⏱️" : ""}</td><td className="p-td"><button className="p-btn-ghost" onClick={() => setReview(e.id)}>{L("Semak", "Review")}</button></td></tr>
              ))}</tbody></table>
          )}
        </div>
      )}

      {tab === "activity" && <ActivityTable rows={d.activity} />}

      {tab === "rewards" && <Rewards d={d} id={id} reload={load} />}

      {review && <ExamReview id={review} onClose={() => setReview(null)} />}
      {edit && <EditChild c={c} onClose={() => setEdit(false)} onDone={() => { setEdit(false); load(); }} />}
    </div>
  );
}

function Rewards({ d, id, reload }: { d: any; id: string; reload: () => void }) {
  const { L, lang } = useLang();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [bonus, setBonus] = useState(true);
  const [msg, setMsg] = useState("");
  async function adjust(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    try { await api(`/parent/students/${id}/coins`, { body: { amount: Number(amount), reason, bonus } }); setAmount(""); setReason(""); reload(); setMsg("✓"); }
    catch (e: any) { setMsg(e.message); }
  }
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <Stat label={L("Baki", "Balance")} value={d.coins.balance} />
          <Stat label={L("Diperoleh", "Earned")} value={d.coins.earned} />
          <Stat label={L("Dibelanja", "Spent")} value={d.coins.spent} />
        </div>
        <form onSubmit={adjust} className="p-card space-y-2">
          <h3 className="font-bold">{L("Laras / beri bonus syiling", "Adjust / award bonus coins")}</h3>
          <input className="p-input" type="number" placeholder={L("Jumlah (+/-)", "Amount (+/-)")} value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <input className="p-input" placeholder={L("Sebab (cth. Bantu kemas rumah)", "Reason (e.g. Helped tidy up)")} value={reason} onChange={(e) => setReason(e.target.value)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={bonus} onChange={(e) => setBonus(e.target.checked)} /> {L("Tandakan sebagai bonus 🎁", "Mark as bonus 🎁")}</label>
          <button className="p-btn w-full">{L("Simpan", "Apply")}</button>
          {msg && <p className="text-sm text-slate-600">{msg}</p>}
          <p className="text-xs text-slate-500">{L("Baki tidak boleh menjadi negatif.", "Balance can never go below zero.")}</p>
        </form>
        <div className="p-card">
          <h3 className="mb-2 font-bold">{L("Item dibeli", "Purchased items")}</h3>
          {d.purchases.length === 0 ? <Empty>{L("Tiada pembelian", "No purchases")}</Empty> : d.purchases.map((p: any) => (
            <div key={p.itemId} className="flex justify-between border-t border-slate-100 py-1 text-sm"><span>{p.item?.name[lang === "ms" ? "ms" : "en"]} {d.equipped.includes(p.itemId) ? "👕" : ""}</span><span className="text-slate-500">{p.item?.price} · {dt(p.acquiredAt)}</span></div>
          ))}
          <p className="mt-2 text-xs text-slate-500">👕 = {L("sedang dipakai", "currently equipped")} · {L("Ganjaran pencapaian", "Achievement rewards")}: {d.inventory.filter((i: any) => i.source === "achievement").length}</p>
        </div>
      </div>
      <div className="p-card overflow-x-auto lg:col-span-2">
        <h3 className="mb-2 font-bold">{L("Transaksi syiling", "Coin transactions")}</h3>
        {d.coins.transactions.length === 0 ? <Empty>{L("Tiada transaksi", "No transactions")}</Empty> : (
          <table className="w-full"><thead><tr><th className="p-th">{L("Tarikh", "Date")}</th><th className="p-th">{L("Aktiviti", "Activity")}</th><th className="p-th text-right">+/-</th><th className="p-th text-right">{L("Baki", "Balance")}</th></tr></thead>
            <tbody>{d.coins.transactions.map((t: any) => (
              <tr key={t.id} className="border-t border-slate-100"><td className="p-td whitespace-nowrap">{dt(t.at)}</td><td className="p-td">{t.activity} {t.kind !== "earn" && <span className="rounded bg-slate-100 px-1 text-xs">{t.kind}</span>}</td><td className={`p-td text-right font-semibold ${t.amount > 0 ? "text-emerald-600" : "text-rose-600"}`}>{t.amount > 0 ? "+" : ""}{t.amount}</td><td className="p-td text-right">{t.balance}</td></tr>
            ))}</tbody></table>
        )}
      </div>
    </div>
  );
}

function EditChild({ c, onClose, onDone }: { c: any; onClose: () => void; onDone: () => void }) {
  const { L } = useLang();
  const [f, setF] = useState({ fullName: c.fullName, year: c.year, pin: "", active: c.active });
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api(`/parent/students/${c.id}`, { method: "PATCH", body: f }); onDone(); } catch (e: any) { setErr(e.message); }
  }
  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <h3 className="text-lg font-bold">{L("Urus profil", "Manage profile")}</h3>
        <label className="block text-sm font-semibold">{L("Nama penuh", "Full name")}<input className="p-input mt-1" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></label>
        <label className="block text-sm font-semibold">{L("Tahun sekolah", "School year")}<select className="p-input mt-1" value={f.year} onChange={(e) => setF({ ...f, year: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
        <label className="block text-sm font-semibold">{L("PIN baharu (kosongkan jika tidak tukar)", "New PIN (leave blank to keep)")}<input className="p-input mt-1" inputMode="numeric" maxLength={4} value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, "") })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> {L("Akaun aktif (boleh log masuk)", "Account active (can log in)")}</label>
        {err && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="p-btn-ghost" onClick={onClose}>{L("Batal", "Cancel")}</button><button className="p-btn">{L("Simpan", "Save")}</button></div>
      </form>
    </Modal>
  );
}
