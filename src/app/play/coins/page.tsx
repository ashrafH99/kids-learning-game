"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import Loading from "@/components/Loading";

export default function Coins() {
  const { L } = useLang();
  const [tx, setTx] = useState<any[] | null>(null);
  useEffect(() => { api("/student/coins").then(setTx); }, []);
  if (!tx) return <Loading />;
  return (
    <div className="card p-5">
      <h1 className="text-2xl font-black">🪙 {L("Sejarah Syiling", "Coin History")}</h1>
      {tx.length === 0 && <p className="mt-3 text-slate-500">{L("Belum ada transaksi. Jawab soalan untuk mula mengumpul syiling!", "No transactions yet. Answer questions to start earning coins!")}</p>}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs uppercase text-slate-500"><th className="p-2">{L("Tarikh", "Date")}</th><th className="p-2">{L("Aktiviti", "Activity")}</th><th className="p-2 text-right">{L("Diperoleh", "Earned")}</th><th className="p-2 text-right">{L("Dibelanja", "Spent")}</th><th className="p-2 text-right">{L("Baki", "Balance")}</th></tr></thead>
          <tbody>
            {tx.map((t) => (
              <tr key={t.id} className="border-t border-indigo-50">
                <td className="whitespace-nowrap p-2 text-slate-500">{new Date(t.at).toLocaleString()}</td>
                <td className="p-2 font-bold">{t.activity}{t.kind === "bonus" ? " 🎁" : ""}</td>
                <td className="p-2 text-right font-black text-emerald-600">{t.amount > 0 ? `+${t.amount}` : ""}</td>
                <td className="p-2 text-right font-black text-rose-600">{t.amount < 0 ? t.amount : ""}</td>
                <td className="p-2 text-right font-black">{t.balance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
