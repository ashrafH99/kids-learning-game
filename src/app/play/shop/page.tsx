"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { useStudent } from "@/components/StudentContext";
import Avatar from "@/components/Avatar";
import Loading from "@/components/Loading";
import { CATEGORIES } from "@/lib/shopCatalog";
import { ItemThumb, RARITY, tryOn } from "@/components/ItemCard";
import { sfx } from "@/lib/client/sound";

export default function Shop() {
  const { L, lang } = useLang();
  const fx = useFx();
  const { refresh, applyResult } = useStudent();
  const [shop, setShop] = useState<any>(null);
  const [cat, setCat] = useState("tops");
  const [sel, setSel] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api("/shop").then(setShop);
  useEffect(() => { load(); }, []);
  if (!shop) return <Loading />;
  const cats = CATEGORIES.filter((c) => !shop.disabledCategories.includes(c.id));
  const items = shop.items.filter((i: any) => i.category === cat && !i.starter);
  const name = (i: any) => (lang === "ms" ? i.name.ms : i.name.en);

  async function buy(item: any, equip: boolean) {
    setBusy(true);
    try {
      const r = await api("/shop/buy", { body: { itemId: item.id } });
      sfx.buy(); fx.confetti();
      fx.toast(`🎉 ${name(item)} ${L("kini milik kamu!", "is now yours!")}`, "success");
      if (equip) await api("/avatar", { body: { [item.slot]: item.id } });
      applyResult({ newAchievements: r.newAchievements });
      await load(); await refresh();
      setSel(null);
    } catch (e: any) { fx.toast(e.code === "insufficient" ? L("Syiling tidak mencukupi", "Not enough coins") : e.message, "error"); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <div className="card flex items-center gap-4 bg-gradient-to-r from-amber-100 to-orange-100 p-5">
        <div className="text-5xl">🏪</div>
        <div className="flex-1"><h1 className="text-3xl font-black">{L("Kedai Ganjaran", "Reward Shop")}</h1><p className="font-bold text-amber-900/70">{L("Belanjakan syiling yang kamu kumpul dengan belajar!", "Spend the coins you earned by learning!")}</p></div>
        <div className="chip bg-white px-4 py-2 text-xl text-amber-700 shadow"><span className="coin" /> {shop.coins}</div>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {cats.map((c) => <button key={c.id} onClick={() => setCat(c.id)} className={`chip whitespace-nowrap px-4 py-2 ${cat === c.id ? "bg-violet-600 text-white" : "bg-white"}`}>{c.icon} {lang === "ms" ? c.ms : c.en}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((i: any) => {
          const afford = shop.coins >= i.price;
          const locked = !!i.unlockAchievement && !i.owned;
          return (
            <button key={i.id} onClick={() => setSel(i)} className={`card relative flex flex-col items-center p-3 text-center transition hover:-translate-y-1 ${i.rarity === "legendary" ? "ring-4 ring-amber-300" : ""}`}>
              <span className={`chip absolute left-2 top-2 text-[10px] ${RARITY[i.rarity].c}`}>{lang === "ms" ? RARITY[i.rarity].ms : RARITY[i.rarity].en}</span>
              {i.owned && <span className="chip absolute right-2 top-2 bg-emerald-500 text-[10px] text-white">✓ {L("Dimiliki", "Owned")}</span>}
              <div className={locked ? "opacity-40 grayscale" : ""}><ItemThumb base={shop.avatar} item={i} size={90} /></div>
              <div className="font-black leading-tight">{name(i)}</div>
              {locked ? <div className="mt-1 text-xs font-bold text-slate-500">🔒 {L("Buka melalui pencapaian", "Unlock via achievement")}</div>
                : i.owned ? <div className="mt-1 text-sm font-bold text-emerald-600">{L("Dalam koleksi", "In collection")}</div>
                : <div className={`mt-1 chip ${afford ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-500"}`}><span className="coin" /> {i.price}{!afford && " 🔒"}</div>}
            </button>
          );
        })}
      </div>
      {sel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-4" onClick={() => !busy && setSel(null)}>
          <div className="card !bg-white w-full max-w-sm animate-pop p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto w-fit rounded-3xl bg-gradient-to-b from-sky-100 to-emerald-100 p-3"><Avatar config={tryOn(shop.avatar, sel)} size={160} animate /></div>
            <h3 className="mt-3 text-2xl font-black">{name(sel)}</h3>
            <span className={`chip ${RARITY[sel.rarity].c}`}>{lang === "ms" ? RARITY[sel.rarity].ms : RARITY[sel.rarity].en}</span>
            {sel.owned ? (
              <p className="mt-3 font-bold text-emerald-600">✓ {L("Kamu sudah memiliki item ini. Pakai di Watak Saya.", "You own this item. Wear it in My Character.")}</p>
            ) : sel.unlockAchievement ? (
              <p className="mt-3 font-bold text-slate-600">🔒 {L("Item istimewa — buka dengan mencapai pencapaian pembelajaran!", "Special item — unlock it by reaching a learning achievement!")}</p>
            ) : shop.coins < sel.price ? (
              <p className="mt-3 font-bold text-rose-600">{L(`Kamu perlukan ${sel.price - shop.coins} syiling lagi. Teruskan belajar! 💪`, `You need ${sel.price - shop.coins} more coins. Keep learning! 💪`)}</p>
            ) : (
              <>
                <p className="mt-3 font-bold">{L("Beli item ini dengan", "Buy this item for")} <span className="text-amber-600"><span className="coin" /> {sel.price}</span>?</p>
                <p className="text-sm text-slate-500">{L("Baki selepas beli", "Balance after")}: {shop.coins - sel.price}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <button disabled={busy} onClick={() => buy(sel, true)} className="btn-green">✨ {L("Beli & Pakai", "Buy & Wear")}</button>
                  <button disabled={busy} onClick={() => buy(sel, false)} className="btn-yellow">🛒 {L("Beli sahaja", "Buy only")}</button>
                </div>
              </>
            )}
            <button onClick={() => setSel(null)} className="mt-3 text-sm font-bold text-slate-500">{L("Tutup", "Close")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
