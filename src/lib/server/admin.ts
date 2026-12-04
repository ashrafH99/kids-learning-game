import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { DB } from "../types";
import { read } from "./db";
import { HttpError } from "./auth";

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
export function ownerStats(db: DB) {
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
    updatedAt: new Date().toISOString(),
  };
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|curl|wget|python-requests|node-fetch|axios/i;
export function looksLikeBot(ua: string) {
  return !ua || BOT.test(ua);
}
