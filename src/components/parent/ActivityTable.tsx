"use client";
import { useLang } from "@/lib/client/i18n";
import { Empty, dt, mins, subName } from "./ui";

export default function ActivityTable({ rows, showChild }: { rows: any[]; showChild?: boolean }) {
  const { L, lang } = useLang();
  const modeName: Record<string, string> = { practice: L("Latihan", "Practice"), exam: L("Peperiksaan", "Exam"), challenge: L("Cabaran", "Challenge"), game: L("Permainan", "Game") };
  return (
    <div className="p-card overflow-x-auto">
      {rows.length === 0 ? <Empty>{L("Tiada aktiviti", "No activity")}</Empty> : (
        <table className="w-full"><thead><tr><th className="p-th">{L("Tarikh & masa", "Date & time")}</th>{showChild && <th className="p-th">{L("Anak", "Child")}</th>}<th className="p-th">{L("Subjek", "Subject")}</th><th className="p-th">{L("Mod", "Mode")}</th><th className="p-th">{L("Dicuba", "Attempted")}</th><th className="p-th">{L("Betul", "Correct")}</th><th className="p-th">{L("Tempoh", "Duration")}</th><th className="p-th">{L("Syiling", "Coins")}</th></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id} className="border-t border-slate-100"><td className="p-td whitespace-nowrap">{dt(a.at)}</td>{showChild && <td className="p-td">{a.student}</td>}<td className="p-td">{subName(a.subject, lang)}</td><td className="p-td">{modeName[a.mode]}{a.kind.startsWith("game:") ? ` (${a.kind.slice(5)})` : a.mode === "challenge" ? ` (${a.kind})` : ""}{a.status === "active" ? " ⏳" : ""}</td><td className="p-td">{a.attempted}</td><td className="p-td">{a.correct}</td><td className="p-td">{mins(a.durationSec)}</td><td className="p-td">+{a.coins}</td></tr>
          ))}</tbody></table>
      )}
    </div>
  );
}

