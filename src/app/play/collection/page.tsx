"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { useStudent } from "@/components/StudentContext";
import Loading from "@/components/Loading";
import { ItemThumb, RARITY } from "@/components/ItemCard";
import { ACHIEVEMENTS } from "@/lib/game";

const TABS = [
  { id: "owned", ms: "Dimiliki", en: "Owned", icon: "🎒" },
  { id: "equipped", ms: "Dipakai", en: "Equipped", icon: "👕" },
  { id: "locked", ms: "Berkunci", en: "Locked", icon: "🔒" },
  { id: "special", ms: "Ganjaran Pencapaian", en: "Achievement Rewards", icon: "🏅" },
  { id: "rare", ms: "Koleksi Jarang", en: "Rare Collectibles", icon: "💎" },
  { id: "badges", ms: "Lencana", en: "Badges", icon: "🎖️" },
];

function Collection() {
  const { L, lang } = useLang();
  const fx = useFx();
  const { home, refresh } = useStudent();
  const params = useSearchParams();
  const [shop, setShop] = useState<any>(null);
  const [tab, setTab] = useState(params.get("tab") || "owned");
  const load = () => api("/shop").then(setShop);
  useEffect(() => { load(); }, []);
  if (!shop || !home) return <Loading />;
  const all = shop.items.filter((i: any) => !i.starter);
  const ownedCount = all.filter((i: any) => i.owned).length;
  const pct = Math.round((ownedCount / all.length) * 100);
  const equippedIds = new Set(Object.values(shop.avatar));
  const name = (i: any) => (lang === "ms" ? i.name.ms : i.name.en);
  const list = (() => {
    switch (tab) {
      case "owned": return shop.items.filter((i: any) => i.owned);
      case "equipped": return shop.items.filter((i: any) => equippedIds.has(i.id));
      case "locked": return all.filter((i: any) => !i.owned);
      case "special": return shop.items.filter((i: any) => i.unlockAchievement);
      case "rare": return all.filter((i: any) => i.rarity === "epic" || i.rarity === "legendary");
      default: return [];
    }
  })();

  async function toggle(i: any) {
    const on = equippedIds.has(i.id);
    if (on && ["top", "bottom", "shoes"].includes(i.slot)) return fx.toast(L("Item asas tidak boleh ditanggalkan — tukar di Watak Saya", "Basic items can't be removed — swap them in My Character"));
    try { await api("/avatar", { body: { [i.slot]: on ? null : i.id } }); await load(); await refresh(); }
    catch (e: any) { fx.toast(e.message, "error"); }
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h1 className="text-3xl font-black">🎒 {L("Koleksi Saya", "My Collection")}</h1>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-4 flex-1 overflow-hidden rounded-full bg-indigo-100"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-500" style={{ width: `${pct}%` }} /></div>
          <span className="font-black">{pct}%</span>
        </div>
        <p className="text-sm font-bold text-slate-500">{ownedCount}/{all.length} {L("item dikumpul", "items collected")}</p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`chip whitespace-nowrap px-4 py-2 ${tab === t.id ? "bg-violet-600 text-white" : "bg-white"}`}>{t.icon} {L(t.ms, t.en)}</button>)}
      </div>
      {tab === "badges" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {home.achievements.map((a: any) => {
            const reward = ACHIEVEMENTS.find((x) => x.id === a.id)?.rewardItem;
            return (
              <div key={a.id} className={`card p-4 text-center ${a.unlockedAt ? "" : "opacity-50 grayscale"}`}>
                <div className="text-5xl">{a.unlockedAt ? a.icon : "🔒"}</div>
                <div className="font-black">{lang === "ms" ? a.ms : a.en}</div>
                <div className="text-xs font-bold text-slate-500">{lang === "ms" ? a.descMs : a.descEn}</div>
                {reward && <div className="mt-1 text-xs font-bold text-amber-600">🎁 {L("Ganjaran item", "Item reward")}</div>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.length === 0 && <p className="col-span-full text-center font-bold text-slate-500">{L("Tiada item di sini lagi.", "No items here yet.")}</p>}
          {list.map((i: any) => {
            const ach = i.unlockAchievement ? ACHIEVEMENTS.find((a) => a.id === i.unlockAchievement) : null;
            return (
              <div key={i.id} className="card flex flex-col items-center p-3 text-center">
                <div className={i.owned ? "" : "opacity-40 grayscale"}><ItemThumb base={shop.avatar} item={i} size={80} /></div>
                <div className="font-black leading-tight">{name(i)}</div>
                <span className={`chip mt-1 text-[10px] ${RARITY[i.rarity].c}`}>{lang === "ms" ? RARITY[i.rarity].ms : RARITY[i.rarity].en}</span>
                {i.owned ? (
                  <button onClick={() => toggle(i)} className={`mt-2 w-full rounded-xl py-1 text-sm font-black ${equippedIds.has(i.id) ? "bg-emerald-500 text-white" : "bg-indigo-100 text-indigo-800"}`}>
                    {equippedIds.has(i.id) ? `✓ ${L("Dipakai", "Equipped")}` : L("Pakai", "Equip")}
                  </button>
                ) : ach ? (
                  <div className="mt-1 text-xs font-bold text-slate-500">🔒 {lang === "ms" ? ach.descMs : ach.descEn}</div>
                ) : (
                  <div className="mt-1 text-xs font-bold text-slate-500">🔒 <span className="coin" /> {i.price}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CollectionPage() {
  return <Suspense fallback={<Loading />}><Collection /></Suspense>;
}
