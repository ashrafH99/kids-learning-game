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
