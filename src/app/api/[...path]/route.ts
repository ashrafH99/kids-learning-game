import { NextRequest, NextResponse } from "next/server";
import { BAD_LANGUAGE_MESSAGE, findBadWord } from "@/lib/badwords";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { Parent } from "@/lib/types";
import { read, tx, newId, storageInfo, withStore } from "@/lib/server/db";
import { HttpError, clearSession, getAuth, hashSecret, requireParent, requireStudent, setSession, verifySecret } from "@/lib/server/auth";
import { answerQuestion, finishSession, getSessionForStudent, startSession } from "@/lib/server/sessions";
import { buyItem, claimQuest, coinHistory, examHistory, leaderboard, saveAvatar, shopView, studentHome, topicsFor } from "@/lib/server/student";
import * as P from "@/lib/server/parent";
import * as QB from "@/lib/server/questionBank";
import { getSettings } from "@/lib/server/economy";
import * as IMG from "@/lib/server/images";
import * as AI from "@/lib/server/ai";
import * as DEMO from "@/lib/server/demo";
import * as RESET from "@/lib/server/reset";
import * as REG from "@/lib/server/registration";
import { emailConfigured, sendEmail, siteUrl } from "@/lib/server/email";
import { adminResetParentPassword, adminConfigured, adminSetupCheck, checkAdminCredentials, clearAdminSession, isAdmin, looksLikeBot, ownerStats, requireAdmin, setAdminSession } from "@/lib/server/admin";

export const dynamic = "force-dynamic";
// AI question generation can take up to a few minutes.
export const maxDuration = 300;

type Ctx = { params: Record<string, string>; body: any; url: URL; ip: string; ua: string };
type Handler = (c: Ctx) => Promise<unknown> | unknown;

const FAMILY_COOKIE = "eq_family";
const VISITOR_COOKIE = "eq_vid";
function familySig(parentId: string) {
  return crypto.createHmac("sha256", read((db) => db.secret) + "family").update(parentId).digest("base64url");
}

const LOCK_AFTER = 5;
function lockMsg(until: string) {
  const mins = Math.ceil((new Date(until).getTime() - Date.now()) / 60000);
  return `Too many attempts. Try again in ${mins} minute(s).`;
}

const routes: Record<string, Handler> = {
  // ---------- auth ----------
  "GET /auth/status": async () => {
    const auth = await getAuth();
    return { needsSetup: read((db) => db.parents.length === 0), signupOpen: true, auth, storage: storageInfo.mode, setupCodeRequired: !!process.env.EDUQUEST_SETUP_CODE };
  },
  // Parent registration (open to any parent). /auth/setup kept as an alias for older clients.
  "POST /auth/signup": (c) => signup(c),
  "POST /auth/setup": (c) => signup(c),
  // Opening a registration link only checks it; a place is used when an account is created.
  "POST /auth/registration-link/check": async ({ body }) => { read((db) => REG.requireOpenLink(db, body.token)); return { ok: true }; },
  "POST /auth/parent": async ({ body }) => {
    const email = String(body.email || "").trim().toLowerCase();
    const res = tx((db) => {
      const p = db.parents.find((x) => x.email === email);
      if (!p) return { ok: false as const };
      if (p.lockedUntil && new Date(p.lockedUntil).getTime() > Date.now()) throw new HttpError(429, lockMsg(p.lockedUntil));
      if (!verifySecret(String(body.password || ""), p.passwordHash)) {
        p.failedLogins++;
        if (p.failedLogins >= LOCK_AFTER) { p.lockedUntil = new Date(Date.now() + 10 * 60000).toISOString(); p.failedLogins = 0; }
        return { ok: false as const };
      }
      p.failedLogins = 0; p.lockedUntil = null;
      return { ok: true as const, id: p.id, familyId: p.ownerId || p.id, mustChange: !!p.mustChangePassword };
    });
    if (!res.ok) throw new HttpError(401, "Incorrect email or password");
    await setSession("parent", res.id);
    await rememberFamily(res.familyId);
    return { ok: true, mustChange: res.mustChange };
  },
  "GET /auth/family": async () => {
    // Child profiles are only listed on devices where a parent of that family has logged in.
    const pid = await deviceFamily();
    if (!pid) return { linked: false, students: [] };
    return {
      linked: true,
      students: read((db) => db.students.filter((s) => s.parentId === pid && s.active)
        .map((s) => ({ id: s.id, username: s.username, name: s.fullName.split(" ")[0], avatar: s.avatar, year: s.year }))),
    };
  },
  "POST /auth/forget-device": async () => {
    (await cookies()).delete(FAMILY_COOKIE);
    return { ok: true };
  },
  "POST /auth/student": async ({ body }) => {
    const studentId = String(body.studentId || "");
    const username = String(body.username || "").trim().toLowerCase();
    const pin = String(body.pin || "");
    // Profile + PIN login only works for the family linked to this device.
    const family = studentId ? await deviceFamily() : null;
    if (studentId && !family) throw new HttpError(401, "This device is not linked to a family. A parent must log in on this device first.", "device_not_linked");
    const res = tx((db) => {
      const s = studentId
        ? db.students.find((x) => x.id === studentId && x.parentId === family && x.active)
        : db.students.find((x) => x.username === username && x.active);
      if (!s) return { ok: false as const };
      if (s.lockedUntil && new Date(s.lockedUntil).getTime() > Date.now()) throw new HttpError(429, lockMsg(s.lockedUntil));
      if (!/^\d{4}$/.test(pin) || !verifySecret(pin, s.pinHash)) {
        s.pinFails++;
        if (s.pinFails >= LOCK_AFTER) { s.lockedUntil = new Date(Date.now() + 5 * 60000).toISOString(); s.pinFails = 0; }
        return { ok: false as const };
      }
      s.pinFails = 0; s.lockedUntil = null;
      return { ok: true as const, id: s.id };
    });
    if (!res.ok) throw new HttpError(401, "Wrong PIN");
    await setSession("student", res.id);
    return { ok: true };
  },
  // ---------- forgotten parent password ----------
  "GET /auth/forgot/status": async () => ({ emailReady: emailConfigured() }),
  "POST /auth/forgot": async ({ body, ip, url }) => {
    if (!emailConfigured()) throw new HttpError(503, "Password reset by email is not set up on this website yet. Please contact the website owner.", "email_not_configured");
    const email = String(body.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Please enter a valid email address");
    const ipHash = crypto.createHash("sha256").update(ip + read((db) => db.secret) + "reset").digest("base64url").slice(0, 16);
    const made = tx((db) => RESET.createReset(db, email, ipHash));
    if (made) {
      const link = `${siteUrl(url.origin)}/parent/reset?token=${made.token}`;
      const m = RESET.resetEmail(link, made.name);
      try { await sendEmail(made.email, m.subject, m.text, m.html); }
      catch { throw new HttpError(502, "The email could not be sent right now. Please try again in a few minutes."); }
    }
    // Same answer whether or not the email has an account.
    return { ok: true, minutes: RESET.RESET_MINUTES };
  },
  "POST /auth/reset/check": async ({ body }) => read((db) => RESET.checkReset(db, body.token)),
  "POST /auth/reset": async ({ body }) => tx((db) => RESET.finishReset(db, body.token, body.password, body.confirm)),
  // Private demo link (made by the Super Admin): opens the demo family without a password.
  "POST /auth/demo": async ({ body }) => {
    const as = body.as === "parent" ? "parent" : "student";
    const religious = body.religious === "pm" ? "pm" : "pi";
    const id = tx((db) => {
      DEMO.checkDemoToken(db, body.token);
      return as === "parent" ? DEMO.demoFamily(db).id : DEMO.demoChild(db, Number(body.year), religious).id;
    });
    await setSession(as, id);
    // The device stays linked to its own family (the demo never replaces the family cookie).
    return { ok: true, as };
  },
  "POST /auth/logout": async () => {
    await clearSession();
    return { ok: true };
  },

  // ---------- visitor tracking (anonymous, first-party cookie, no IP stored) ----------
  "POST /track/visit": async ({ ua }) => {
    if (looksLikeBot(ua)) return { ok: true };
    const jar = await cookies();
    let vid = jar.get(VISITOR_COOKIE)?.value || "";
    if (!/^[A-Za-z0-9_-]{16,40}$/.test(vid)) vid = "";
    const isNew = !vid;
    if (!vid) vid = crypto.randomBytes(16).toString("base64url");
    tx((db) => {
      db.visitors ??= [];
      if (isNew || !db.visitors.some((v) => v.id === vid)) db.visitors.push({ id: vid, at: new Date().toISOString() });
    });
    if (isNew) jar.set(VISITOR_COOKIE, vid, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 730, secure: process.env.VERCEL === "1" || process.env.EDUQUEST_SECURE_COOKIES === "1" });
    return { ok: true };
  },

  // ---------- owner / super admin ----------
  "GET /admin/session": async () => ({ configured: adminConfigured(), authed: await isAdmin(), setup: adminConfigured() ? undefined : adminSetupCheck() }),
  "POST /admin/login": async ({ body }) => {
    if (!adminConfigured()) throw new HttpError(503, "Super Admin is not set up. Add ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in Vercel → Settings → Environment Variables, then redeploy.", "admin_not_configured");
    const ok = tx((db) => {
      db.adminLogin ??= { fails: 0, lockedUntil: null };
      const st = db.adminLogin;
      if (st.lockedUntil && new Date(st.lockedUntil).getTime() > Date.now()) throw new HttpError(429, lockMsg(st.lockedUntil));
      if (!checkAdminCredentials(String(body.email || ""), String(body.password || ""))) {
        st.fails++;
        if (st.fails >= LOCK_AFTER) { st.lockedUntil = new Date(Date.now() + 15 * 60000).toISOString(); st.fails = 0; }
        return false;
      }
      st.fails = 0; st.lockedUntil = null;
      return true;
    });
    if (!ok) throw new HttpError(401, "Incorrect email or password");
    await setAdminSession();
    return { ok: true };
  },
  "POST /admin/parents/:id/reset-password": async ({ params }) => { await requireAdmin(); return tx((db) => adminResetParentPassword(db, params.id)); },
  "GET /admin/demo": async () => { await requireAdmin(); return read((db) => DEMO.demoStatus(db)); },
  "POST /admin/demo": async () => { await requireAdmin(); return tx((db) => DEMO.newDemoLink(db)); },
  "DELETE /admin/demo": async () => { await requireAdmin(); return tx((db) => DEMO.disableDemo(db)); },
  "GET /admin/registration-links": async ({ url }) => { await requireAdmin(); return read((db) => REG.listRegistrationLinks(db, siteUrl(url.origin))); },
  "POST /admin/registration-links": async ({ url }) => { await requireAdmin(); return tx((db) => REG.createRegistrationLink(db, siteUrl(url.origin))); },
  "POST /admin/logout": async () => { await clearAdminSession(); return { ok: true }; },
  "GET /admin/stats": async () => { await requireAdmin(); return read((db) => ownerStats(db)); },
  // Question Bank + tiers: Super Admin only (parents and children have no route to these).
  "PATCH /admin/parents/:id/tier": async ({ params, body }) => { await requireAdmin(); return tx((db) => QB.setFamilyTier(db, params.id, body.tier)); },
  "PATCH /admin/students/:id/access": async ({ params, body }) => { await requireAdmin(); return tx((db) => QB.setChildTier(db, params.id, body.tier ?? null)); },
  "GET /admin/questions": async ({ url }) => {
    await requireAdmin();
    const year = Number(url.searchParams.get("year")) || undefined;
    return read((db) => QB.listBank(db, { year, subject: url.searchParams.get("subject") || undefined, tier: url.searchParams.get("tier") || undefined, q: url.searchParams.get("q") || undefined }));
  },
  "GET /admin/questions/summary": async () => { await requireAdmin(); return read((db) => QB.bankSummary(db)); },
  "POST /admin/questions": async ({ body }) => { await requireAdmin(); await checkImages(body.extra); return tx((db) => QB.createBankQuestion(db, body)); },
  "PATCH /admin/questions/:id": async ({ params, body }) => { await requireAdmin(); await checkImages(body.extra); return tx((db) => QB.updateBankQuestion(db, params.id, body)); },
  // ---------- picture library (Super Admin only) ----------
  "GET /admin/images": async () => {
    await requireAdmin();
    const list = await IMG.listImages();
    return read((db) => list.map((m) => ({ ...m, url: `/api/img/${m.id}?v=${m.version}`, used: IMG.imageUsage(db, m.id).length })));
  },
  "POST /admin/images": async ({ body }) => { await requireAdmin(); return IMG.saveImage(body); },
  "POST /admin/images/:id/replace": async ({ params, body }) => { await requireAdmin(); return IMG.saveImage(body, params.id); },
  "PATCH /admin/images/:id": async ({ params, body }) => { await requireAdmin(); return IMG.updateImageDetails(params.id, body); },
  "DELETE /admin/images/:id": async ({ params, url }) => {
    await requireAdmin();
    const used = read((db) => IMG.imageUsage(db, params.id).length);
    if (used && url.searchParams.get("force") !== "1") throw new HttpError(409, `This picture is used by ${used} question(s). Remove it anyway? Those questions will be shown without it.`, "image_in_use");
    if (!(await IMG.imageExists(params.id))) throw new HttpError(404, "Picture not found");
    const changed = tx((db) => IMG.stripImage(db, params.id));
    await IMG.removeImage(params.id);
    return { ok: true, questionsUpdated: changed };
  },
  // ---------- AI question drafts (Super Admin only; never published without approval) ----------
  "GET /admin/ai/status": async () => { await requireAdmin(); return AI.aiStatus(); },
  "GET /admin/drafts": async ({ url }) => { await requireAdmin(); return read((db) => AI.listDrafts(db, url.searchParams.get("status") || "pending")); },
  // generate / regenerate call the AI outside the store lock (see UNLOCKED below).
  "POST /admin/drafts/generate": async ({ body }) => {
    const { p, existing } = await withStore(async () => { await requireAdmin(); return read((db) => AI.generationContext(db, body)); });
    const raw = await AI.generate(p, existing);
    return withStore(async () => { await requireAdmin(); return tx((db) => AI.saveDrafts(db, p, raw)); });
  },
  "PATCH /admin/drafts/:id": async ({ params, body }) => { await requireAdmin(); return tx((db) => AI.editDraft(db, params.id, body)); },
  "POST /admin/drafts/:id/approve": async ({ params, body }) => { await requireAdmin(); return tx((db) => AI.approveDraft(db, params.id, body)); },
  "POST /admin/drafts/:id/reject": async ({ params, body }) => { await requireAdmin(); return tx((db) => AI.rejectDraft(db, params.id, body)); },
  "POST /admin/drafts/:id/regenerate": async ({ params }) => {
    const { d, existing } = await withStore(async () => { await requireAdmin(); return read((db) => AI.regenerationContext(db, params.id)); });
    const raw = await AI.regenerate(d, existing);
    return withStore(async () => { await requireAdmin(); return tx((db) => AI.replaceDraft(db, params.id, raw)); });
  },
  "DELETE /admin/questions/:id": async ({ params }) => { await requireAdmin(); tx((db) => QB.deleteBankQuestion(db, params.id)); return { ok: true }; },
  "POST /admin/questions/import": async ({ body }) => { await requireAdmin(); for (const id of new Set(String(body.csv || "").match(/img_[a-z0-9]{8,32}/g) || [])) await checkImages({ image: id }); return tx((db) => QB.importBankCsv(db, String(body.csv || ""), body.tier)); },

  // ---------- student ----------
  "GET /student/home": async () => { const s = await requireStudent(); return read((db) => studentHome(db, s)); },
  "GET /student/topics": async ({ url }) => {
    const s = await requireStudent();
    return read((db) => topicsFor(db, s, Number(url.searchParams.get("year")) || 0, url.searchParams.get("subject") || "mt"));
  },
  "POST /session/start": async ({ body }) => { const s = await requireStudent(); return tx((db) => startSession(db, me(db, s.id), body)); },
  "GET /session/:id": async ({ params }) => { const s = await requireStudent(); return read((db) => getSessionForStudent(db, s, params.id)); },
  "POST /session/:id/answer": async ({ params, body }) => { const s = await requireStudent(); return tx((db) => answerQuestion(db, me(db, s.id), params.id, Number(body.idx), body.answer)); },
  "POST /session/:id/finish": async ({ params, body }) => { const s = await requireStudent(); return tx((db) => finishSession(db, me(db, s.id), params.id, { moves: Number(body.moves) || 0 })); },
  "GET /student/exams": async () => { const s = await requireStudent(); return read((db) => examHistory(db, s)); },
  "GET /student/coins": async () => { const s = await requireStudent(); return read((db) => coinHistory(db, s)); },
  "POST /quests/:id/claim": async ({ params }) => { const s = await requireStudent(); return tx((db) => claimQuest(db, me(db, s.id), params.id)); },
  "GET /shop": async () => { const s = await requireStudent(); return read((db) => shopView(db, s)); },
  "POST /shop/buy": async ({ body }) => { const s = await requireStudent(); return tx((db) => buyItem(db, me(db, s.id), String(body.itemId))); },
  "POST /avatar": async ({ body }) => { const s = await requireStudent(); return tx((db) => saveAvatar(db, me(db, s.id), body)); },
  "GET /leaderboard": async () => { const s = await requireStudent(); return read((db) => leaderboard(db, s)); },

  // ---------- parent ----------
  "GET /parent/overview": async () => { const p = await requireParent(); return read((db) => P.overview(db, p)); },
  "POST /parent/students": async ({ body }) => { const p = await requireParent(); return tx((db) => P.createStudent(db, p, body)); },
  "PATCH /parent/students/:id": async ({ params, body }) => { const p = await requireParent(); return tx((db) => P.updateStudent(db, p, params.id, body)); },
  "DELETE /parent/students/:id": async ({ params, url }) => { const p = await requireParent(); return tx((db) => P.deleteStudent(db, p, params.id, url.searchParams.get("confirm") || "")); },
  "GET /parent/students/:id": async ({ params }) => { const p = await requireParent(); return read((db) => P.childAnalytics(db, p, params.id)); },
  "POST /parent/students/:id/coins": async ({ params, body }) => { const p = await requireParent(); return tx((db) => P.adjustCoins(db, p, params.id, body)); },
  "GET /parent/exams": async () => { const p = await requireParent(); return read((db) => P.allExams(db, p)); },
  "GET /parent/exams/:id": async ({ params }) => { const p = await requireParent(); return read((db) => P.examReview(db, p, params.id)); },
  "GET /parent/activity": async ({ url }) => {
    const p = await requireParent();
    const q = Object.fromEntries(url.searchParams.entries());
    return read((db) => P.activityList(db, p, q));
  },
  "GET /parent/coins": async () => { const p = await requireParent(); return read((db) => P.allCoinTx(db, p)); },
  // ---------- family parents ----------
  "GET /parent/parents": async () => {
    const p = await requireParent();
    return read((db) => db.parents.filter((x) => x.id === p.id || x.ownerId === p.id)
      .map((x) => ({ id: x.id, name: x.name, email: x.email, isOwner: !x.ownerId, isMe: x.id === p.loginId, createdAt: x.createdAt })));
  },
  "POST /parent/parents": async ({ body }) => {
    const p = await requireParent();
    if (!p.isOwner) throw new HttpError(403, "Only the main parent can add parents");
    if (read((db) => db.parents.find((x) => x.id === p.id)?.demo)) throw new HttpError(403, "Parents cannot be added to the demo family");
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2) throw new HttpError(400, "Name is required");
    if (findBadWord(name)) throw new HttpError(400, BAD_LANGUAGE_MESSAGE, "bad_language");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Valid email is required");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
    return tx((db) => {
      if (db.parents.some((x) => x.email === email)) throw new HttpError(409, "That email already has an account");
      if (db.parents.filter((x) => x.ownerId === p.id).length >= 5) throw new HttpError(400, "Maximum 5 additional parents");
      const np = { id: newId("p_"), name, email, passwordHash: hashSecret(password), createdAt: new Date().toISOString(), failedLogins: 0, lockedUntil: null, ownerId: p.id };
      db.parents.push(np);
      return { id: np.id, name, email };
    });
  },
  "DELETE /parent/parents/:id": async ({ params }) => {
    const p = await requireParent();
    if (!p.isOwner) throw new HttpError(403, "Only the main parent can remove parents");
    tx((db) => {
      const i = db.parents.findIndex((x) => x.id === params.id && x.ownerId === p.id);
      if (i < 0) throw new HttpError(404, "Parent not found");
      db.parents.splice(i, 1);
    });
    return { ok: true };
  },
  "POST /parent/password": async ({ body }) => {
    const p = await requireParent({ allowMustChange: true });
    const next = String(body.newPassword || "");
    if (next.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
    if (body.confirm !== undefined && String(body.confirm) !== next) throw new HttpError(400, "The two passwords do not match");
    tx((db) => {
      const me = db.parents.find((x) => x.id === p.loginId)!;
      if (!verifySecret(String(body.currentPassword || ""), me.passwordHash)) throw new HttpError(400, "Current password is incorrect");
      if (verifySecret(next, me.passwordHash)) throw new HttpError(400, "Please choose a password different from the current one");
      me.passwordHash = hashSecret(next);
      me.mustChangePassword = false;
      me.passwordChangedAt = new Date().toISOString(); // ends logins on other devices
    });
    await setSession("parent", p.loginId!); // this device stays logged in
    return { ok: true };
  },
  "GET /parent/settings": async () => { const p = await requireParent(); return tx((db) => getSettings(db, p.id)); },
  "PATCH /parent/settings": async ({ body }) => { const p = await requireParent(); return tx((db) => P.updateSettings(db, p, body)); },
  "GET /parent/shop": async () => { const p = await requireParent(); return read((db) => P.shopForParent(db, p)); },
  "PATCH /parent/shop/:id": async ({ params, body }) => { const p = await requireParent(); return tx((db) => P.updateShopItem(db, p, params.id, body)); },
  "GET /parent/reports": async ({ url }) => {
    const p = await requireParent();
    return read((db) => P.report(db, p, url.searchParams.get("type") || "weekly", url.searchParams.get("student") || undefined));
  },
};

/** Pictures named in a question's extra must exist in the library. */
async function checkImages(extra: any) {
  if (!extra || typeof extra !== "object") return;
  const ids = [extra.image, ...(Array.isArray(extra.optImg) ? extra.optImg : [])].filter((x) => typeof x === "string" && x);
  for (const id of ids) if (!(await IMG.imageExists(id))) throw new HttpError(400, `Picture ${id} is not in the picture library`);
}

function me(db: Parameters<Parameters<typeof tx>[0]>[0], id: string) {
  const s = db.students.find((x) => x.id === id);
  if (!s) throw new HttpError(401, "Student login required");
  return s;
}

async function signup({ body, ip }: Ctx) {
  // A registration link from the Super Admin is itself the invitation, so it replaces the sign-up code.
  // A request that names a link never falls back to ordinary sign-up when the link is full or unknown.
  const viaLink = body.registrationToken !== undefined;
  if (viaLink) read((db) => REG.requireOpenLink(db, body.registrationToken));
  else if (process.env.EDUQUEST_SETUP_CODE && body.setupCode !== process.env.EDUQUEST_SETUP_CODE) throw new HttpError(403, "Invalid sign-up code");
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (name.length < 2 || name.length > 60) throw new HttpError(400, "Name is required");
  if (findBadWord(name)) throw new HttpError(400, BAD_LANGUAGE_MESSAGE, "bad_language");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) throw new HttpError(400, "Valid email is required");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
  if (password.length > 200) throw new HttpError(400, "Password is too long");
  const ipHash = crypto.createHash("sha256").update(ip + read((db) => db.secret)).digest("base64url").slice(0, 16);
  const id = tx((db) => {
    const hourAgo = Date.now() - 3600_000;
    db.signupLog = (db.signupLog || []).filter((x) => new Date(x.at).getTime() > Date.now() - 86400_000);
    // Links have their own limit, and a school or mobile network can put many parents behind one address.
    if (!viaLink && db.signupLog.filter((x) => x.ip === ipHash && new Date(x.at).getTime() > hourAgo).length >= 5) throw new HttpError(429, "Too many sign-ups from this network. Try again in an hour.");
    if (db.parents.some((x) => x.email === email)) throw new HttpError(409, "An account with this email already exists. Please log in.", "email_taken");
    const p: Parent = { id: newId("p_"), name, email, passwordHash: hashSecret(password), createdAt: new Date().toISOString(), failedLogins: 0, lockedUntil: null };
    if (viaLink) REG.recordRegistration(db, body.registrationToken, p);
    db.parents.push(p);
    if (!viaLink) db.signupLog.push({ ip: ipHash, at: new Date().toISOString() });
    getSettings(db, p.id);
    return p.id;
  });
  await setSession("parent", id);
  await rememberFamily(id);
  return { ok: true };
}

async function deviceFamily(): Promise<string | null> {
  const raw = (await cookies()).get(FAMILY_COOKIE)?.value;
  if (!raw) return null;
  const [pid, sig] = raw.split(".");
  if (!pid || !sig) return null;
  const expected = familySig(pid);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return read((db) => db.parents.some((p) => p.id === pid && !p.ownerId)) ? pid : null;
}

async function rememberFamily(parentId: string) {
  (await cookies()).set(FAMILY_COOKIE, `${parentId}.${familySig(parentId)}`, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
    secure: process.env.VERCEL === "1" || process.env.EDUQUEST_SECURE_COOKIES === "1",
  });
}

/** Routes that manage the store lock themselves, so a slow AI call never holds it. */
const UNLOCKED = new Set(["POST /admin/drafts/generate", "POST /admin/drafts/:id/regenerate"]);

function match(method: string, path: string): { h: Handler; params: Record<string, string>; key: string } | null {
  const segs = path.split("/").filter(Boolean);
  for (const [key, h] of Object.entries(routes)) {
    const [m, pattern] = key.split(" ");
    if (m !== method) continue;
    const ps = pattern.split("/").filter(Boolean);
    if (ps.length !== segs.length) continue;
    const params: Record<string, string> = {};
    if (ps.every((p, i) => (p.startsWith(":") ? ((params[p.slice(1)] = decodeURIComponent(segs[i])), true) : p === segs[i]))) return { h, params, key };
  }
  return null;
}

/** GET /api/img/:id: a picture from the library, as bytes (public; children's questions show it). */
async function serveImage(id: string) {
  try {
    const img = await IMG.readImage(id);
    if (!img) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(new Uint8Array(img.bytes), {
      headers: {
        "Content-Type": img.mime, "Content-Length": String(img.bytes.length),
        "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
        "ETag": `"${id}-${img.version}"`, "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch (e) {
    console.error(e);
    return new NextResponse("Error", { status: 500 });
  }
}

async function handle(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, "");
  const img = req.method === "GET" && /^\/img\/([^/]+)$/.exec(path);
  if (img) return serveImage(decodeURIComponent(img[1]));
  const m = match(req.method, path);
  if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    // Basic CSRF protection for state-changing requests: same-origin only.
    if (req.method !== "GET") {
      const origin = req.headers.get("origin");
      if (origin && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Cross-origin request blocked");
    }
    let body: any = {};
    if (req.method !== "GET" && req.method !== "DELETE") {
      const text = await req.text();
      if (text.length > 2_000_000) throw new HttpError(413, "Request too large");
      body = text ? JSON.parse(text) : {};
    }
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
    const ua = req.headers.get("user-agent") || "";
    const run = () => Promise.resolve(m.h({ params: m.params, body, url, ip, ua }));
    const data = UNLOCKED.has(m.key) ? await run() : await withStore(run);
    return NextResponse.json(data ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    if (e instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    console.error(e);
    const msg = e instanceof Error ? e.message : String(e);
    const code = (e as any)?.code as string | undefined;
    if (msg.startsWith("No database configured")) return NextResponse.json({ error: msg, code: "no_database" }, { status: 503 });
    if (storageInfo.mode === "postgres" && (code && /^(ECONN|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|28|3D|08|CONNECT_TIMEOUT|57P)/.test(code) || /password authentication|getaddrinfo|connect|SSL|Tenant or user not found/i.test(msg)))
      return NextResponse.json({ error: `Cannot connect to the database. Check DATABASE_URL in Vercel. (${code || msg.slice(0, 120)})`, code: "db_unreachable" }, { status: 503 });
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
