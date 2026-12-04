"use client";
import Avatar from "./Avatar";
import type { AvatarConfig } from "@/lib/types";

export const RARITY: Record<string, { ms: string; en: string; c: string }> = {
  common: { ms: "Biasa", en: "Common", c: "bg-slate-100 text-slate-600" },
  rare: { ms: "Jarang", en: "Rare", c: "bg-sky-100 text-sky-700" },
  epic: { ms: "Epik", en: "Epic", c: "bg-violet-100 text-violet-700" },
  legendary: { ms: "Legenda", en: "Legendary", c: "bg-amber-100 text-amber-700" },
};

/** Preview an item on the student's own avatar (live try-on). */
export function tryOn(base: AvatarConfig, item: { id: string; slot: string }): AvatarConfig {
  const next = { ...base, [item.slot]: item.id } as AvatarConfig;
  if (item.slot === "costume") next.costume = item.id;
  return next;
}

export function ItemThumb({ base, item, size = 80 }: { base: AvatarConfig; item: any; size?: number }) {
  // Show the item on a neutral version of the avatar so it is clearly visible.
  const neutral: AvatarConfig = { ...base, hat: null, glasses: null, accessory: null, costume: null };
  return <Avatar config={tryOn(neutral, item)} size={size} />;
}
