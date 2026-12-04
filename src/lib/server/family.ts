import "server-only";
import type { DB, Question, ShopItem, Tier } from "../types";
import { getSettings } from "./economy";

/**
 * QUESTION BANK TIERS
 * One shared Question Bank, managed only by the Super Admin. Every question is labelled
 * Normal, Premium or Pro, and every family (main parent) is assigned a tier by the
 * Super Admin. A family can use questions of its tier and the tiers below it, up to
 * the tier's limit per subject for each school Standard. Children inherit their parent's
 * tier. Everything below runs on the server: questions outside the tier are never
 * served, counted or listed for that family.
 */
export const TIERS: Tier[] = ["normal", "premium", "pro"];
export const TIER_LIMIT: Record<Tier, number> = { normal: 50, premium: 200, pro: 1000 };
export const tierRank = (t: Tier | undefined | null) => TIERS.indexOf(t || "normal");
export const isTier = (t: unknown): t is Tier => TIERS.includes(t as Tier);

export function familyTier(db: DB, familyId: string): Tier {
  return db.parents.find((p) => p.id === familyId)?.tier || "normal";
}

/** Questions included in a tier, per subject and Standard, in a stable order (lower tiers first). */
export function tierQuestions(db: DB, tier: Tier): Question[] {
  const rank = tierRank(tier), limit = TIER_LIMIT[tier];
  const groups = new Map<string, { q: Question; i: number }[]>();
  db.questions.forEach((q, i) => {
    if (!q.enabled || q.ownerId || tierRank(q.tier) > rank) return;
    const k = q.subject + ":" + q.year;
    let g = groups.get(k);
    if (!g) groups.set(k, (g = []));
    g.push({ q, i });
  });
  const out: Question[] = [];
  for (const g of groups.values()) {
    g.sort((a, b) => tierRank(a.q.tier) - tierRank(b.q.tier) || a.i - b.i);
    for (const x of g.slice(0, limit)) out.push(x.q);
  }
  return out;
}

/** Questions that can be served to this family's children (their parent's tier). */
export function activeQuestions(db: DB, familyId: string): Question[] {
  return tierQuestions(db, familyTier(db, familyId));
}

export function familyShopItems(db: DB, familyId: string): ShopItem[] {
  const ov = getSettings(db, familyId).shopOverrides;
  return db.shopItems.map((it) => (ov[it.id] ? { ...it, ...ov[it.id] } : it));
}

export function familyShopItem(db: DB, familyId: string, id: string): ShopItem | undefined {
  return familyShopItems(db, familyId).find((i) => i.id === id);
}
