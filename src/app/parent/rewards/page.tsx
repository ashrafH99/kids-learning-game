"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { CATEGORIES } from "@/lib/shopCatalog";
import Avatar from "@/components/Avatar";
import { defaultLook } from "@/lib/looks";
import { tryOn } from "@/components/ItemCard";
import { Empty, dt } from "@/components/parent/ui";

export default function Rewards() {
  const { L, lang } = useLang();
  const [tab, setTab] = useState("tx");
  const [tx, setTx] = useState<any[] | null>(null);
  const [items, setItems] = useState<any[] | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const load = () => { api("/parent/coins").then(setTx); api("/parent/shop").then(setItems); api("/parent/settings").then(setSettings); };
  useEffect(load, []);

  async function patchItem(id: string, body: any) {
    try { await api(`/parent/shop/${id}`, { method: "PATCH", body }); setMsg(""); load(); } catch (e: any) { setMsg(e.message); }
  }
  async function toggleCat(c: string) {
    const list = settings.disabledShopCategories.includes(c) ? settings.disabledShopCategories.filter((x: string) => x !== c) : [...settings.disabledShopCategories, c];
    setSettings(await api("/parent/settings", { method: "PATCH", body: { disabledShopCategories: list } }));
  }
  const purchases = (tx || []).filter((t) => t.kind === "spend");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{L("Ganjaran & Kedai", "Rewards & Shop")}</h1>
      <div className="flex gap-1 border-b border-slate-200">
        {[["tx", L("Semua transaksi", "All transactions")], ["purchases", L("Pembelian", "Purchases")], ["shop", L("Urus item kedai", "Manage shop items")]].map(([k, v]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500"}`}>{v}</button>
        ))}
      </div>
      {msg && <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{msg}</p>}
      {(tab === "tx" || tab === "purchases") && (
        <div className="p-card overflow-x-auto">
          <p className="mb-2 text-sm text-slate-500">{L("Untuk melaras syiling atau memberi bonus, buka halaman anak dari Ringkasan → tab Ganjaran.", "To adjust coins or give a bonus, open a child from Overview → Rewards tab.")}</p>
          {!tx ? "…" : (tab === "tx" ? tx : purchases).length === 0 ? <Empty>{L("Tiada rekod", "No records")}</Empty> : (
            <table className="w-full"><thead><tr><th className="p-th">{L("Tarikh", "Date")}</th><th className="p-th">{L("Anak", "Child")}</th><th className="p-th">{L("Aktiviti", "Activity")}</th><th className="p-th text-right">{L("Diperoleh", "Earned")}</th><th className="p-th text-right">{L("Dibelanja", "Spent")}</th><th className="p-th text-right">{L("Baki", "Balance")}</th></tr></thead>
              <tbody>{(tab === "tx" ? tx : purchases).slice(0, 500).map((t) => (
                <tr key={t.id} className="border-t border-slate-100"><td className="p-td whitespace-nowrap">{dt(t.at)}</td><td className="p-td">{t.student}</td><td className="p-td">{t.activity} {t.kind !== "earn" && t.kind !== "spend" && <span className="rounded bg-slate-100 px-1 text-xs">{t.kind}</span>}</td><td className="p-td text-right text-emerald-600">{t.amount > 0 ? `+${t.amount}` : ""}</td><td className="p-td text-right text-rose-600">{t.amount < 0 ? t.amount : ""}</td><td className="p-td text-right">{t.balance}</td></tr>
              ))}</tbody></table>
          )}
        </div>
      )}
      {tab === "shop" && settings && items && (
        <div className="space-y-4">
          <div className="p-card">
            <h3 className="mb-2 font-bold">{L("Kategori kedai", "Shop categories")}</h3>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const off = settings.disabledShopCategories.includes(c.id);
                return <button key={c.id} onClick={() => toggleCat(c.id)} className={`rounded-full border px-3 py-1 text-sm font-semibold ${off ? "border-slate-300 bg-slate-100 text-slate-400 line-through" : "border-indigo-300 bg-indigo-50 text-indigo-700"}`}>{c.icon} {lang === "ms" ? c.ms : c.en}</button>;
              })}
            </div>
          </div>
          <div className="p-card overflow-x-auto">
            <table className="w-full"><thead><tr><th className="p-th"></th><th className="p-th">{L("Item", "Item")}</th><th className="p-th">{L("Kategori", "Category")}</th><th className="p-th">{L("Harga", "Price")}</th><th className="p-th">{L("Tersedia", "Available")}</th></tr></thead>
              <tbody>{items.map((i) => (
                <tr key={i.id} className="border-t border-slate-100">
                  <td className="p-td"><Avatar config={tryOn({ ...defaultLook(2), glasses: null }, i)} size={36} /></td>
                  <td className="p-td"><b>{i.name[lang === "ms" ? "ms" : "en"]}</b><div className="text-xs text-slate-400">{i.rarity}{i.starter ? " · starter" : ""}{i.unlockAchievement ? ` · 🏅 ${i.unlockAchievement}` : ""}</div></td>
                  <td className="p-td">{i.category}</td>
                  <td className="p-td">{i.starter || i.unlockAchievement ? "—" : <input type="number" min={0} defaultValue={i.price} className="p-input w-24" onBlur={(e) => Number(e.target.value) !== i.price && patchItem(i.id, { price: Number(e.target.value) })} />}</td>
                  <td className="p-td"><input type="checkbox" checked={i.available} onChange={(e) => patchItem(i.id, { available: e.target.checked })} className="h-4 w-4" /></td>
                </tr>
              ))}</tbody></table>
          </div>
        </div>
      )}
    </div>
  );
}
