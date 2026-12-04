import "server-only";
import type { DB, Question, ShopItem } from "../types";
import { getSettings } from "./economy";

/**
 * Multi-family scoping.
 * - Sample (seed) questions and the shop catalogue are shared by every family.
 * - Each family can hide sample questions, add its own questions, and change
 *   shop prices/availability. None of that is visible to other families.
 * `familyId` is always the main parent's id (student.parentId / requireParent().id).
 */
export function isFamilyQuestion(q: Question, familyId: string) {
  return !q.ownerId || q.ownerId === familyId;
}

/** Questions this family can see, with `enabled` reflecting the family's choices. */
export function familyQuestionList(db: DB, familyId: string): Question[] {
  const hidden = new Set(getSettings(db, familyId).hiddenQuestionIds);
  return db.questions
    .filter((q) => isFamilyQuestion(q, familyId))
    .map((q) => (!q.ownerId && hidden.has(q.id) ? { ...q, enabled: false } : q));
}

/** Questions that can be served to this family's children. */
export function activeQuestions(db: DB, familyId: string): Question[] {
  return familyQuestionList(db, familyId).filter((q) => q.enabled);
}

export function familyShopItems(db: DB, familyId: string): ShopItem[] {
  const ov = getSettings(db, familyId).shopOverrides;
  return db.shopItems.map((it) => (ov[it.id] ? { ...it, ...ov[it.id] } : it));
}

export function familyShopItem(db: DB, familyId: string, id: string): ShopItem | undefined {
  return familyShopItems(db, familyId).find((i) => i.id === id);
}
