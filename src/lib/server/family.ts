import "server-only";
import type { DB, Question, ShopItem, Tier } from "../types";
import { getSettings } from "./economy";

/**
 * QUESTION BANK TIERS
 * One shared Question Bank, managed only by the Super Admin. Every question is labelled
 * Normal, Premium or Pro, and every family (main parent) is assigned a tier by the
 * Super Admin. A family can use questions of its tier and the tiers below it, up to
 * the tier's limit in EACH bank (one bank = one subject in one school year). Children inherit their parent's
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

export const bankKey = (subject: string, year: number) => `${subject}:${year}`;

/**
 * Index of the bank: one list per subject + school year, in stable order. Rebuilt
 * only when the bank changes (questionsRev), so serving questions stays fast even
 * with tens of thousands of questions.
 */
let index: { arr: Question[]; rev: number; banks: Map<string, Question[]> } | null = null;
export function questionBanks(db: DB): Map<string, Question[]> {
  if (index && index.arr === db.questions && index.rev === db.questionsRev) return index.banks;
  const banks = new Map<string, Question[]>();
  for (const q of db.questions) {
    if (q.ownerId) continue;
    const k = bankKey(q.subject, q.year);
    let b = banks.get(k);
    if (!b) banks.set(k, (b = []));
    b.push(q);
  }
  index = { arr: db.questions, rev: db.questionsRev, banks };
  return banks;
}

/** The questions of ONE bank (one subject in one school year). */
export function bank(db: DB, subject: string, year: number): Question[] {
  return questionBanks(db).get(bankKey(subject, year)) || [];
}

/** What a tier gets from one bank: its own and lower-tier questions, lower tiers first, capped at the tier limit. */
function tierSlice(qs: Question[], tier: Tier): Question[] {
  const rank = tierRank(tier);
  return qs
    .filter((q) => q.enabled && tierRank(q.tier) <= rank)
    .map((q, i) => ({ q, i }))
    .sort((a, b) => tierRank(a.q.tier) - tierRank(b.q.tier) || a.i - b.i)
    .slice(0, TIER_LIMIT[tier])
    .map((x) => x.q);
}

/** All questions a tier can use, every bank limited separately (limits are never shared across subjects or years). */
export function tierQuestions(db: DB, tier: Tier, filter?: { subject?: string; year?: number }): Question[] {
  const out: Question[] = [];
  for (const qs of questionBanks(db).values()) {
    const q0 = qs[0];
    if (filter?.subject && q0.subject !== filter.subject) continue;
    if (filter?.year && q0.year !== filter.year) continue;
    out.push(...tierSlice(qs, tier));
  }
  return out;
}

/** Questions that can be served to this family's children (their parent's tier). */
export function activeQuestions(db: DB, familyId: string, filter?: { subject?: string; year?: number }): Question[] {
  return tierQuestions(db, familyTier(db, familyId), filter);
}

export function familyShopItems(db: DB, familyId: string): ShopItem[] {
  const ov = getSettings(db, familyId).shopOverrides;
  return db.shopItems.map((it) => (ov[it.id] ? { ...it, ...ov[it.id] } : it));
}

export function familyShopItem(db: DB, familyId: string, id: string): ShopItem | undefined {
  return familyShopItems(db, familyId).find((i) => i.id === id);
}
