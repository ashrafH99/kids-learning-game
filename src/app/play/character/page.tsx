"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { useStudent } from "@/components/StudentContext";
import Avatar from "@/components/Avatar";
import Loading from "@/components/Loading";
import { BASES, HAIR_COLORS, SKIN_TONES } from "@/lib/shopCatalog";
import type { AvatarConfig, ItemSlot } from "@/lib/types";
import { sfx } from "@/lib/client/sound";

const SLOTS: { slot: ItemSlot; icon: string; ms: string; en: string; optional: boolean }[] = [
  { slot: "hair", icon: "💇", ms: "Rambut", en: "Hair", optional: true },
  { slot: "top", icon: "👕", ms: "Baju", en: "Top", optional: false },
  { slot: "bottom", icon: "👖", ms: "Seluar/Skirt", en: "Bottoms", optional: false },
  { slot: "shoes", icon: "👟", ms: "Kasut", en: "Shoes", optional: false },
  { slot: "hat", icon: "🧢", ms: "Topi", en: "Hat", optional: true },
  { slot: "glasses", icon: "👓", ms: "Cermin Mata", en: "Glasses", optional: true },
  { slot: "accessory", icon: "🎒", ms: "Aksesori", en: "Accessory", optional: true },
  { slot: "costume", icon: "🦸", ms: "Kostum", en: "Costume", optional: true },
];

export default function Character() {
  const { L, lang } = useLang();
  const fx = useFx();
  const { refresh } = useStudent();
  const [shop, setShop] = useState<any>(null);
  const [cfg, setCfg] = useState<AvatarConfig | null>(null);
  const [tab, setTab] = useState<string>("base");
  const [saving, setSaving] = useState(false);
  useEffect(() => { api("/shop").then((s) => { setShop(s); setCfg(s.avatar); }); }, []);
  if (!shop || !cfg) return <Loading />;
  const owned = shop.items.filter((i: any) => i.owned);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(shop.avatar);
  const set = (patch: Partial<AvatarConfig>) => { sfx.click(); setCfg({ ...cfg, ...patch }); };

  async function save() {
    setSaving(true);
    try { const a = await api("/avatar", { body: cfg }); setShop({ ...shop, avatar: a }); await refresh(); fx.toast(L("Watak disimpan! ✨", "Character saved! ✨"), "success"); sfx.buy(); }
    catch (e: any) { fx.toast(e.message, "error"); } finally { setSaving(false); }
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
      <div className="card flex h-fit flex-col items-center p-5 md:sticky md:top-28">
        <h1 className="text-2xl font-black">🧑‍🎨 {L("Watak Saya", "My Character")}</h1>
        <div className="my-3 rounded-3xl bg-gradient-to-b from-sky-100 to-emerald-100 p-4"><Avatar config={cfg} size={200} animate /></div>
        <button onClick={save} disabled={!dirty || saving} className="btn-green w-full">💾 {L("Simpan", "Save")}</button>
        {dirty && <button onClick={() => setCfg(shop.avatar)} className="mt-2 text-sm font-bold text-slate-500">{L("Batal perubahan", "Undo changes")}</button>}
      </div>
      <div className="card p-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[{ slot: "base", icon: "🧬", ms: "Badan", en: "Body" }, ...SLOTS].map((t) => (
            <button key={t.slot} onClick={() => setTab(t.slot)} className={`chip whitespace-nowrap px-4 py-2 ${tab === t.slot ? "bg-violet-600 text-white" : "bg-indigo-50"}`}>{t.icon} {L(t.ms, t.en)}</button>
          ))}
        </div>
        {tab === "base" ? (
          <div className="space-y-5 pt-2">
            <div>
              <h3 className="mb-2 font-black">{L("Jenis watak", "Character type")}</h3>
              <div className="grid grid-cols-4 gap-2">
                {BASES.map((b) => (
                  <button key={b.id} onClick={() => set({ base: b.id })} className={`rounded-2xl p-2 ${cfg.base === b.id ? "bg-violet-100 ring-4 ring-violet-500" : "bg-indigo-50"}`}>
                    <Avatar config={{ ...cfg, base: b.id }} size={60} className="mx-auto" /><div className="text-xs font-black">{lang === "ms" ? b.ms : b.en}</div>
                  </button>
                ))}
              </div>
            </div>
            {cfg.base !== "robot" && (
              <div>
                <h3 className="mb-2 font-black">{L("Warna kulit", "Skin tone")}</h3>
                <div className="flex flex-wrap gap-3">{SKIN_TONES.map((c, i) => <button key={c} onClick={() => set({ skin: i })} aria-label={`skin ${i + 1}`} className={`h-12 w-12 rounded-full border-4 ${cfg.skin === i ? "border-violet-600" : "border-white"} shadow`} style={{ background: c }} />)}</div>
              </div>
            )}
            <div>
              <h3 className="mb-2 font-black">{L("Warna rambut", "Hair colour")}</h3>
              <div className="flex flex-wrap gap-3">{HAIR_COLORS.map((c) => <button key={c} onClick={() => set({ hairColor: c })} aria-label={c} className={`h-12 w-12 rounded-full border-4 ${cfg.hairColor === c ? "border-violet-600" : "border-white"} shadow`} style={{ background: c }} />)}</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 pt-2 sm:grid-cols-4 lg:grid-cols-5">
            {SLOTS.find((s) => s.slot === tab)!.optional && (
              <button onClick={() => set({ [tab]: null } as any)} className={`flex flex-col items-center justify-center rounded-2xl p-2 ${cfg[tab as ItemSlot] === null ? "bg-violet-100 ring-4 ring-violet-500" : "bg-indigo-50"}`}>
                <div className="text-4xl">🚫</div><div className="text-xs font-black">{L("Tiada", "None")}</div>
              </button>
            )}
            {owned.filter((i: any) => i.slot === tab).map((i: any) => (
              <button key={i.id} onClick={() => set({ [tab]: i.id } as any)} className={`flex flex-col items-center rounded-2xl p-2 ${cfg[tab as ItemSlot] === i.id ? "bg-violet-100 ring-4 ring-violet-500" : "bg-indigo-50"}`}>
                <Avatar config={{ ...cfg, [tab]: i.id }} size={64} />
                <div className="text-center text-xs font-black leading-tight">{lang === "ms" ? i.name.ms : i.name.en}</div>
              </button>
            ))}
            <Link href="/play/shop" className="flex flex-col items-center justify-center rounded-2xl border-4 border-dashed border-violet-200 p-2 text-center text-violet-600">
              <div className="text-3xl">🛍️</div><div className="text-xs font-black">{L("Dapatkan lagi di Kedai", "Get more in the Shop")}</div>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
