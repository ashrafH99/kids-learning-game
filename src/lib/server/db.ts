import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DB } from "../types";
import { loadSeedQuestions, loadVocab } from "./content";
import { SHOP_ITEMS } from "../shopCatalog";
import postgres from "postgres";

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
    adminLogin: { fails: 0, lockedUntil: null },
  };
}

/** Merge content files into the DB without overwriting parent edits. */
function syncSeeds(db: DB) {
  const existing = new Set(db.questions.map((q) => q.id));
  const deleted = new Set(db.deletedSeedIds);
  for (const q of loadSeedQuestions()) {
    if (!existing.has(q.id) && !deleted.has(q.id)) db.questions.push(q);
  }
  const itemIds = new Set(db.shopItems.map((i) => i.id));
  for (const it of SHOP_ITEMS) if (!itemIds.has(it.id)) db.shopItems.push({ ...it });
  db.vocab = loadVocab();
  // The Question Bank is now managed only by the Super Admin. Questions that families
  // wrote earlier move into the shared bank switched OFF, so the owner can review them
  // before any child sees them (nothing is deleted, nothing is shown to other families).
  for (const q of db.questions) if (q.ownerId) { q.ownerId = null; q.enabled = false; q.tier ??= "normal"; }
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
  const snapshot = JSON.stringify(db);
  try {
    const result = fn(db);
    persist(db);
    return result;
  } catch (e) {
    g.__eduquestDb = JSON.parse(snapshot);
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
 * ------------------------------------------------------------------ */
type PgState = { sql: postgres.Sql; ready?: Promise<unknown>; versions: Record<string, number>; saved: Record<string, string> };
type G2 = typeof globalThis & { __eduquestPg?: PgState };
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
    g2.__eduquestPg = { sql, versions: {}, saved: {} };
  }
  const st = g2.__eduquestPg;
  st.ready ??= st.sql`create table if not exists eduquest_store (key text primary key, version bigint not null, data jsonb not null, updated_at timestamptz not null default now())`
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
      if (cold) { st.versions = {}; st.saved = {}; }
      if (stale.length) {
        const fresh = await t<{ key: string; data: unknown }[]>`select key, data from eduquest_store where key in ${t(stale)}`;
        for (const r of fresh) {
          (db as any)[r.key] = r.data;
          st.versions[r.key] = remote[r.key];
          st.saved[r.key] = JSON.stringify(r.data);
        }
      }
      if (cold) syncSeeds(db);
      g.__eduquestDb = db;

      try { out = await fn(); } catch (e) { failed = e; } // keep committed in-memory changes (e.g. failed-login counters)

      const cur = g.__eduquestDb!; // tx() rollback may have swapped the object
      for (const key of Object.keys(cur)) {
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
