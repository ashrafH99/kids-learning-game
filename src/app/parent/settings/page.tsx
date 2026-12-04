"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { SUBJECT_IDS } from "@/lib/subjects";
import { subName } from "@/components/parent/ui";

export default function Settings() {
  const { L, lang } = useLang();
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api("/parent/settings").then(setS); }, []);
  if (!s) return <p>…</p>;
  async function save() {
    setMsg("");
    try { setS(await api("/parent/settings", { method: "PATCH", body: s })); setMsg(L("✓ Disimpan", "✓ Saved")); } catch (e: any) { setMsg(e.message); }
  }
  const toggleSub = (id: string) => setS({ ...s, enabledSubjects: s.enabledSubjects.includes(id) ? s.enabledSubjects.filter((x: string) => x !== id) : [...s.enabledSubjects, id] });
  const R: [string, string, string][] = [["correct", "Setiap jawapan betul", "Each correct answer"], ["run5", "5 betul berturut-turut", "5 correct in a row"], ["complete10", "Lengkap 10 soalan", "Complete 10 questions"], ["dailyQuest", "Misi harian", "Daily quest"], ["perfectExam", "100% peperiksaan", "100% in an exam"], ["streak7", "Streak 7 hari", "7-day streak"]];
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">{L("Tetapan", "Settings")}</h1>
      <FamilyParents />
      <ChangePassword />
      <div className="p-card">
        <h2 className="font-bold">{L("Subjek aktif", "Enabled subjects")}</h2>
        <p className="mb-2 text-sm text-slate-500">{L("Sejarah dalam KSSR bermula Tahun 4; kandungan Tahun 1–3 ialah pengayaan.", "In KSSR, Sejarah starts in Year 4; Year 1–3 content is enrichment.")}</p>
        <div className="flex flex-wrap gap-2">
          {SUBJECT_IDS.map((id) => <label key={id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${s.enabledSubjects.includes(id) ? "border-indigo-300 bg-indigo-50" : "border-slate-200"}`}><input type="checkbox" checked={s.enabledSubjects.includes(id)} onChange={() => toggleSub(id)} />{subName(id, lang)}</label>)}
        </div>
      </div>
      <div className="p-card space-y-3">
        <h2 className="font-bold">{L("Pilihan permainan", "Game options")}</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.leaderboardEnabled} onChange={(e) => setS({ ...s, leaderboardEnabled: e.target.checked })} /> {L("Papan juara keluarga (peribadi, hanya adik-beradik)", "Family leaderboard (private, siblings only)")}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.allowLowerYearPractice} onChange={(e) => setS({ ...s, allowLowerYearPractice: e.target.checked })} /> {L("Benarkan latihan soalan tahun lebih rendah (ulang kaji)", "Allow practice with lower-year questions (revision)")}</label>
      </div>
      <div className="p-card space-y-3">
        <h2 className="font-bold">{L("Ekonomi syiling", "Coin economy")}</h2>
        <label className="block text-sm font-semibold">{L("Had syiling harian setiap anak (0 = tiada had)", "Daily coin limit per child (0 = unlimited)")}<input type="number" min={0} className="p-input mt-1 w-40" value={s.dailyCoinLimit} onChange={(e) => setS({ ...s, dailyCoinLimit: Number(e.target.value) })} /></label>
        <div className="grid gap-2 sm:grid-cols-2">
          {R.map(([k, ms, en]) => <label key={k} className="text-sm font-semibold">{L(ms, en)}<input type="number" min={0} className="p-input mt-1" value={s.rewards[k]} onChange={(e) => setS({ ...s, rewards: { ...s.rewards, [k]: Number(e.target.value) } })} /></label>)}
        </div>
        <p className="text-xs text-slate-500">{L("Jawapan salah tidak pernah menolak syiling. Setiap soalan hanya memberi syiling sekali sehari. Bonus ibu bapa tidak dikira dalam had harian.", "Wrong answers never deduct coins. Each question pays coins once per day. Parent bonuses don't count toward the daily limit.")}</p>
      </div>
      <div className="flex items-center gap-3"><button className="p-btn" onClick={save}>{L("Simpan tetapan", "Save settings")}</button><span className="text-sm">{msg}</span></div>
    </div>
  );
}

function FamilyParents() {
  const { L } = useLang();
  const [list, setList] = useState<any[] | null>(null);
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [msg, setMsg] = useState("");
  const load = () => api("/parent/parents").then(setList);
  useEffect(() => { load(); }, []);
  if (!list) return null;
  const amOwner = list.find((x) => x.isMe)?.isOwner;
  async function add(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    try { await api("/parent/parents", { body: f }); setF({ name: "", email: "", password: "" }); setMsg(L("✓ Ibu bapa ditambah. Kongsi emel dan kata laluan ini dengan mereka.", "✓ Parent added. Share this email and password with them.")); load(); }
    catch (e: any) { setMsg(e.message); }
  }
  async function remove(x: any) {
    if (!confirm(L(`Buang akses ${x.name}?`, `Remove ${x.name}'s access?`))) return;
    try { await api(`/parent/parents/${x.id}`, { method: "DELETE" }); load(); } catch (e: any) { setMsg(e.message); }
  }
  return (
    <div className="p-card space-y-3">
      <h2 className="font-bold">👨‍👩‍👧 {L("Ibu bapa", "Parents")}</h2>
      <p className="text-sm text-slate-500">{L("Semua ibu bapa di sini melihat anak-anak, laporan dan tetapan yang sama.", "Every parent here sees the same children, reports and settings.")}</p>
      <ul className="divide-y rounded-lg border">
        {list.map((x) => (
          <li key={x.id} className="flex items-center gap-2 p-2 text-sm">
            <span className="font-semibold">{x.name}</span><span className="text-slate-500">{x.email}</span>
            {x.isOwner && <span className="rounded bg-indigo-100 px-1 text-xs">{L("Utama", "Main")}</span>}
            {x.isMe && <span className="rounded bg-emerald-100 px-1 text-xs">{L("Anda", "You")}</span>}
            {amOwner && !x.isOwner && <button className="p-btn-ghost ml-auto px-2 py-1" onClick={() => remove(x)}>{L("Buang", "Remove")}</button>}
          </li>
        ))}
      </ul>
      {amOwner ? (
        <form onSubmit={add} className="grid gap-2 sm:grid-cols-4">
          <input className="p-input" placeholder={L("Nama", "Name")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
          <input className="p-input" type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
          <input className="p-input" type="text" placeholder={L("Kata laluan sementara (8+)", "Temporary password (8+)")} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={8} autoComplete="new-password" />
          <button className="p-btn">+ {L("Tambah ibu bapa", "Add parent")}</button>
        </form>
      ) : <p className="text-xs text-slate-500">{L("Hanya ibu bapa utama boleh menambah atau membuang ibu bapa.", "Only the main parent can add or remove parents.")}</p>}
      {msg && <p className="text-sm font-semibold">{msg}</p>}
    </div>
  );
}

function ChangePassword() {
  const { L } = useLang();
  const [f, setF] = useState({ currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    try { await api("/parent/password", { body: f }); setF({ currentPassword: "", newPassword: "" }); setMsg(L("✓ Kata laluan ditukar", "✓ Password changed")); }
    catch (e: any) { setMsg(e.message); }
  }
  return (
    <form onSubmit={save} className="p-card space-y-2">
      <h2 className="font-bold">🔑 {L("Tukar kata laluan saya", "Change my password")}</h2>
      <div className="grid gap-2 sm:grid-cols-3">
        <input className="p-input" type="password" placeholder={L("Kata laluan semasa", "Current password")} value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} required autoComplete="current-password" />
        <input className="p-input" type="password" placeholder={L("Kata laluan baharu (8+)", "New password (8+)")} value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} required minLength={8} autoComplete="new-password" />
        <button className="p-btn">{L("Tukar", "Change")}</button>
      </div>
      {msg && <p className="text-sm font-semibold">{msg}</p>}
    </form>
  );
}
