import "server-only";
import crypto from "node:crypto";
import type { DB, Student } from "../types";
import { HttpError, hashSecret } from "./auth";
import { newId } from "./db";
import { defaultAvatar } from "./student";

/**
 * Private demo link for the Super Admin: opens a built-in demo family (Pro tier, one demo child
 * per school year and religious subject) without a password, so new questions and features can be
 * checked quickly. The link's secret is made on the server, shown once, and only its SHA-256 hash is
 * stored. Turning the link off or making a new one stops the old link at once. The demo family has no
 * usable password, so it cannot be logged into any other way, and it never sees other families' data.
 */
const DEMO_EMAIL = "demo@eduquest.invalid";
const hash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export function demoStatus(db: DB) {
  return { enabled: !!db.demo, createdAt: db.demo?.createdAt ?? null };
}

/** New secret link (replaces any earlier one). Returns the secret once; it is not stored. */
export function newDemoLink(db: DB) {
  const token = crypto.randomBytes(24).toString("base64url");
  db.demo = { tokenHash: hash(token), createdAt: new Date().toISOString() };
  demoFamily(db);
  return { token, ...demoStatus(db) };
}

export function disableDemo(db: DB) {
  db.demo = null;
  return demoStatus(db);
}

/** Throws unless the token matches the current demo link. */
export function checkDemoToken(db: DB, token: unknown) {
  const t = String(token || "");
  const stored = db.demo?.tokenHash;
  if (!stored || !/^[A-Za-z0-9_-]{20,64}$/.test(t)) throw new HttpError(404, "This demo link is not valid any more. Ask the owner for a new one.", "demo_invalid");
  const a = Buffer.from(hash(t), "hex"), b = Buffer.from(stored, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(404, "This demo link is not valid any more. Ask the owner for a new one.", "demo_invalid");
}

/** The demo family's main parent (made on first use, Pro tier). */
export function demoFamily(db: DB) {
  let p = db.parents.find((x) => x.demo);
  if (!p) {
    p = { id: newId("pa_"), name: "Demo", email: DEMO_EMAIL, passwordHash: hashSecret(crypto.randomBytes(32).toString("hex")), createdAt: new Date().toISOString(), failedLogins: 0, lockedUntil: null, ownerId: null, demo: true, tier: "pro" };
    db.parents.push(p);
  }
  p.tier = "pro";
  return p;
}

/** The demo child for a school year and religious subject (made on first use). */
export function demoChild(db: DB, year: number, religious: "pi" | "pm"): Student {
  if (!Number.isInteger(year) || year < 1 || year > 6) throw new HttpError(400, "Choose Year 1–6");
  const p = demoFamily(db);
  const name = `Demo Tahun ${year} ${religious === "pi" ? "PI" : "PM"}`;
  let s = db.students.find((x) => x.parentId === p.id && x.fullName === name);
  if (!s) {
    s = {
      id: newId("st_"), parentId: p.id, fullName: name, username: `demo_${year}_${religious}_${newId().slice(0, 6)}`, pinHash: hashSecret(crypto.randomBytes(16).toString("hex")),
      year, avatar: defaultAvatar(year - 1), xp: 0, coins: 200, streak: { current: 0, best: 0, lastDate: null }, active: true, createdAt: new Date().toISOString(),
      pinFails: 0, lockedUntil: null, religiousSubject: religious,
    };
    db.students.push(s);
  }
  s.active = true;
  return s;
}

/** Ids of the demo family and its children, to leave them out of the owner's statistics. */
export function demoIds(db: DB) {
  const parents = new Set(db.parents.filter((p) => p.demo).map((p) => p.id));
  return { parents, students: new Set(db.students.filter((s) => parents.has(s.parentId)).map((s) => s.id)) };
}
