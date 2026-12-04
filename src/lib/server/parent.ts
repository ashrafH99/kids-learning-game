import "server-only";
import type { DB, Parent, Question, Session, Settings, Student, SubjectId } from "../types";
import { SUBJECT_IDS } from "../subjects";
import { CATEGORIES } from "../shopCatalog";
import { levelInfo, myDate } from "../game";
import { newId } from "./db";
import { HttpError, hashSecret } from "./auth";
import { getSettings, parentAdjust, studentStats } from "./economy";
import { defaultAvatar, publicStudent, ownedItemIds } from "./student";
import { sessionResult } from "./sessions";
import { buildQuestion } from "./content";

export function ownChild(db: DB, parent: Parent, studentId: string): Student {
  const s = db.students.find((x) => x.id === studentId);
  if (!s || s.parentId !== parent.id) throw new HttpError(404, "Child not found");
  return s;
}

const USERNAME = /^[a-zA-Z0-9_]{2,20}$/;
const PIN = /^\d{4}$/;

export function createStudent(db: DB, parent: Parent, b: { fullName?: string; username?: string; pin?: string; year?: number }) {
  const fullName = (b.fullName || "").trim();
  const username = (b.username || "").trim().toLowerCase();
  if (fullName.length < 2 || fullName.length > 60) throw new HttpError(400, "Full name is required (2–60 characters)");
  if (!USERNAME.test(username)) throw new HttpError(400, "Username: 2–20 letters/numbers, no spaces");
  if (db.students.some((s) => s.username === username)) throw new HttpError(409, "Username already used");
  if (!PIN.test(b.pin || "")) throw new HttpError(400, "PIN must be exactly 4 digits");
  const year = Number(b.year);
  if (!(year >= 1 && year <= 6)) throw new HttpError(400, "School year must be 1–6");
  const count = db.students.filter((s) => s.parentId === parent.id).length;
  const s: Student = {
    id: newId("st_"), parentId: parent.id, fullName, username, pinHash: hashSecret(b.pin!), year, avatar: defaultAvatar(count),
    xp: 0, coins: 0, streak: { current: 0, best: 0, lastDate: null }, active: true, createdAt: new Date().toISOString(), pinFails: 0, lockedUntil: null,
  };
  db.students.push(s);
  return publicStudent(s);
}

export function updateStudent(db: DB, parent: Parent, id: string, b: { fullName?: string; year?: number; pin?: string; active?: boolean }) {
  const s = ownChild(db, parent, id);
  if (b.fullName !== undefined) {
    if (b.fullName.trim().length < 2) throw new HttpError(400, "Invalid name");
    s.fullName = b.fullName.trim();
  }
  if (b.year !== undefined) {
    if (!(b.year >= 1 && b.year <= 6)) throw new HttpError(400, "Invalid year");
    s.year = b.year;
  }
  if (b.pin !== undefined && b.pin !== "") {
    if (!PIN.test(b.pin)) throw new HttpError(400, "PIN must be exactly 4 digits");
    s.pinHash = hashSecret(b.pin);
    s.pinFails = 0;
    s.lockedUntil = null;
  }
  if (b.active !== undefined) s.active = !!b.active;
  return publicStudent(s);
}

function durationSec(s: Session) {
  const end = new Date(s.finishedAt || s.lastActivityAt).getTime();
  return Math.max(0, Math.min(Math.round((end - new Date(s.startedAt).getTime()) / 1000), 3 * 3600));
}

function childSummary(db: DB, s: Student) {
  const st = studentStats(db, s.id);
  const sessions = db.sessions.filter((x) => x.studentId === s.id && (x.status === "finished" || Object.keys(x.answers).length));
  const examScores = st.exams.map((e) => e.score || 0);
  return {
    ...publicStudent(s), active: s.active, level: levelInfo(s.xp).level,
    answered: st.answered, correct: st.correct, incorrect: st.answered - st.correct,
    accuracy: st.answered ? Math.round((st.correct / st.answered) * 100) : null,
    avgExam: examScores.length ? Math.round(examScores.reduce((a, b) => a + b, 0) / examScores.length) : null,
    examsTaken: examScores.length, sessions: sessions.length,
    learningSec: sessions.reduce((a, x) => a + durationSec(x), 0),
  };
}

export function overview(db: DB, parent: Parent) {
  const kids = db.students.filter((s) => s.parentId === parent.id).map((s) => childSummary(db, s));
  const all = kids.reduce((a, k) => ({
    answered: a.answered + k.answered, sessions: a.sessions + k.sessions, learningSec: a.learningSec + k.learningSec,
    correct: a.correct + k.correct, examSum: a.examSum + (k.avgExam ?? 0) * k.examsTaken, exams: a.exams + k.examsTaken,
  }), { answered: 0, sessions: 0, learningSec: 0, correct: 0, examSum: 0, exams: 0 });
  // Overall progress = distinct own-year questions mastered / own-year questions available.
  let mastered = 0, total = 0;
  for (const k of db.students.filter((s) => s.parentId === parent.id)) {
    const bank = db.questions.filter((q) => q.enabled && q.year === k.year).length;
    total += bank;
    mastered += new Set(db.attempts.filter((a) => a.studentId === k.id && a.correct && a.year === k.year && a.qid).map((a) => a.qid)).size;
  }
  return {
    parent: { name: parent.name, email: parent.email },
    totals: {
      children: kids.length, answered: all.answered, sessions: all.sessions, learningSec: all.learningSec,
      avgExam: all.exams ? Math.round(all.examSum / all.exams) : null, accuracy: all.answered ? Math.round((all.correct / all.answered) * 100) : null,
      overallProgress: total ? Math.round((mastered / total) * 100) : 0,
    },
    children: kids,
  };
}

export function childAnalytics(db: DB, parent: Parent, id: string) {
  const s = ownChild(db, parent, id);
  const attempts = db.attempts.filter((a) => a.studentId === s.id);
  const subjects = SUBJECT_IDS.map((sub) => {
    const a = attempts.filter((x) => x.subject === sub);
    return { subject: sub, attempted: a.length, correct: a.filter((x) => x.correct).length, pct: a.length ? Math.round((a.filter((x) => x.correct).length / a.length) * 100) : null };
  });
  const topicMap = new Map<string, { subject: SubjectId; topic: string; attempted: number; correct: number }>();
  for (const a of attempts) {
    const k = a.subject + "|" + a.topic;
    const t = topicMap.get(k) || { subject: a.subject, topic: a.topic, attempted: 0, correct: 0 };
    t.attempted++;
    if (a.correct) t.correct++;
    topicMap.set(k, t);
  }
  const topics = [...topicMap.values()].map((t) => ({ ...t, pct: Math.round((t.correct / t.attempted) * 100) })).sort((a, b) => a.pct - b.pct);
  const weak = topics.filter((t) => t.attempted >= 3 && t.pct < 60);
  // Daily trend (last 14 days)
  const days: { date: string; answered: number; correct: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = myDate(new Date(Date.now() - i * 86400000));
    const a = attempts.filter((x) => myDate(new Date(x.at)) === d);
    days.push({ date: d.slice(5), answered: a.length, correct: a.filter((x) => x.correct).length });
  }
  const coinTx = db.coinTx.filter((t) => t.studentId === s.id);
  const owned = ownedItemIds(db, s);
  const inv = db.inventory.filter((i) => i.studentId === s.id).map((i) => ({ ...i, item: db.shopItems.find((x) => x.id === i.itemId) }));
  return {
    child: childSummary(db, s),
    subjects, topics, weak, days,
    exams: examList(db, [s]),
    activity: activityList(db, parent, { studentId: s.id }).slice(0, 100),
    coins: {
      balance: s.coins,
      earned: coinTx.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0),
      spent: -coinTx.filter((t) => t.kind === "spend").reduce((a, t) => a + t.amount, 0),
      transactions: [...coinTx].reverse().slice(0, 300),
    },
    purchases: inv.filter((i) => i.source === "purchase"),
    inventory: inv,
    equipped: Object.values(s.avatar).filter((v) => typeof v === "string" && owned.has(v as string)),
    achievements: db.achievements.filter((a) => a.studentId === s.id),
  };
}

function examList(db: DB, kids: Student[]) {
  const ids = new Set(kids.map((k) => k.id));
  return db.sessions
    .filter((x) => ids.has(x.studentId) && x.mode === "exam" && x.status === "finished")
    .map((x) => {
      const correct = Object.values(x.answers).filter((a) => a.correct).length;
      return { id: x.id, studentId: x.studentId, student: kids.find((k) => k.id === x.studentId)!.fullName, subject: x.subject, year: x.year, score: x.score, total: x.items.length, correct, incorrect: x.items.length - correct, finishedAt: x.finishedAt, durationSec: durationSec(x), timed: !!x.timeLimitSec };
    })
    .reverse();
}

export function allExams(db: DB, parent: Parent) {
  return examList(db, db.students.filter((s) => s.parentId === parent.id));
}

export function examReview(db: DB, parent: Parent, sessionId: string) {
  const s = db.sessions.find((x) => x.id === sessionId);
  if (!s) throw new HttpError(404, "Not found");
  const child = ownChild(db, parent, s.studentId);
  return { ...sessionResult(db, s, child, [], false), studentName: child.fullName };
}

export function activityList(db: DB, parent: Parent, f: { studentId?: string; subject?: string; mode?: string; from?: string; to?: string }) {
  const kids = db.students.filter((s) => s.parentId === parent.id);
  const ids = new Set(kids.map((k) => k.id));
  return db.sessions
    .filter((x) => ids.has(x.studentId) && (x.status === "finished" || Object.keys(x.answers).length > 0))
    .filter((x) => !f.studentId || x.studentId === f.studentId)
    .filter((x) => !f.subject || x.subject === f.subject)
    .filter((x) => !f.mode || x.mode === f.mode)
    .filter((x) => !f.from || myDate(new Date(x.startedAt)) >= f.from)
    .filter((x) => !f.to || myDate(new Date(x.startedAt)) <= f.to)
    .map((x) => ({
      id: x.id, studentId: x.studentId, student: kids.find((k) => k.id === x.studentId)!.fullName, at: x.startedAt, subject: x.subject, mode: x.mode, kind: x.kind, year: x.year,
      attempted: x.mode === "exam" && x.status === "finished" ? x.items.length : Object.keys(x.answers).length,
      correct: Object.values(x.answers).filter((a) => a.correct).length, durationSec: durationSec(x), coins: x.coinsEarned, status: x.status, score: x.score,
    }))
    .reverse();
}

export function allCoinTx(db: DB, parent: Parent) {
  const kids = db.students.filter((s) => s.parentId === parent.id);
  const ids = new Set(kids.map((k) => k.id));
  return db.coinTx.filter((t) => ids.has(t.studentId)).map((t) => ({ ...t, student: kids.find((k) => k.id === t.studentId)!.fullName })).reverse();
}

export function adjustCoins(db: DB, parent: Parent, id: string, b: { amount?: number; reason?: string; bonus?: boolean }) {
  const s = ownChild(db, parent, id);
  parentAdjust(db, s, Number(b.amount), String(b.reason || "").slice(0, 100), !!b.bonus);
  return { coins: s.coins };
}

export function updateSettings(db: DB, parent: Parent, b: Partial<Settings>) {
  const s = getSettings(db, parent.id);
  if (b.enabledSubjects) {
    const subs = b.enabledSubjects.filter((x) => SUBJECT_IDS.includes(x));
    if (!subs.length) throw new HttpError(400, "Enable at least one subject");
    s.enabledSubjects = subs;
  }
  if (b.leaderboardEnabled !== undefined) s.leaderboardEnabled = !!b.leaderboardEnabled;
  if (b.allowLowerYearPractice !== undefined) s.allowLowerYearPractice = !!b.allowLowerYearPractice;
  if (b.dailyCoinLimit !== undefined) {
    const n = Number(b.dailyCoinLimit);
    if (!Number.isInteger(n) || n < 0 || n > 100000) throw new HttpError(400, "Invalid daily limit");
    s.dailyCoinLimit = n;
  }
  if (b.rewards) {
    for (const k of Object.keys(s.rewards) as (keyof Settings["rewards"])[]) {
      if (b.rewards[k] === undefined) continue;
      const n = Number(b.rewards[k]);
      if (!Number.isInteger(n) || n < 0 || n > 10000) throw new HttpError(400, `Invalid reward value: ${k}`);
      s.rewards[k] = n;
    }
  }
  if (b.disabledShopCategories) s.disabledShopCategories = b.disabledShopCategories.filter((c) => CATEGORIES.some((x) => x.id === c));
  return s;
}

// ---------- Question bank ----------
export function listQuestions(db: DB, f: { year?: number; subject?: string; q?: string }) {
  return db.questions.filter((x) => (!f.year || x.year === f.year) && (!f.subject || x.subject === f.subject) && (!f.q || (x.question + " " + x.topic).toLowerCase().includes(f.q.toLowerCase())));
}

type QIn = Partial<Omit<Question, "options">> & { options?: string[] | string };
function fieldsFrom(b: QIn): string[] {
  const opts = Array.isArray(b.options) ? b.options.join(";") : b.options || "";
  return [String(b.year ?? ""), b.topic || "", b.subtopic || "", String(b.difficulty ?? 1), b.type || "mcq", b.question || "", opts, b.answer || "", b.explanation || ""];
}

export function createQuestion(db: DB, b: QIn) {
  const q = buildQuestion(b.subject as SubjectId, fieldsFrom(b), "custom");
  if (typeof q === "string") throw new HttpError(400, q);
  if (b.lang === "en" || b.lang === "ms") q.lang = b.lang;
  if (b.reference) { q.reference = b.reference; q.verified = !!b.verified; }
  if (db.questions.some((x) => x.id === q.id)) throw new HttpError(409, "Duplicate question");
  db.questions.push(q);
  return q;
}

export function updateQuestion(db: DB, id: string, b: QIn) {
  const old = db.questions.find((x) => x.id === id);
  if (!old) throw new HttpError(404, "Not found");
  if (Object.keys(b).length === 1 && b.enabled !== undefined) { old.enabled = !!b.enabled; return old; }
  const merged = { ...old, ...b } as QIn;
  const q = buildQuestion(merged.subject as SubjectId, fieldsFrom(merged), old.source);
  if (typeof q === "string") throw new HttpError(400, q);
  Object.assign(old, { ...q, id: old.id, enabled: b.enabled ?? old.enabled, lang: merged.lang || q.lang, reference: merged.reference || q.reference, verified: merged.verified ?? old.verified, updatedAt: new Date().toISOString() });
  return old;
}

export function deleteQuestion(db: DB, id: string) {
  const i = db.questions.findIndex((x) => x.id === id);
  if (i < 0) throw new HttpError(404, "Not found");
  if (db.questions[i].source === "seed") db.deletedSeedIds.push(id);
  db.questions.splice(i, 1);
}

/** Minimal RFC-4180 CSV parser (quotes, escaped quotes, newlines in quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); rows.push(row); row = []; cur = "";
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export const CSV_HEADER = ["year", "subject", "topic", "subtopic", "difficulty", "type", "question", "options", "answer", "explanation"];

export function importCsv(db: DB, text: string) {
  const rows = parseCsv(text);
  if (!rows.length) throw new HttpError(400, "Empty CSV");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = CSV_HEADER.filter((h) => !header.includes(h));
  if (missing.length) throw new HttpError(400, "Missing columns: " + missing.join(", "));
  const col = (r: string[], name: string) => r[header.indexOf(name)] ?? "";
  let added = 0, skipped = 0;
  const errors: string[] = [];
  rows.slice(1).forEach((r, i) => {
    const subject = col(r, "subject").trim().toLowerCase() as SubjectId;
    const q = buildQuestion(subject, [col(r, "year"), col(r, "topic"), col(r, "subtopic"), col(r, "difficulty"), col(r, "type"), col(r, "question"), col(r, "options"), col(r, "answer"), col(r, "explanation")], "import");
    if (typeof q === "string") { errors.push(`Row ${i + 2}: ${q}`); return; }
    if (db.questions.some((x) => x.id === q.id)) { skipped++; return; }
    db.questions.push(q);
    added++;
  });
  return { added, skipped, errors: errors.slice(0, 50), errorCount: errors.length };
}

export function updateShopItem(db: DB, id: string, b: { price?: number; available?: boolean }) {
  const it = db.shopItems.find((x) => x.id === id);
  if (!it) throw new HttpError(404, "Not found");
  if (b.price !== undefined) {
    const n = Number(b.price);
    if (!Number.isInteger(n) || n < 0 || n > 100000) throw new HttpError(400, "Invalid price");
    if (it.starter || it.unlockAchievement) throw new HttpError(400, "Price of starter/achievement items is fixed");
    it.price = n;
  }
  if (b.available !== undefined) it.available = !!b.available;
  return it;
}

export function report(db: DB, parent: Parent, type: string, studentId?: string) {
  const kids = db.students.filter((s) => s.parentId === parent.id && (!studentId || s.id === studentId));
  const days = type === "monthly" ? 30 : 7;
  const since = Date.now() - days * 86400000;
  if (type === "exams") return { title: "Examination Report", rows: examList(db, kids).map((e) => ({ Date: e.finishedAt?.slice(0, 16).replace("T", " "), Child: e.student, Year: e.year, Subject: e.subject, Marks: `${e.correct}/${e.total}`, Percentage: `${e.score}%`, Correct: e.correct, Incorrect: e.incorrect, "Time (min)": Math.round(e.durationSec / 60) })) };
  if (type === "subjects") {
    const rows: Record<string, string | number>[] = [];
    for (const k of kids) for (const sub of SUBJECT_IDS) {
      const a = db.attempts.filter((x) => x.studentId === k.id && x.subject === sub);
      if (!a.length) continue;
      const c = a.filter((x) => x.correct).length;
      rows.push({ Child: k.fullName, Year: k.year, Subject: sub, Attempted: a.length, Correct: c, Accuracy: `${Math.round((c / a.length) * 100)}%` });
    }
    return { title: "Subject Performance Report", rows };
  }
  // weekly / monthly progress
  const rows = kids.map((k) => {
    const a = db.attempts.filter((x) => x.studentId === k.id && new Date(x.at).getTime() >= since);
    const c = a.filter((x) => x.correct).length;
    const ex = db.sessions.filter((x) => x.studentId === k.id && x.mode === "exam" && x.status === "finished" && new Date(x.finishedAt!).getTime() >= since);
    const ses = db.sessions.filter((x) => x.studentId === k.id && new Date(x.startedAt).getTime() >= since && (x.status === "finished" || Object.keys(x.answers).length));
    const coins = db.coinTx.filter((t) => t.studentId === k.id && new Date(t.at).getTime() >= since);
    return {
      Child: k.fullName, Year: k.year, Level: levelInfo(k.xp).level, "Questions answered": a.length, Correct: c, Incorrect: a.length - c,
      Accuracy: a.length ? `${Math.round((c / a.length) * 100)}%` : "-", "Exams taken": ex.length,
      "Avg exam": ex.length ? `${Math.round(ex.reduce((s, x) => s + (x.score || 0), 0) / ex.length)}%` : "-",
      "Learning time (min)": Math.round(ses.reduce((s, x) => s + durationSec(x), 0) / 60),
      "Coins earned": coins.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0),
      "Coins spent": -coins.filter((t) => t.kind === "spend").reduce((s, t) => s + t.amount, 0),
      "Current streak": k.streak.current,
    };
  });
  return { title: type === "monthly" ? "Monthly Progress Report (30 days)" : "Weekly Progress Report (7 days)", rows };
}
