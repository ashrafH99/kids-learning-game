import "server-only";
import { HttpError, hashSecret } from "./auth";
import { demoIds } from "./demo";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { DB } from "../types";
import { read } from "./db";
import { durationSec } from "./parent";
import { childAccess, childQuestions } from "./family";
import { getSettings } from "./economy";

/**
 * OWNER / SUPER ADMIN
 * There is exactly one owner account and it is NOT stored in the database and has
 * no sign-up form: its credentials live only in server environment variables
 * (ADMIN_EMAIL, ADMIN_PASSWORD), which never reach the browser. The owner gets a
 * separate signed, HttpOnly cookie that parent/child sessions can never produce.
 */
const ADMIN_COOKIE = "eq_admin";
const ADMIN_MAX_AGE = 60 * 60 * 4; // 4 hours

const adminEmail = () => (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const adminPassword = () => process.env.ADMIN_PASSWORD || "";

/** Which owner settings are present (never their values), so setup problems can be explained. */
export function adminSetupCheck() {
  return {
    emailSet: !!adminEmail(),
    passwordSet: !!adminPassword(),
    passwordLongEnough: adminPassword().length >= 12,
    environment: process.env.VERCEL_ENV || (process.env.VERCEL ? "vercel" : "local"),
  };
}

export function adminConfigured() {
  return !!adminEmail() && adminPassword().length >= 12;
}

function sameText(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkAdminCredentials(email: string, password: string) {
  if (!adminConfigured()) return false;
  // Evaluate both comparisons to keep timing independent of which one fails.
  const e = sameText(email.trim().toLowerCase(), adminEmail());
  const p = sameText(password, adminPassword());
  return e && p;
}

function adminKey() {
  // Bound to the owner's credentials: changing ADMIN_EMAIL/ADMIN_PASSWORD logs out every owner session.
  const base = process.env.EDUQUEST_SECRET || read((db) => db.secret);
  return crypto.createHmac("sha256", base).update("owner:" + adminEmail() + ":" + adminPassword()).digest();
}

function sign(payload: string) {
  return crypto.createHmac("sha256", adminKey()).update(payload).digest("base64url");
}

export async function setAdminSession() {
  const exp = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE;
  const payload = `owner.${exp}`;
  (await cookies()).set(ADMIN_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "strict", path: "/", maxAge: ADMIN_MAX_AGE,
    secure: process.env.VERCEL === "1" || process.env.EDUQUEST_SECURE_COOKIES === "1",
  });
}

export async function clearAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!adminConfigured()) return false;
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return false;
  const [role, expS, sig] = raw.split(".");
  if (role !== "owner" || !expS || !sig) return false;
  const expected = sign(`${role}.${expS}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  return Number(expS) > Date.now() / 1000;
}

export async function requireAdmin() {
  if (!(await isAdmin())) throw new HttpError(401, "Super Admin login required");
}

/** The four Owner Control Panel numbers, computed live from the database. */
export function ownerStats(all: DB) {
  // Records of the removed demo account are left out of every number and list.
  const demo = demoIds(all);
  const db: DB = { ...all, parents: all.parents.filter((p) => !demo.parents.has(p.id)), students: all.students.filter((s) => !demo.students.has(s.id)), sessions: all.sessions.filter((s) => !demo.students.has(s.studentId)) };
  const students = new Set(db.students.map((s) => s.id));
  const played = new Set(
    db.sessions
      .filter((s) => students.has(s.studentId) && (s.status === "finished" || Object.keys(s.answers || {}).length > 0))
      .map((s) => s.studentId),
  );
  return {
    websiteVisitors: (db.visitors || []).length,
    parentsRegistered: db.parents.length,
    childrenRegistered: db.students.length,
    childrenPlayed: played.size,
    families: familyList(db),
    updatedAt: new Date().toISOString(),
  };
}

/** Every family: parent name, their children and each child's total time spent playing/learning. */
function familyList(db: DB) {
  const playSec = new Map<string, number>();
  const lastPlayed = new Map<string, string>();
  for (const s of db.sessions) {
    if (!(s.status === "finished" || Object.keys(s.answers || {}).length > 0)) continue;
    playSec.set(s.studentId, (playSec.get(s.studentId) || 0) + durationSec(s));
    const at = s.finishedAt || s.lastActivityAt;
    if (!lastPlayed.has(s.studentId) || at > lastPlayed.get(s.studentId)!) lastPlayed.set(s.studentId, at);
  }
  return db.parents
    .filter((p) => !p.ownerId)
    .map((p) => {
      const children = db.students
        .filter((s) => s.parentId === p.id)
        .map((s) => {
          const a = childAccess(db, s);
          const subjects = getSettings(db, s.parentId).enabledSubjects;
          const available = childQuestions(db, s, { year: s.year }).filter((q) => subjects.includes(q.subject)).length;
          return {
            id: s.id, name: s.fullName, year: s.year, active: s.active, playSec: playSec.get(s.id) || 0, lastPlayed: lastPlayed.get(s.id) || null,
            override: s.accessOverride?.tier ? { tier: s.accessOverride.tier } : null,
            // Entitlement = subjects × tier limit for the child's school year; "available" = questions in the bank today.
            access: { tier: a.tier, perSubject: a.perSubject, from: a.from, subjects: subjects.length, entitled: subjects.length * a.perSubject, available },
          };
        })
        .sort((a, b) => b.playSec - a.playSec);
      const logins = db.parents.filter((x) => x.id === p.id || x.ownerId === p.id)
        .map((x) => ({ id: x.id, name: x.name, email: x.email, isOwner: !x.ownerId, mustChange: !!x.mustChangePassword, passwordChangedAt: x.passwordChangedAt || null }));
      return { id: p.id, name: p.name, email: p.email, logins, tier: p.tier || "normal", registeredAt: p.createdAt, children, totalPlaySec: children.reduce((a, c) => a + c.playSec, 0) };
    })
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|curl|wget|python-requests|node-fetch|axios/i;
export function looksLikeBot(ua: string) {
  return !ua || BOT.test(ua);
}

/**
 * Super Admin: give a parent login a new temporary password (passwords are stored only as hashes,
 * so nobody, not even the owner, can see the old one). The temporary password is returned once;
 * the parent's earlier logins end and they must choose their own password at the next login.
 */
const TEMP_CHARS = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i
export function adminResetParentPassword(db: DB, parentId: string) {
  const p = db.parents.find((x) => x.id === parentId);
  if (!p || p.demo) throw new HttpError(404, "Parent not found");
  const pick = (n: number) => Array.from(crypto.randomBytes(n), (b) => TEMP_CHARS[b % TEMP_CHARS.length]).join("");
  const temp = `${pick(4)}-${pick(4)}-${pick(4)}`;
  p.passwordHash = hashSecret(temp);
  p.mustChangePassword = true;
  p.failedLogins = 0; p.lockedUntil = null;
  p.passwordChangedAt = new Date().toISOString(); // ends their earlier logins
  db.resetTokens = (db.resetTokens || []).filter((t) => t.parentId !== p.id); // old email links stop working
  return { email: p.email, name: p.name, tempPassword: temp };
}
