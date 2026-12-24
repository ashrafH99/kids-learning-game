import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { read } from "./db";
import { demoIds } from "./demo";
import type { Parent, Student } from "../types";

const COOKIE = "eq_session";
const MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(secret, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifySecret(secret: string, stored: string): boolean {
  const [alg, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const test = crypto.scryptSync(secret, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === test.length && crypto.timingSafeEqual(expected, test);
}

function secret() {
  return process.env.EDUQUEST_SECRET || read((db) => db.secret);
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export type Role = "parent" | "student";
export interface Auth { role: Role; id: string }

export async function setSession(role: Role, id: string) {
  // Expiry in milliseconds (older cookies hold seconds; both are accepted), so a password reset can end
  // every login made before it, even one made a moment earlier.
  const exp = Date.now() + MAX_AGE_SEC * 1000;
  const payload = `${role}.${id}.${exp}`;
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL === "1" || process.env.EDUQUEST_SECURE_COOKIES === "1",
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getAuth(): Promise<Auth | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [role, id, expS, sig] = parts;
  const payload = `${role}.${id}.${expS}`;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const expN = Number(expS), expMs = expN > 1e12 ? expN : expN * 1000;
  if (!Number.isFinite(expMs) || expMs < Date.now()) return null;
  if (role !== "parent" && role !== "student") return null;
  // Ensure the account still exists / is active.
  // A parent login made before the last password reset no longer counts.
  // The removed demo account can never be used, even with a login made before it was removed.
  const issuedMs = expMs - MAX_AGE_SEC * 1000;
  const ok = read((db) =>
    demoIds(db)[role === "parent" ? "parents" : "students"].has(id) ? false
    : role === "parent"
      ? db.parents.some((p) => p.id === id && !(p.passwordChangedAt && new Date(p.passwordChangedAt).getTime() > issuedMs))
      : db.students.some((s) => s.id === id && s.active),
  );
  return ok ? { role, id } : null;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

/**
 * Returns the family's main parent record (so every query is scoped to the family),
 * with the logged-in parent's own name/email and `loginId`.
 */
export async function requireParent(opts: { allowMustChange?: boolean } = {}): Promise<Parent> {
  const a = await getAuth();
  if (!a || a.role !== "parent") throw new HttpError(401, "Parent login required");
  return read((db) => {
    const me = db.parents.find((p) => p.id === a.id)!;
    // After the Super Admin gave a temporary password, only "choose a new password" is allowed.
    if (me.mustChangePassword && !opts.allowMustChange) throw new HttpError(403, "Please choose a new password first.", "must_change_password");
    const owner = me.ownerId ? db.parents.find((p) => p.id === me.ownerId) : me;
    if (!owner) throw new HttpError(401, "Parent login required");
    return { ...owner, name: me.name, email: me.email, loginId: me.id, isOwner: !me.ownerId };
  });
}

export async function requireStudent(): Promise<Student> {
  const a = await getAuth();
  if (!a || a.role !== "student") throw new HttpError(401, "Student login required");
  return read((db) => db.students.find((s) => s.id === a.id)!);
}
