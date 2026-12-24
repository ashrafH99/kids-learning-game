import "server-only";
import crypto from "node:crypto";
import type { DB, Parent, RegistrationLink } from "../types";
import { HttpError } from "./auth";
import { newId } from "./db";

/**
 * Parent registration links made by the Super Admin. Each link has its own secret token and its own
 * capacity; links never affect each other and are never deleted, so their history stays available.
 * The token itself is stored (not a hash) because the owner can copy earlier links from the history.
 * It is only ever sent to the Super Admin.
 *
 * `used` changes only in recordRegistration(), which runs in the same transaction that creates the
 * account, and all transactions are serialised (see db.ts), so a link can never pass its capacity.
 */
export const LINK_CAPACITY = 100;

const isFull = (l: RegistrationLink) => l.used >= l.capacity;

export function createRegistrationLink(db: DB, siteOrigin: string) {
  const link: RegistrationLink = {
    id: newId("rl_"), token: crypto.randomBytes(18).toString("base64url"),
    capacity: LINK_CAPACITY, used: 0, createdAt: new Date().toISOString(), fullAt: null,
  };
  (db.registrationLinks ??= []).push(link);
  return forOwner(link, siteOrigin);
}

/** Every link ever made, newest first (Super Admin only). */
export function listRegistrationLinks(db: DB, siteOrigin: string) {
  return (db.registrationLinks || []).map((l) => forOwner(l, siteOrigin)).reverse();
}

function forOwner(l: RegistrationLink, siteOrigin: string) {
  return {
    id: l.id, url: `${siteOrigin}/register/${l.token}`, used: l.used, capacity: l.capacity, remaining: Math.max(0, l.capacity - l.used),
    status: isFull(l) ? ("FULL" as const) : ("ACTIVE" as const), createdAt: l.createdAt, fullAt: l.fullAt,
  };
}

/** The link for this token, if it still has a place left. Throws otherwise. */
export function requireOpenLink(db: DB, token: unknown): RegistrationLink {
  const link = typeof token === "string" && token ? db.registrationLinks?.find((l) => l.token === token) : undefined;
  if (!link) throw new HttpError(404, "This registration link is not valid. Please contact the administrator for a new registration link.", "registration_link_invalid");
  if (isFull(link)) throw new HttpError(410, `This registration link has reached its maximum registration capacity of ${link.capacity} users. Please contact the administrator for a new registration link.`, "registration_link_full");
  return link;
}

/** Uses one place for a newly created account. Call inside the tx() that creates the account. */
export function recordRegistration(db: DB, token: unknown, parent: Parent) {
  const link = requireOpenLink(db, token);
  parent.registrationLinkId = link.id;
  link.used++;
  if (isFull(link)) link.fullAt = new Date().toISOString();
}
