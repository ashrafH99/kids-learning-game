import "server-only";
import crypto from "node:crypto";
import type { DB } from "../types";
import { HttpError, hashSecret } from "./auth";
import { newId } from "./db";

/**
 * Parent password reset. A reset link holds a random one-time secret; only its SHA-256 hash is stored.
 * A link works once, for 30 minutes, and a newer link replaces older ones. After a reset, the parent's
 * earlier logins (on any device) end. Requests are limited per email and per network so the form cannot
 * be used to flood someone's inbox, and the answer is the same whether or not the email has an account.
 */
export const RESET_MINUTES = 30;
const PER_EMAIL_HOUR = 3, PER_NETWORK_HOUR = 10;
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export type ResetToken = { id: string; parentId: string; tokenHash: string; expiresAt: string; usedAt: string | null; at: string };
export type ResetRequest = { email: string; ip: string; at: string };

/** Records the request and returns a new link secret for the parent, or null (no account, demo, or too many requests). */
export function createReset(db: DB, emailRaw: string, ipHash: string): { token: string; email: string; name: string } | null {
  const email = emailRaw.trim().toLowerCase();
  const now = Date.now(), hourAgo = now - 3600000;
  db.resetRequests = (db.resetRequests || []).filter((r) => new Date(r.at).getTime() > hourAgo);
  db.resetTokens = (db.resetTokens || []).filter((t) => !t.usedAt && new Date(t.expiresAt).getTime() > now);
  if (db.resetRequests.filter((r) => r.ip === ipHash).length >= PER_NETWORK_HOUR) throw new HttpError(429, "Too many requests from this network. Try again in an hour.");
  const tooManyForEmail = db.resetRequests.filter((r) => r.email === email).length >= PER_EMAIL_HOUR;
  db.resetRequests.push({ email, ip: ipHash, at: new Date().toISOString() });
  const p = db.parents.find((x) => x.email === email && !x.demo);
  if (!p || tooManyForEmail) return null; // same answer either way: no hint whether the account exists
  const token = crypto.randomBytes(32).toString("base64url");
  db.resetTokens = db.resetTokens.filter((t) => t.parentId !== p.id);
  db.resetTokens.push({ id: newId("rt_"), parentId: p.id, tokenHash: sha(token), expiresAt: new Date(now + RESET_MINUTES * 60000).toISOString(), usedAt: null, at: new Date().toISOString() });
  return { token, email: p.email, name: p.name };
}

function findToken(db: DB, token: unknown) {
  const t = String(token || "");
  if (!/^[A-Za-z0-9_-]{30,64}$/.test(t)) return null;
  const h = Buffer.from(sha(t), "hex");
  return (db.resetTokens || []).find((x) => {
    const s = Buffer.from(x.tokenHash, "hex");
    return s.length === h.length && crypto.timingSafeEqual(s, h) && !x.usedAt && new Date(x.expiresAt).getTime() > Date.now();
  }) || null;
}

const EXPIRED = "This reset link has expired or was already used. Please ask for a new one.";

export function checkReset(db: DB, token: unknown) {
  const t = findToken(db, token);
  if (!t) throw new HttpError(400, EXPIRED, "reset_invalid");
  const p = db.parents.find((x) => x.id === t.parentId);
  if (!p) throw new HttpError(400, EXPIRED, "reset_invalid");
  return { email: p.email };
}

export function finishReset(db: DB, token: unknown, password: unknown, confirm: unknown) {
  const next = String(password || "");
  if (next.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
  if (next !== String(confirm ?? next)) throw new HttpError(400, "The two passwords do not match");
  const t = findToken(db, token);
  const p = t && db.parents.find((x) => x.id === t.parentId);
  if (!t || !p) throw new HttpError(400, EXPIRED, "reset_invalid");
  p.passwordHash = hashSecret(next);
  p.failedLogins = 0; p.lockedUntil = null;
  p.mustChangePassword = false; // the parent chose this password themselves
  p.passwordChangedAt = new Date().toISOString(); // ends earlier logins
  t.usedAt = new Date().toISOString();
  db.resetTokens = (db.resetTokens || []).filter((x) => x.parentId !== p.id);
  return { ok: true, email: p.email };
}

export function resetEmail(link: string, name: string) {
  const subject = "Reset your EduQuest password / Tetapkan semula kata laluan EduQuest";
  const text = `Hi ${name},\n\nWe received a request to reset the password of your EduQuest parent account. Open this link to choose a new password (it works once, for ${RESET_MINUTES} minutes):\n\n${link}\n\nIf you did not ask for this, you can ignore this email: your password stays the same.\n\n---\n\nKami menerima permintaan untuk menetapkan semula kata laluan akaun ibu bapa EduQuest anda. Buka pautan di atas untuk memilih kata laluan baharu (sah sekali sahaja, selama ${RESET_MINUTES} minit). Jika anda tidak membuat permintaan ini, abaikan emel ini.\n\nEduQuest Malaysia`;
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1e293b">
<h2 style="color:#4338ca">EduQuest Malaysia</h2>
<p>Hi ${esc(name)},</p>
<p>We received a request to reset the password of your EduQuest parent account.</p>
<p><a href="${esc(link)}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
<p style="font-size:13px;color:#64748b">This link works once, for ${RESET_MINUTES} minutes. If you did not ask for this, ignore this email: your password stays the same.</p>
<hr style="border:none;border-top:1px solid #e2e8f0">
<p style="font-size:13px;color:#64748b">Kami menerima permintaan untuk menetapkan semula kata laluan akaun ibu bapa anda. Tekan butang di atas untuk memilih kata laluan baharu (sah sekali sahaja, selama ${RESET_MINUTES} minit). Jika anda tidak membuat permintaan ini, abaikan emel ini.</p>
<p style="font-size:12px;color:#94a3b8">If the button does not work, copy this link: ${esc(link)}</p></div>`;
  return { subject, text, html };
}
