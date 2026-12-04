import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DB } from "../types";
import { loadSeedQuestions, loadVocab } from "./content";
import { SHOP_ITEMS } from "../shopCatalog";

/**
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
}

function load(): DB {
  if (g.__eduquestDb) return g.__eduquestDb;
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

export const storageInfo = { mode: "local" as const, file: DB_FILE };
