import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { read, tx, newId, storageInfo, withStore } from "@/lib/server/db";
import { HttpError, clearSession, getAuth, hashSecret, requireParent, requireStudent, setSession, verifySecret } from "@/lib/server/auth";
import { answerQuestion, finishSession, getSessionForStudent, startSession } from "@/lib/server/sessions";
import { buyItem, claimQuest, coinHistory, examHistory, leaderboard, saveAvatar, shopView, studentHome, topicsFor } from "@/lib/server/student";
import * as P from "@/lib/server/parent";
import { getSettings } from "@/lib/server/economy";

export const dynamic = "force-dynamic";

type Ctx = { params: Record<string, string>; body: any; url: URL };
type Handler = (c: Ctx) => Promise<unknown> | unknown;

const FAMILY_COOKIE = "eq_family";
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
    return { needsSetup: read((db) => db.parents.length === 0), auth, storage: storageInfo.mode, setupCodeRequired: !!process.env.EDUQUEST_SETUP_CODE || !!process.env.VERCEL };
  },
  "POST /auth/setup": async ({ body }) => {
    // On a public URL anyone could claim the parent account first, so a setup code is mandatory there.
    if (process.env.VERCEL && !process.env.EDUQUEST_SETUP_CODE) throw new HttpError(403, "Set the EDUQUEST_SETUP_CODE environment variable in Vercel, redeploy, then enter that code here.");
    if (process.env.EDUQUEST_SETUP_CODE && body.setupCode !== process.env.EDUQUEST_SETUP_CODE) throw new HttpError(403, "Invalid setup code");
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2) throw new HttpError(400, "Name is required");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Valid email is required");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
    const id = tx((db) => {
      if (db.parents.length) throw new HttpError(403, "Setup already completed");
      const p = { id: newId("p_"), name, email, passwordHash: hashSecret(password), createdAt: new Date().toISOString(), failedLogins: 0, lockedUntil: null };
      db.parents.push(p);
      getSettings(db, p.id);
      return p.id;
    });
    await setSession("parent", id);
    await rememberFamily(id);
    return { ok: true };
  },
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
      return { ok: true as const, id: p.id, familyId: p.ownerId || p.id };
    });
    if (!res.ok) throw new HttpError(401, "Incorrect email or password");
    await setSession("parent", res.id);
    await rememberFamily(res.familyId);
    return { ok: true };
  },
  "GET /auth/family": async () => {
    // Children's first names/avatars are only shown on devices where a parent has logged in.
    const raw = (await cookies()).get(FAMILY_COOKIE)?.value;
    if (!raw) return { students: [] };
    const [pid, sig] = raw.split(".");
    if (!pid || sig !== familySig(pid)) return { students: [] };
    return { students: read((db) => db.students.filter((s) => s.parentId === pid && s.active).map((s) => ({ username: s.username, name: s.fullName.split(" ")[0], avatar: s.avatar, year: s.year }))) };
  },
  "POST /auth/student": async ({ body }) => {
    const username = String(body.username || "").trim().toLowerCase();
    const pin = String(body.pin || "");
    const res = tx((db) => {
      const s = db.students.find((x) => x.username === username && x.active);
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
    if (!res.ok) throw new HttpError(401, "Wrong username or PIN");
    await setSession("student", res.id);
    return { ok: true };
  },
  "POST /auth/logout": async () => {
    await clearSession();
    return { ok: true };
  },

  // ---------- student ----------
  "GET /student/home": async () => { const s = await requireStudent(); return read((db) => studentHome(db, s)); },
  "GET /student/topics": async ({ url }) => {
    const s = await requireStudent();
    return read((db) => topicsFor(db, s, Number(url.searchParams.get("year")) || s.year, url.searchParams.get("subject") || "mt"));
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
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2) throw new HttpError(400, "Name is required");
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
    const p = await requireParent();
    const next = String(body.newPassword || "");
    if (next.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
    tx((db) => {
      const me = db.parents.find((x) => x.id === p.loginId)!;
      if (!verifySecret(String(body.currentPassword || ""), me.passwordHash)) throw new HttpError(400, "Current password is incorrect");
      me.passwordHash = hashSecret(next);
    });
    return { ok: true };
  },
  "GET /parent/settings": async () => { const p = await requireParent(); return tx((db) => getSettings(db, p.id)); },
  "PATCH /parent/settings": async ({ body }) => { const p = await requireParent(); return tx((db) => P.updateSettings(db, p, body)); },
  "GET /parent/questions": async ({ url }) => {
    await requireParent();
    const year = Number(url.searchParams.get("year")) || undefined;
    return read((db) => P.listQuestions(db, { year, subject: url.searchParams.get("subject") || undefined, q: url.searchParams.get("q") || undefined }));
  },
  "POST /parent/questions": async ({ body }) => { await requireParent(); return tx((db) => P.createQuestion(db, body)); },
  "PATCH /parent/questions/:id": async ({ params, body }) => { await requireParent(); return tx((db) => P.updateQuestion(db, params.id, body)); },
  "DELETE /parent/questions/:id": async ({ params }) => { await requireParent(); tx((db) => P.deleteQuestion(db, params.id)); return { ok: true }; },
  "POST /parent/questions/import": async ({ body }) => { await requireParent(); return tx((db) => P.importCsv(db, String(body.csv || ""))); },
  "GET /parent/shop": async () => { await requireParent(); return read((db) => db.shopItems); },
  "PATCH /parent/shop/:id": async ({ params, body }) => { await requireParent(); return tx((db) => P.updateShopItem(db, params.id, body)); },
  "GET /parent/reports": async ({ url }) => {
    const p = await requireParent();
    return read((db) => P.report(db, p, url.searchParams.get("type") || "weekly", url.searchParams.get("student") || undefined));
  },
};

function me(db: Parameters<Parameters<typeof tx>[0]>[0], id: string) {
  const s = db.students.find((x) => x.id === id);
  if (!s) throw new HttpError(401, "Student login required");
  return s;
}

async function rememberFamily(parentId: string) {
  (await cookies()).set(FAMILY_COOKIE, `${parentId}.${familySig(parentId)}`, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365,
    secure: process.env.VERCEL === "1" || process.env.EDUQUEST_SECURE_COOKIES === "1",
  });
}

function match(method: string, path: string): { h: Handler; params: Record<string, string> } | null {
  const segs = path.split("/").filter(Boolean);
  for (const [key, h] of Object.entries(routes)) {
    const [m, pattern] = key.split(" ");
    if (m !== method) continue;
    const ps = pattern.split("/").filter(Boolean);
    if (ps.length !== segs.length) continue;
    const params: Record<string, string> = {};
    if (ps.every((p, i) => (p.startsWith(":") ? ((params[p.slice(1)] = decodeURIComponent(segs[i])), true) : p === segs[i]))) return { h, params };
  }
  return null;
}

async function handle(req: NextRequest) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, "");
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
    const data = await withStore(() => Promise.resolve(m.h({ params: m.params, body, url })));
    return NextResponse.json(data ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    if (e instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
