import "server-only";
import type { DB, Question, SubjectId, Tier } from "../types";
import { SCHOOL_YEARS, SUBJECT_IDS } from "../subjects";
import { newId, touchQuestions } from "./db";
import { HttpError } from "./auth";
import { buildQuestion } from "./content";
import { TIERS, TIER_LIMIT, bank, cleanYears, isTier, tierRank, tierSlice } from "./family";

/**
 * Question Bank management — SUPER ADMIN ONLY.
 * Every function here is only reachable through /api/admin/* routes, which call
 * requireAdmin() first. Parents and children have no route to any of it.
 *
 * Structure: every subject has one separate bank per school year (e.g. Mathematics
 * Year 3). Tier limits apply to each bank on its own and are never shared across
 * subjects or years. Questions are never changed in place: an edit replaces the
 * object, and every change calls touchQuestions() (see db.ts).
 */

type QIn = Partial<Omit<Question, "options">> & { options?: string[] | string };

function fieldsFrom(b: QIn): string[] {
  const opts = Array.isArray(b.options) ? b.options.join(";") : b.options || "";
  return [String(b.year ?? ""), b.topic || "", b.subtopic || "", String(b.difficulty ?? 1), b.type || "mcq", b.question || "", opts, b.answer || "", b.explanation || ""];
}

function bankQuestions(db: DB) {
  return db.questions.filter((q) => !q.ownerId);
}

/**
 * Throws if a bank (one subject in one school year) holds more ACTIVE questions than a
 * tier allows (tiers include the tiers below). Switched-off questions take no place, so
 * the Super Admin can switch one off and add or switch on another instead.
 */
function assertCapacity(db: DB, subject: string, year: number) {
  const qs = bank(db, subject, year).filter((q) => q.enabled);
  for (const t of TIERS) {
    const n = qs.filter((q) => tierRank(q.tier) <= tierRank(t)).length;
    if (n > TIER_LIMIT[t]) {
      throw new HttpError(409, `${t[0].toUpperCase() + t.slice(1)} is full for this subject in Year ${year}: it can hold ${TIER_LIMIT[t]} questions (including lower tiers). Put this question in a higher tier, or remove one first.`, "tier_full");
    }
  }
}

export function listBank(db: DB, f: { year?: number; subject?: string; tier?: string; q?: string }) {
  const needle = (f.q || "").toLowerCase();
  return bankQuestions(db).filter((x) =>
    (!f.year || x.year === f.year) && (!f.subject || x.subject === f.subject) && (!f.tier || (x.tier || "normal") === f.tier) &&
    (!needle || (x.question + " " + x.topic).toLowerCase().includes(needle)),
  ).map((x) => ({ ...x, tier: x.tier || "normal" }));
}

/**
 * One row per bank (subject × school year), counted from the questions actually stored:
 *   normal / premium / pro  active questions labelled with each tier
 *   available[tier]         questions a family on that tier really gets from this bank
 *                           (its own and lower tiers, capped at the limit) — the same
 *                           list the game serves, so the dashboard can never overstate it
 *   inactive                questions switched off (take no place)
 */
export function bankSummary(db: DB) {
  const rows = SUBJECT_IDS.flatMap((subject) => SCHOOL_YEARS.map((year) => {
    const all = bank(db, subject, year), qs = all.filter((q) => q.enabled);
    const c = { normal: 0, premium: 0, pro: 0 } as Record<Tier, number>;
    for (const q of qs) c[q.tier || "normal"]++;
    const available = Object.fromEntries(TIERS.map((t) => [t, tierSlice(all, t).length])) as Record<Tier, number>;
    return { subject, year, ...c, available, inactive: all.length - qs.length };
  }));
  return { limits: TIER_LIMIT, subjects: SUBJECT_IDS, years: SCHOOL_YEARS, rows };
}

function tierOf(b: QIn, fallback: Tier): Tier {
  if (b.tier === undefined) return fallback;
  if (!isTier(b.tier)) throw new HttpError(400, "Tier must be normal, premium or pro");
  return b.tier;
}

export function createBankQuestion(db: DB, b: QIn) {
  const built = buildQuestion(b.subject as SubjectId, fieldsFrom(b), "custom");
  if (typeof built === "string") throw new HttpError(400, built);
  if (b.lang === "en" || b.lang === "ms") built.lang = b.lang;
  if (b.reference) { built.reference = b.reference; built.verified = !!b.verified; }
  if (isDuplicate(db, built)) throw new HttpError(409, "This question is already in the bank", "duplicate");
  const q: Question = { ...built, id: newId("q_"), ownerId: null, tier: tierOf(b, "normal"), enabled: b.enabled ?? true };
  db.questions.push(q);
  touchQuestions(db);
  assertCapacity(db, q.subject, q.year);
  return q;
}

function isDuplicate(db: DB, q: Question, exceptId?: string) {
  const text = q.question.trim().toLowerCase();
  return bank(db, q.subject, q.year).some((x) => x.id !== exceptId && x.question.trim().toLowerCase() === text);
}

function find(db: DB, id: string) {
  const q = bankQuestions(db).find((x) => x.id === id);
  if (!q) throw new HttpError(404, "Question not found");
  return q;
}

export function updateBankQuestion(db: DB, id: string, b: QIn) {
  const old = find(db, id);
  let next: Question = { ...old };
  const content = ["year", "topic", "subtopic", "difficulty", "type", "question", "options", "answer", "explanation"].some((k) => k in b);
  if (content) {
    const merged = { ...old, ...b, subject: old.subject } as QIn;
    const q = buildQuestion(old.subject, fieldsFrom(merged), old.source);
    if (typeof q === "string") throw new HttpError(400, q);
    next = { ...next, ...q, id: old.id, source: old.source, ownerId: null, lang: merged.lang || q.lang, reference: merged.reference || old.reference, verified: merged.verified ?? old.verified };
    if (isDuplicate(db, next, id)) throw new HttpError(409, "This question is already in the bank", "duplicate");
  } else {
    if (b.reference !== undefined) next.reference = String(b.reference);
    if (b.verified !== undefined) next.verified = !!b.verified;
  }
  if (b.enabled !== undefined) next.enabled = !!b.enabled;
  next.tier = tierOf(b, old.tier || "normal");
  next.updatedAt = new Date().toISOString();
  db.questions = db.questions.map((x) => (x.id === id ? next : x));
  touchQuestions(db);
  assertCapacity(db, next.subject, next.year);
  return next;
}

export function deleteBankQuestion(db: DB, id: string) {
  const q = find(db, id);
  db.questions = db.questions.filter((x) => x.id !== id);
  touchQuestions(db);
  // Built-in sample questions would come back on the next start unless remembered.
  if (q.source === "seed" && !db.deletedSeedIds.includes(id)) db.deletedSeedIds.push(id);
}

/** Minimal RFC-4180 CSV parser (quotes, escaped quotes, newlines in quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); rows.push(row); row = []; cur = "";
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export const CSV_HEADER = ["year", "subject", "topic", "subtopic", "difficulty", "type", "question", "options", "answer", "explanation"];

/** CSV import; an optional "tier" column (normal/premium/pro) places each row, default = the chosen tier. */
export function importBankCsv(db: DB, text: string, defaultTier: unknown) {
  const fallback: Tier = isTier(defaultTier) ? defaultTier : "normal";
  const rows = parseCsv(text);
  if (!rows.length) throw new HttpError(400, "Empty CSV");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = CSV_HEADER.filter((h) => !header.includes(h));
  if (missing.length) throw new HttpError(400, "Missing columns: " + missing.join(", "));
  const col = (r: string[], name: string) => (header.includes(name) ? r[header.indexOf(name)] ?? "" : "");
  let added = 0, skipped = 0;
  const errors: string[] = [];
  rows.slice(1).forEach((r, i) => {
    const subject = col(r, "subject").trim().toLowerCase() as SubjectId;
    const tierCell = col(r, "tier").trim().toLowerCase();
    if (tierCell && !isTier(tierCell)) { errors.push(`Row ${i + 2}: tier must be normal, premium or pro`); return; }
    const built = buildQuestion(subject, [col(r, "year"), col(r, "topic"), col(r, "subtopic"), col(r, "difficulty"), col(r, "type"), col(r, "question"), col(r, "options"), col(r, "answer"), col(r, "explanation")], "import");
    if (typeof built === "string") { errors.push(`Row ${i + 2}: ${built}`); return; }
    if (isDuplicate(db, built)) { skipped++; return; }
    const q: Question = { ...built, id: newId("q_"), ownerId: null, tier: (tierCell as Tier) || fallback };
    db.questions.push(q);
    touchQuestions(db);
    try { assertCapacity(db, q.subject, q.year); } catch (e: any) {
      db.questions.pop();
      touchQuestions(db);
      errors.push(`Row ${i + 2}: ${e.message}`);
      return;
    }
    added++;
  });
  return { added, skipped, errors: errors.slice(0, 50), errorCount: errors.length };
}

function yearsInput(v: unknown): number[] | null {
  if (v === null || (Array.isArray(v) && v.length === 0)) return null;
  const ys = cleanYears(v);
  if (!ys || (Array.isArray(v) && ys.length !== new Set(v.map(Number)).size)) throw new HttpError(400, `Years must be school years ${SCHOOL_YEARS[0]}–${SCHOOL_YEARS[SCHOOL_YEARS.length - 1]}`);
  return ys;
}

function mainParent(db: DB, parentId: string) {
  const p = db.parents.find((x) => x.id === parentId);
  if (!p) throw new HttpError(404, "Parent not found");
  return p.ownerId ? db.parents.find((x) => x.id === p.ownerId) || p : p;
}

/**
 * Assign a family's Question Bank access: tier and allowed school years
 * (years: null/[] = each child's own year). Co-parents and children inherit it.
 */
export function setFamilyAccess(db: DB, parentId: string, b: { tier?: unknown; years?: unknown }) {
  const main = mainParent(db, parentId);
  if (b.tier !== undefined) {
    if (!isTier(b.tier)) throw new HttpError(400, "Tier must be normal, premium or pro");
    main.tier = b.tier;
  }
  if (b.years !== undefined) main.allowedYears = yearsInput(b.years);
  return { id: main.id, name: main.name, tier: main.tier || "normal", years: main.allowedYears || null };
}

/** Kept for older clients: tier only. */
export function setFamilyTier(db: DB, parentId: string, tier: unknown) {
  if (!isTier(tier)) throw new HttpError(400, "Tier must be normal, premium or pro");
  return setFamilyAccess(db, parentId, { tier });
}

/** Per-child override (null = inherit from the parent) for tier and/or years. */
export function setChildAccess(db: DB, studentId: string, b: { tier?: unknown; years?: unknown }) {
  const s = db.students.find((x) => x.id === studentId);
  if (!s) throw new HttpError(404, "Child not found");
  const ov = { ...(s.accessOverride || {}) };
  if (b.tier !== undefined) {
    if (b.tier !== null && !isTier(b.tier)) throw new HttpError(400, "Tier must be normal, premium, pro or null (inherit)");
    ov.tier = b.tier as Tier | null;
  }
  if (b.years !== undefined) ov.years = yearsInput(b.years);
  s.accessOverride = ov.tier || ov.years ? { tier: ov.tier || null, years: ov.years || null } : undefined;
  return { id: s.id, override: s.accessOverride || null };
}
