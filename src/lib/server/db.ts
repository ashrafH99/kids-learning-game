import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DB, Question } from "../types";
import { loadSeedQuestions, loadShipped, loadVocab, shippedKey } from "./content";
import { TIERS, TIER_LIMIT, tierRank } from "../tiers";
import { SHOP_ITEMS } from "../shopCatalog";
import postgres from "postgres";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * STORAGE
 * Two modes, chosen automatically:
 *  - "postgres": when DATABASE_URL (or POSTGRES_URL) is set. Required on Vercel.
 *  - "local":    otherwise. A JSON file on disk, for a home computer or VPS.
 *
 * LOCAL MODE DATABASE
 * A single JSON document persisted on disk (data/eduquest-db.json).
 * All reads/writes happen inside the Node.js server process. Mutations are run
 * synchronously via `tx()`, so two concurrent requests can never interleave in
 * the middle of a reward or purchase (Node runs JS on one thread). The file is
 * written atomically (temp file + rename) after each transaction.
 *
 * Migration path: see supabase/schema.sql and docs/SUPABASE_MIGRATION.md.
 */
const DATA_DIR = process.env.EDUQUEST_DATA_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "eduquest-db.json");
const DB_VERSION = 1;

type G = typeof globalThis & { __eduquestDb?: DB };
const g = globalThis as G;

function emptyDb(): DB {
  return {
    version: DB_VERSION,
    secret: crypto.randomBytes(32).toString("hex"),
    parents: [],
    students: [],
    settings: [],
    questions: [],
    questionsRev: 0,
    shopItems: [],
    inventory: [],
    coinTx: [],
    xpTx: [],
    sessions: [],
    attempts: [],
    achievements: [],
    questClaims: [],
    vocab: [],
    deletedSeedIds: [],
    signupLog: [],
    visitors: [],
    registrationLinks: [],
    adminLogin: { fails: 0, lockedUntil: null },
  };
}

/** Merge content files into the DB without overwriting parent edits. */
/** Mark the Question Bank as changed (call after any change to db.questions). */
export function touchQuestions(db: DB) {
  db.questionsRev = (db.questionsRev || 0) + 1;
}

function syncSeeds(db: DB) {
  db.questionsRev ??= 0;
  let changed = false;
  // The Question Bank is now managed only by the Super Admin. Questions that families
  // wrote earlier move into the shared bank switched OFF, so the owner can review them
  // before any child sees them (nothing is deleted, nothing is shown to other families).
  db.questions = db.questions.map((q) => {
    if (!q.ownerId && q.tier) return q;
    changed = true;
    return q.ownerId ? { ...q, ownerId: null, enabled: false, tier: q.tier || "normal" } : { ...q, tier: "normal" as const };
  });
  if (refreshBuiltIns(db)) changed = true;
  if (topUpBanks(db)) changed = true;
  // School years are no longer chosen by the Super Admin: every child uses the year the
  // parent set on the child's profile. Drop year settings saved by the earlier admin screen.
  for (const p of db.parents as any[]) if ("allowedYears" in p) delete p.allowedYears;
  for (const st of db.students) {
    const ov = st.accessOverride as any;
    if (ov && "years" in ov) st.accessOverride = ov.tier ? { tier: ov.tier } : undefined;
    // The earlier "religion" setting (and the child's own pick in Challenges) became the
    // parent's Islamic Studies / Moral Education setting.
    const old = st as any;
    if ("religion" in old || "challengeSubject" in old) {
      if (!st.religiousSubject) {
        if (old.religion === "other") st.religiousSubject = "pm";
        else if (old.challengeSubject === "pi" || old.challengeSubject === "pm") st.religiousSubject = old.challengeSubject;
        else if (old.religion === "islam") st.religiousSubject = "pi";
      }
      delete old.religion; delete old.challengeSubject;
    }
  }
  const itemIds = new Set(db.shopItems.map((i) => i.id));
  for (const it of SHOP_ITEMS) if (!itemIds.has(it.id)) db.shopItems.push({ ...it });
  db.vocab = loadVocab();
  if (changed) touchQuestions(db);
}

/**
 * Brings the built-in questions in line with the current bank files. A built-in question
 * the Super Admin never edited (its fingerprint is in shipped.txt) is replaced by the new
 * version when its tier or wording changed, keeping whether it is switched on, or removed
 * when the bank no longer ships it (topUpBanks then adds its replacement). Edited, imported
 * and custom questions are never touched.
 */
export function refreshBuiltIns(db: DB): number {
  const shipped = loadShipped();
  if (!shipped.size) return 0;
  const seeds = new Map(loadSeedQuestions().map((q) => [q.id, q]));
  let changed = 0;
  const next: Question[] = [];
  for (const q of db.questions) {
    if (q.source !== "seed" || q.ownerId || !shipped.has(shippedKey(q))) { next.push(q); continue; }
    const s = seeds.get(q.id);
    if (!s) { changed++; continue; }
    if (shippedKey(s) === shippedKey(q)) next.push(q);
    else { next.push({ ...s, enabled: q.enabled, verified: q.verified, reference: q.reference }); changed++; }
  }
  if (changed) db.questions = next;
  return changed;
}

/**
 * Fills every bank (one subject, one school year) up to its tier targets with the
 * built-in questions: Normal 50, Normal+Premium 200, all tiers 500 (TIER_LIMIT is
 * cumulative). It counts the questions the bank already has switched on, then adds
 * only the missing ones, so it is safe to run on every start: a full bank gets
 * nothing, a new database gets everything, and an existing one gets exactly the
 * difference. A question the Super Admin deleted is never added again.
 */
export function topUpBanks(db: DB): number {
  const have = new Set(db.questions.map((q) => q.id));
  const deleted = new Set(db.deletedSeedIds);
  const count = new Map<string, number[]>(); // bank → enabled questions per tier
  const counts = (k: string) => { let c = count.get(k); if (!c) count.set(k, (c = TIERS.map(() => 0))); return c; };
  for (const q of db.questions) if (q.enabled && !q.ownerId) counts(`${q.subject}:${q.year}`)[tierRank(q.tier)]++;
  let added = 0;
  for (const q of loadSeedQuestions()) {
    if (have.has(q.id) || deleted.has(q.id)) continue;
    const c = counts(`${q.subject}:${q.year}`), rank = tierRank(q.tier);
    // Adding a question of tier `rank` uses a place in that tier and every tier above it.
    let fits = true;
    for (let t = rank; t < TIERS.length; t++) if (c.slice(0, t + 1).reduce((a, b) => a + b, 0) >= TIER_LIMIT[TIERS[t]]) fits = false;
    if (!fits) continue;
    db.questions.push(q); have.add(q.id); c[rank]++; added++;
  }
  return added;
}

const PG_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

function load(): DB {
  if (PG_URL) {
    if (!g.__eduquestDb) throw new Error("Postgres store not loaded: wrap the request in withStore()");
    return g.__eduquestDb;
  }
  if (g.__eduquestDb) return g.__eduquestDb;
  if (process.env.VERCEL) throw new Error("No database configured. On Vercel, set DATABASE_URL (Supabase or Neon Postgres connection string) and redeploy.");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let db: DB;
  if (fs.existsSync(DB_FILE)) {
    db = { ...emptyDb(), ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) };
  } else {
    db = emptyDb();
  }
  syncSeeds(db);
  g.__eduquestDb = db;
  persist(db);
  return db;
}

function persist(db: DB) {
  if (PG_URL) return; // written once at the end of the request by withStore()
  const tmp = DB_FILE + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}

/** Read-only access. Do not mutate the returned object. */
export function read<T>(fn: (db: DB) => T): T {
  return fn(load());
}

/** Atomic, synchronous transaction. Throwing rolls back (in-memory snapshot). */
export function tx<T>(fn: (db: DB) => T): T {
  const db = load();
  // The Question Bank can hold tens of thousands of questions, so it is not serialised
  // for every transaction: question objects are never changed in place (changes replace
  // them), so keeping the old array of references is enough to roll back.
  const { questions, ...rest } = db;
  const snapshot = JSON.stringify(rest);
  const questionsBefore = questions.slice();
  try {
    const result = fn(db);
    persist(db);
    return result;
  } catch (e) {
    g.__eduquestDb = { ...JSON.parse(snapshot), questions: questionsBefore };
    throw e;
  }
}

export function newId(prefix = ""): string {
  return prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}

export const storageInfo = { mode: (PG_URL ? "postgres" : "local") as "postgres" | "local", file: PG_URL ? null : DB_FILE };

/* ------------------------------------------------------------------ *
 * POSTGRES MODE (Supabase, Neon, Vercel Postgres, any PostgreSQL)
 * Each top-level collection of the DB document is one row in
 * `eduquest_store`. Every API request runs inside one SQL transaction that
 * first takes a transaction-scoped advisory lock, so requests from any number
 * of serverless instances are fully serialised (same guarantees as local
 * mode). Only collections whose content changed are written back, and only
 * rows whose version changed are re-downloaded into the instance cache.
 *
 * The Question Bank has its own table, `eduquest_questions`: one row per
 * question with subject, year and tier as indexed columns, so every bank
 * (one subject in one school year) and every tier can be queried on its own
 * and only the questions that change are written. The `questionsRev` row in
 * eduquest_store tells other instances when to reload questions.
 * ------------------------------------------------------------------ */
const SCHEMA = [
  `create table if not exists eduquest_store (key text primary key, version bigint not null, data jsonb not null, updated_at timestamptz not null default now())`,
  `create table if not exists eduquest_questions (
     id text primary key,
     subject text not null,
     year smallint not null check (year >= 1),
     tier text not null default 'normal' check (tier in ('normal', 'premium', 'pro')),
     enabled boolean not null default true,
     position bigint not null,
     data jsonb not null,
     updated_at timestamptz not null default now()
   )`,
  `create index if not exists eduquest_questions_bank_idx on eduquest_questions (subject, year, tier, position)`,
  // Super Admin picture library (used by questions). Pictures are stored here, not in the JSON
  // store, so loading the store never downloads image bytes.
  `create table if not exists eduquest_images (
     id text primary key,
     mime text not null,
     bytes bytea not null,
     width integer not null,
     height integer not null,
     name text not null default '',
     alt text not null default '',
     size integer not null,
     version integer not null default 1,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now()
   )`,
];
type PgState = {
  sql: postgres.Sql; ready?: Promise<unknown>; versions: Record<string, number>; saved: Record<string, string>;
  /** Last saved JSON of each question, and the order position of each, as stored in eduquest_questions. */
  savedQ: Map<string, string>; pos: Map<string, number>; maxPos: number;
};
type G2 = typeof globalThis & { __eduquestPg?: PgState };
/** The SQL transaction of the request that is running (per async context, so concurrent requests never share it). */
const txStore = new AsyncLocalStorage<postgres.TransactionSql>();
const g2 = globalThis as G2;
const LOCK_ID = 727274001;

/**
 * Vercel's Neon/Supabase integrations add URL options (sslmode, channel_binding,
 * supa, pgbouncer...) that the driver would otherwise forward to the server as
 * unknown settings. Keep the URL clean and use SSL for every non-local host.
 */
function pgTarget(raw: string): { url: string; ssl: false | "require" } {
  const u = new URL(raw.replace(/^postgresql:/, "postgres:"));
  const mode = u.searchParams.get("sslmode");
  u.search = "";
  const local = ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
  return { url: u.toString(), ssl: mode === "disable" || (local && !mode) ? false : "require" };
}

function pg(): PgState {
  if (!g2.__eduquestPg) {
    // prepare:false keeps it compatible with transaction-mode poolers (Supabase :6543, Neon pooler)
    const { url, ssl } = pgTarget(PG_URL);
    const sql = postgres(url, { max: 1, prepare: false, idle_timeout: 20, connect_timeout: 15, ssl, onnotice: () => {} });
    g2.__eduquestPg = { sql, versions: {}, saved: {}, savedQ: new Map(), pos: new Map(), maxPos: 0 };
  }
  const st = g2.__eduquestPg;
  st.ready ??= (async () => { for (const q of SCHEMA) await st.sql.unsafe(q); })()
    .catch((e) => { st.ready = undefined; throw e; });
  return st;
}

/** Run one API request against Postgres. No-op wrapper in local mode. */
export async function withStore<T>(fn: () => Promise<T>): Promise<T> {
  if (!PG_URL) return fn();
  const st = pg();
  await st.ready;
  let failed: unknown = null;
  let out: T | undefined;
  try {
    await st.sql.begin(async (t) => {
      await t`select pg_advisory_xact_lock(${LOCK_ID})`;
      const rows = await t<{ key: string; version: string }[]>`select key, version from eduquest_store`;
      const remote: Record<string, number> = Object.fromEntries(rows.map((r) => [r.key, Number(r.version)]));
      const cold = !g.__eduquestDb;
      const stale = rows.map((r) => r.key).filter((k) => cold || st.versions[k] !== remote[k]);
      const db: DB = cold ? emptyDb() : g.__eduquestDb!;
      if (cold) { st.versions = {}; st.saved = {}; st.savedQ = new Map(); st.pos = new Map(); st.maxPos = 0; }
      const legacyBlob = stale.includes("questions"); // questions stored the old way (one JSON row)
      if (stale.length) {
        const fresh = await t<{ key: string; data: unknown }[]>`select key, data from eduquest_store where key in ${t(stale)}`;
        for (const r of fresh) {
          (db as any)[r.key] = r.data;
          st.versions[r.key] = remote[r.key];
          st.saved[r.key] = JSON.stringify(r.data);
        }
      }
      if (legacyBlob) {
        // One-time move from the old single JSON row into eduquest_questions (written below).
        await t`delete from eduquest_store where key = 'questions'`;
        delete st.saved.questions; delete st.versions.questions;
        touchQuestions(db);
      } else if (cold || stale.includes("questionsRev")) {
        const qs = await t<{ id: string; position: string; data: Question }[]>`select id, position, data from eduquest_questions order by position`;
        db.questions = qs.map((r) => r.data);
        st.savedQ = new Map(qs.map((r) => [r.id, JSON.stringify(r.data)]));
        st.pos = new Map(qs.map((r) => [r.id, Number(r.position)]));
        st.maxPos = qs.reduce((m, r) => Math.max(m, Number(r.position)), 0);
      }
      if (cold) syncSeeds(db);
      g.__eduquestDb = db;

      try { out = await txStore.run(t, fn); } catch (e) { failed = e; } // keep committed in-memory changes (e.g. failed-login counters)

      const cur = g.__eduquestDb!; // tx() rollback may have swapped the object
      if (JSON.stringify(cur.questionsRev) !== st.saved.questionsRev) await saveQuestions(t, st, cur.questions);
      for (const key of Object.keys(cur)) {
        if (key === "questions") continue; // stored in eduquest_questions
        const json = JSON.stringify((cur as any)[key]);
        if (json === st.saved[key]) continue;
        const v = (remote[key] ?? 0) + 1;
        await t`insert into eduquest_store (key, version, data, updated_at) values (${key}, ${v}, ${t.json((cur as any)[key])}, now())
                on conflict (key) do update set version = excluded.version, data = excluded.data, updated_at = now()`;
        st.versions[key] = v;
        st.saved[key] = json;
      }
    });
  } catch (e) {
    g.__eduquestDb = undefined; // cache may be out of step with the database: reload next request
    throw e;
  }
  if (failed) throw failed;
  return out as T;
}

/**
 * SQL handle for side tables (e.g. eduquest_images): inside withStore() this is the request's
 * transaction (the pool has one connection, so a second query outside it would wait forever);
 * outside withStore() it is the plain connection. Null in local mode.
 */
export async function sqlHandle(): Promise<postgres.Sql | postgres.TransactionSql | null> {
  if (!PG_URL) return null;
  const t = txStore.getStore();
  if (t) return t;
  const st = pg();
  await st.ready;
  return st.sql;
}
export const DATA_PATH = DATA_DIR;

/** Write only the questions that were added, changed or deleted since the last save. */
async function saveQuestions(t: postgres.TransactionSql, st: PgState, questions: Question[]) {
  const seen = new Set<string>();
  const rows: { id: string; subject: string; year: number; tier: string; enabled: boolean; position: number; data: Question }[] = [];
  for (const q of questions) {
    seen.add(q.id);
    const json = JSON.stringify(q);
    if (st.savedQ.get(q.id) === json) continue;
    let position = st.pos.get(q.id);
    if (position === undefined) { position = ++st.maxPos; st.pos.set(q.id, position); }
    rows.push({ id: q.id, subject: q.subject, year: q.year, tier: q.tier || "normal", enabled: q.enabled, position, data: q });
  }
  const gone = [...st.savedQ.keys()].filter((id) => !seen.has(id));
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500).map((r) => ({ ...r, data: t.json(r.data as any) }));
    await t`insert into eduquest_questions ${t(chunk as any, "id", "subject", "year", "tier", "enabled", "position", "data")}
            on conflict (id) do update set subject = excluded.subject, year = excluded.year, tier = excluded.tier,
              enabled = excluded.enabled, position = excluded.position, data = excluded.data, updated_at = now()`;
  }
  for (let i = 0; i < gone.length; i += 1000) await t`delete from eduquest_questions where id in ${t(gone.slice(i, i + 1000))}`;
  for (const r of rows) st.savedQ.set(r.id, JSON.stringify(r.data));
  for (const id of gone) { st.savedQ.delete(id); st.pos.delete(id); }
}

