import "server-only";
import type { DB, Question, Session, SessionItem, Student, SubjectId, PublicQuestion, Mode } from "../types";
import { SUBJECT_IDS } from "../subjects";
import { XP, myDate, levelInfo } from "../game";
import { newId } from "./db";
import { HttpError } from "./auth";
import { awardCoins, awardXp, checkAchievements, getSettings, touchStreak } from "./economy";
import { childAccess, childQuestions } from "./family";
import { challengeSubject } from "./student";

// ---------- helpers ----------
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function norm(s: string) {
  return s.toLowerCase().normalize("NFKC").replace(/\s+/g, " ").replace(/[.!?]+$/, "").replace(/^rm\s*/, "rm").trim();
}
function normNum(s: string) {
  return norm(s).replace(/(\d),(\d{3})/g, "$1$2").replace(/\s/g, "");
}

export function grade(q: Question, answer: string): boolean {
  if (typeof answer !== "string") return false;
  switch (q.type) {
    case "mcq":
      return norm(answer) === norm(q.answer);
    case "tf":
      return norm(answer) === q.answer;
    case "fill":
      return q.answer.split("~").some((alt) => norm(alt) === norm(answer) || normNum(alt) === normNum(answer));
    case "match": {
      try {
        const given = JSON.parse(answer) as Record<string, string>;
        const pairs = q.options.map((o) => o.split("="));
        return pairs.every(([l, r]) => given[l.trim()] === r.trim());
      } catch {
        return false;
      }
    }
    case "order": {
      // The child sends the items in the order they placed them (a JSON array).
      try {
        const given = JSON.parse(answer);
        if (!Array.isArray(given) || given.length !== q.options.length) return false;
        const seq = given.map((x) => norm(String(x))).join(";");
        const alts = (q.answer || q.options.join(";")).split("~");
        return alts.some((alt) => alt.split(";").map(norm).join(";") === seq);
      } catch {
        return false;
      }
    }
    case "spot":
      return answer.trim() === q.answer;
    case "numberline": {
      const a = Number(answer), b = Number(q.answer);
      return answer.trim() !== "" && Number.isFinite(a) && Math.abs(a - b) < 1e-9;
    }
    default:
      return false;
  }
}

/** Human-friendly correct answer (only revealed after answering / after exam submission). */
export function displayAnswer(q: Question): string {
  if (q.type === "fill") return q.answer.split("~")[0];
  if (q.type === "match") return q.options.map((o) => o.replace("=", " → ")).join(" · ");
  if (q.type === "order") return q.options.join(q.extra?.join ?? ", ");
  if (q.type === "spot") return q.options[Number(q.answer)] ?? q.answer;
  return q.answer;
}

export function questionFor(db: DB, item: SessionItem): Question {
  if (item.gen) return item.gen;
  const q = db.questions.find((x) => x.id === item.qid);
  if (!q) throw new HttpError(410, "Question no longer exists");
  return q;
}

/** Address the quiz screen loads an uploaded picture from. */
export const imageUrl = (id: string) => `/api/img/${encodeURIComponent(id)}`;

export function toPublic(db: DB, s: Session, idx: number): PublicQuestion {
  const item = s.items[idx];
  const q = questionFor(db, item);
  const pub: PublicQuestion = { idx, id: q.id, subject: q.subject, topic: q.topic, type: q.type, lang: q.lang, question: q.question, options: [] };
  const x = q.extra;
  if (q.type === "mcq") {
    pub.options = item.order || q.options;
    // Pictures follow their option through the shuffle.
    if (x?.opt) pub.opt = pub.options.map((o) => x.opt![q.options.indexOf(o)] ?? null);
    if (x?.optImg) pub.optImg = pub.options.map((o) => { const id = x.optImg![q.options.indexOf(o)]; return id ? imageUrl(id) : null; });
  }
  if (q.type === "match") {
    pub.options = q.options.map((o) => o.split("=")[0].trim());
    pub.right = item.order || q.options.map((o) => o.split("=")[1].trim());
    if (x?.matchVis) pub.matchVis = x.matchVis;
  }
  // order: the items, shuffled (never in the answer order); spot: the parts in reading order.
  if (q.type === "order") pub.options = item.order || q.options;
  if (q.type === "spot") pub.options = q.options;
  if (q.type === "numberline" && x?.line) pub.line = x.line;
  if (x?.visual) pub.visual = x.visual;
  if (x?.passage) pub.passage = x.passage;
  if (x?.en) pub.en = x.en;
  if (x?.image) { pub.image = imageUrl(x.image); pub.imageAlt = x.imageAlt; }
  if (x?.kbat) pub.kbat = true;
  if (q.type === "fill" && q.subtopic.startsWith("emoji:")) pub.media = q.subtopic.slice(6);
  if (q.type === "fill" && s.kind === "game:spelling") pub.hint = shuffle(q.answer.split("~")[0].toUpperCase().split("")).join(" ");
  return pub;
}

export function makeItem(q: Question, gen = false): SessionItem {
  const item: SessionItem = { qid: gen ? null : q.id };
  if (gen) item.gen = q;
  if (q.type === "mcq") item.order = shuffle(q.options);
  if (q.type === "match") item.order = shuffle(q.options.map((o) => o.split("=")[1].trim()));
  if (q.type === "order") {
    // Never start in a correct order (that would give the answer away).
    const correct = new Set((q.answer || q.options.join(";")).split("~").map((a) => a.toLowerCase()));
    let o = shuffle(q.options);
    for (let i = 0; i < 20 && correct.has(o.join(";").toLowerCase()); i++) o = shuffle(q.options);
    item.order = o;
  }
  return item;
}

// ---------- generated mini-game content ----------
function rnd(a: number, b: number) {
  return a + Math.floor(Math.random() * (b - a + 1));
}
function genQ(year: number, question: string, answer: string, explanation: string, subtopic = "Permainan"): Question {
  return {
    id: newId("g_"), year, subject: "mt", topic: "Cabaran Nombor", subtopic, difficulty: 1, type: "fill", lang: "ms",
    question, options: [], answer, explanation, reference: "Dijana automatik", verified: false, enabled: true, source: "custom",
    updatedAt: new Date().toISOString(),
  };
}

/** Year-appropriate mental arithmetic (KSSR number ranges grow by year). */
export function genMath(year: number): Question {
  const t = rnd(0, 3);
  if (year <= 1) {
    const a = rnd(1, 50), b = rnd(1, 40);
    if (t % 2 === 0 || a + b > 100) { const x = Math.max(a, b), y = Math.min(a, b); return genQ(year, `${x} − ${y} = ?`, String(x - y), `${x} tolak ${y} ialah ${x - y}.`); }
    return genQ(year, `${a} + ${b} = ?`, String(a + b), `${a} tambah ${b} ialah ${a + b}.`);
  }
  if (year === 2) {
    if (t === 0) { const a = rnd(2, 5), b = rnd(1, 10); return genQ(year, `${a} × ${b} = ?`, String(a * b), `${a} darab ${b} ialah ${a * b}.`); }
    if (t === 1) { const a = rnd(100, 600), b = rnd(10, 300); return genQ(year, `${a} + ${b} = ?`, String(a + b), `Tambah mengikut nilai tempat: ${a + b}.`); }
    const a = rnd(200, 999), b = rnd(10, 199); return genQ(year, `${a} − ${b} = ?`, String(a - b), `Tolak mengikut nilai tempat: ${a - b}.`);
  }
  if (year === 3) {
    if (t === 0) { const a = rnd(6, 9), b = rnd(2, 10); return genQ(year, `${a} × ${b} = ?`, String(a * b), `Sifir ${a}: ${a} × ${b} = ${a * b}.`); }
    if (t === 1) { const b = rnd(2, 9), q = rnd(2, 10); return genQ(year, `${b * q} ÷ ${b} = ?`, String(q), `${b} × ${q} = ${b * q}, jadi ${b * q} ÷ ${b} = ${q}.`); }
    const a = rnd(1000, 6000), b = rnd(100, 3000); return genQ(year, `${a} + ${b} = ?`, String(a + b), `Jumlahnya ${a + b}.`);
  }
  if (year === 4) {
    if (t === 0) { const a = rnd(12, 99), b = rnd(3, 9); return genQ(year, `${a} × ${b} = ?`, String(a * b), `${a} × ${b} = ${a * b}.`); }
    if (t === 1) { const b = rnd(3, 9), q = rnd(11, 60); return genQ(year, `${b * q} ÷ ${b} = ?`, String(q), `${b} × ${q} = ${b * q}.`); }
    const a = rnd(10, 90), b = rnd(10, 90); return genQ(year, `RM${a}.50 + RM${b}.20 = RM?`, `${(a + b + 0.7).toFixed(2)}~RM${(a + b + 0.7).toFixed(2)}`, `Tambah ringgit dan sen: RM${(a + b + 0.7).toFixed(2)}.`, "Wang");
  }
  if (year === 5) {
    if (t === 0) { const a = rnd(100, 999), b = rnd(11, 30); return genQ(year, `${a} × ${b} = ?`, String(a * b), `${a} × ${b} = ${a * b}.`); }
    if (t === 1) { const d = [0.1, 0.25, 0.5][rnd(0, 2)], n = rnd(2, 9) * 4; const ans = +(n * d).toFixed(2); return genQ(year, `${d} × ${n} = ?`, String(ans), `${d} × ${n} = ${ans}.`, "Perpuluhan"); }
    const p = [10, 20, 25, 50][rnd(0, 3)], n = rnd(1, 9) * 20; return genQ(year, `${p}% daripada ${n} = ?`, String((p * n) / 100), `${p}/100 × ${n} = ${(p * n) / 100}.`, "Peratus");
  }
  if (t === 0) { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 20); return genQ(year, `${a} × ${b} + ${c} = ?`, String(a * b + c), `Darab dahulu: ${a * b}, kemudian tambah ${c} = ${a * b + c}.`, "Operasi bergabung"); }
  if (t === 1) { const p = [5, 15, 30, 40][rnd(0, 3)], n = rnd(2, 9) * 20; return genQ(year, `${p}% daripada RM${n} = RM?`, `${(p * n) / 100}~RM${(p * n) / 100}`, `${p}/100 × ${n} = ${(p * n) / 100}.`, "Peratus"); }
  const r = rnd(2, 6), k = rnd(2, 9); return genQ(year, `Nisbah 1 : ${r}. Jika bahagian pertama ialah ${k}, bahagian kedua ialah?`, String(k * r), `${k} × ${r} = ${k * r}.`, "Nisbah");
}

function vocabFor(db: DB, year: number) {
  const exact = db.vocab.filter((v) => v.year === year);
  return exact.length >= 8 ? exact : db.vocab.filter((v) => v.year <= year);
}

// ---------- start ----------
export interface StartParams {
  mode: Mode;
  kind?: string;
  year?: number;
  subject?: SubjectId | "all";
  topic?: string | null;
  difficulty?: number | null;
  count?: number;
  timer?: boolean;
}

const CHALLENGES: Record<string, { count: number; time: number | null; types?: Question["type"][] }> = {
  beat_clock: { count: 20, time: 90, types: ["mcq", "tf"] },
  perfect: { count: 10, time: null },
  ten: { count: 10, time: null },
  mixed: { count: 10, time: null },
  streak: { count: 5, time: null },
};
const GAMES = ["math", "spelling", "vocab_match", "science", "memory", "tf_speed"];

export function startSession(db: DB, student: Student, p: StartParams) {
  const settings = getSettings(db, student.parentId);
  const enabled = settings.enabledSubjects;
  const mode = p.mode;
  if (!["practice", "exam", "challenge", "game"].includes(mode)) throw new HttpError(400, "Invalid mode");

  // Year rules (Question Bank access from the Super Admin): exams/challenges/games use the
  // child's main year; practice may pick any year the child is allowed.
  const access = childAccess(db, student);
  let year = access.mainYear;
  if (mode === "practice" && p.year && p.year !== year) {
    if (!access.years.includes(Number(p.year))) throw new HttpError(403, "Year not allowed", "year_not_allowed");
    year = Number(p.year);
  }
  const subject = p.subject || "all";
  if (subject !== "all" && (!SUBJECT_IDS.includes(subject) || !enabled.includes(subject))) throw new HttpError(403, "Subject is disabled");

  // Only questions from ONE school year, enabled subjects, enabled questions.
  const familyPool = childQuestions(db, student, { year });
  let pool = familyPool.filter((q) => q.year === year && enabled.includes(q.subject) && (subject === "all" || q.subject === subject));
  // Challenges (and the mixed-subject True/False game on the Challenges page) include Islamic
  // Studies OR Moral Education, never both: always the one the parent set on the child's
  // profile. Nothing in the request can change it. Not set yet → both are left out.
  let mixEnabled = enabled;
  if (mode === "challenge" || (mode === "game" && p.kind === "tf_speed")) {
    const keep = challengeSubject(student);
    const drop = (x: string) => (x === "pi" || x === "pm") && x !== keep;
    pool = pool.filter((q) => !drop(q.subject));
    mixEnabled = enabled.filter((x) => !drop(x));
  }
  let kind = mode as string;
  let count = 10;
  let time: number | null = null;
  let items: SessionItem[] = [];

  if (mode === "practice") {
    if (p.topic) pool = pool.filter((q) => q.topic === p.topic);
    count = Math.min(Math.max(5, p.count || 10), 20);
  } else if (mode === "exam") {
    count = [10, 20, 30, 50].includes(p.count || 0) ? p.count! : 10;
    if (pool.length < count) throw new HttpError(400, `Only ${pool.length} questions available`, "not_enough");
    time = p.timer ? count * 60 : null;
    // Starting a new exam abandons any older unfinished exam.
    for (const s of db.sessions) if (s.studentId === student.id && s.mode === "exam" && s.status === "active") s.status = "abandoned";
  } else if (mode === "challenge") {
    kind = p.kind || "ten";
    const c = CHALLENGES[kind];
    if (!c) throw new HttpError(400, "Unknown challenge");
    count = c.count;
    time = c.time;
    if (c.types) pool = pool.filter((q) => c.types!.includes(q.type));
    // Timed rounds skip long reading passages (there is no time to read them).
    if (c.time) pool = pool.filter((q) => !q.extra?.passage);
    if (kind === "mixed") {
      // round-robin across subjects for a true mix
      const bySub = mixEnabled.map((s) => shuffle(pool.filter((q) => q.subject === s))).filter((a) => a.length);
      const mixed: Question[] = [];
      for (let i = 0; mixed.length < count && i < 50; i++) for (const arr of bySub) if (arr[i] && mixed.length < count) mixed.push(arr[i]);
      pool = mixed;
    }
  } else {
    const game = p.kind || "";
    if (!GAMES.includes(game)) throw new HttpError(400, "Unknown game");
    kind = "game:" + game;
    if (game === "math") {
      items = Array.from({ length: 10 }, () => makeItem(genMath(year), true));
      time = 120;
    } else if (game === "spelling") {
      items = shuffle(vocabFor(db, year)).slice(0, 8).map((v) =>
        makeItem({ ...genQ(year, `Eja perkataan Inggeris untuk: “${v.ms}”`, v.en, `${v.ms} = ${v.en}`, "emoji:" + v.emoji), subject: "en", topic: "Ejaan", lang: "en" }, true));
    } else if (game === "vocab_match") {
      items = [0, 1, 2].map(() => {
        const words = shuffle(vocabFor(db, year)).slice(0, 5);
        return makeItem({ ...genQ(year, "Padankan perkataan Bahasa Inggeris dengan maksudnya.", "", "", "Padanan"), subject: "en", topic: "Kosa Kata", type: "match",
          options: words.map((w) => `${w.emoji} ${w.en}=${w.ms}`), answer: words.map((w) => `${w.emoji} ${w.en}=${w.ms}`).join(";"), explanation: words.map((w) => `${w.en} = ${w.ms}`).join(", ") }, true);
      });
    } else if (game === "science") {
      if (!enabled.includes("sn")) throw new HttpError(403, "Subject is disabled");
      pool = familyPool.filter((q) => q.year === year && q.subject === "sn");
      count = 10; time = 150;
    } else if (game === "tf_speed") {
      pool = pool.filter((q) => q.type === "tf" && !q.extra?.passage);
      count = 15; time = 60;
    } else if (game === "memory") {
      items = []; // card layout is visual; reward is validated on finish
    }
  }

  if (!items.length && kind !== "game:memory") {
    if (!pool.length) throw new HttpError(400, "No questions available for this selection", "empty");
    items = shuffle(pool).slice(0, count).map((q) => makeItem(q));
  }

  const now = new Date().toISOString();
  const session: Session = {
    id: newId("s_"), studentId: student.id, mode, kind, year, subject, topic: p.topic || null, difficulty: null,
    items, answers: {}, startedAt: now, lastActivityAt: now, finishedAt: null, timeLimitSec: time, status: "active",
    run: 0, bestRun: 0, coinsEarned: 0, xpEarned: 0, score: null,
  };
  db.sessions.push(session);
  return publicSession(db, session);
}

export function publicSession(db: DB, s: Session) {
  const vocab = s.kind === "game:memory" ? shuffle(vocabFor(db, s.year)).slice(0, 6).map((v) => ({ en: v.en, ms: v.ms, emoji: v.emoji })) : undefined;
  return {
    id: s.id, mode: s.mode, kind: s.kind, year: s.year, subject: s.subject, topic: s.topic, status: s.status,
    startedAt: s.startedAt, timeLimitSec: s.timeLimitSec,
    questions: s.items.map((_, i) => toPublic(db, s, i)),
    // Exams only reveal the student's saved answers (never correctness) so progress can be resumed.
    saved: Object.fromEntries(Object.entries(s.answers).map(([k, v]) => [k, s.mode === "exam" ? { answer: v.answer } : v])),
    vocab,
  };
}

function ownSession(db: DB, student: Student, id: string) {
  const s = db.sessions.find((x) => x.id === id);
  if (!s || s.studentId !== student.id) throw new HttpError(404, "Session not found");
  return s;
}

function timeUp(s: Session) {
  return s.timeLimitSec !== null && Date.now() > new Date(s.startedAt).getTime() + (s.timeLimitSec + 5) * 1000;
}

function recordAttempt(db: DB, s: Session, q: Question, correct: boolean) {
  db.attempts.push({ studentId: s.studentId, sessionId: s.id, qid: q.source === "custom" && !db.questions.some((x) => x.id === q.id) ? null : q.id, year: q.year, subject: q.subject, topic: q.topic, mode: s.mode, correct, at: new Date().toISOString() });
}

// ---------- answer ----------
export function answerQuestion(db: DB, student: Student, sessionId: string, idx: number, answer: string) {
  const s = ownSession(db, student, sessionId);
  if (s.status !== "active") throw new HttpError(409, "Session already finished", "finished");
  if (!Number.isInteger(idx) || idx < 0 || idx >= s.items.length) throw new HttpError(400, "Invalid question");
  if (typeof answer !== "string" || answer.length > 2000) throw new HttpError(400, "Invalid answer");
  if (timeUp(s)) throw new HttpError(409, "Time is up", "timeup");
  const q = questionFor(db, s.items[idx]);
  const key = String(idx);
  s.lastActivityAt = new Date().toISOString();

  if (s.mode === "exam") {
    // Autosave only — no feedback during an active exam.
    s.answers[key] = { answer, correct: grade(q, answer), at: s.lastActivityAt, coins: 0 };
    return { saved: true, answeredCount: Object.keys(s.answers).length };
  }

  const existing = s.answers[key];
  if (existing) {
    // Idempotent: re-submitting never pays again.
    return { correct: existing.correct, correctAnswer: displayAnswer(q), explanation: q.explanation, coins: 0, xp: 0, capped: false, repeat: true, student: summary(student), newAchievements: [] as string[], levelUp: false };
  }

  const correct = grade(q, answer);
  const rewards = getSettings(db, student.parentId).rewards;
  const levelBefore = levelInfo(student.xp).level;
  const today = myDate();
  let coins = 0, capped = false;
  const add = (r: { coins: number; capped: boolean }) => { coins += r.coins; capped = capped || r.capped; };

  recordAttempt(db, s, q, correct);
  coins += touchStreak(db, student);
  if (correct) {
    s.run++;
    s.bestRun = Math.max(s.bestRun, s.run);
    // Bank questions pay once per question per day (stops farming the same question).
    const payKey = s.items[idx].qid ? `q:${student.id}:${s.items[idx].qid}:${today}` : `s:${s.id}:${idx}`;
    add(awardCoins(db, student, rewards.correct, `Jawapan betul (${q.topic})`, payKey));
    if (s.run > 0 && s.run % 5 === 0) add(awardCoins(db, student, rewards.run5, "5 betul berturut-turut", `run5:${s.id}:${idx}`));
  } else {
    s.run = 0;
  }
  const answeredCount = Object.keys(s.answers).length + 1;
  if (answeredCount === 10) add(awardCoins(db, student, rewards.complete10, "Lengkap 10 soalan", `c10:${s.id}`));
  const xp = awardXp(db, student, correct ? XP.correct : XP.attempt, s.mode, `ax:${s.id}:${idx}`);

  s.answers[key] = { answer, correct, at: s.lastActivityAt, coins };
  s.coinsEarned += coins;
  s.xpEarned += xp;
  const newAchievements = checkAchievements(db, student);
  return {
    correct, correctAnswer: displayAnswer(q), explanation: q.explanation, coins, xp, capped, repeat: false,
    run: s.run, student: summary(student), newAchievements, levelUp: levelInfo(student.xp).level > levelBefore,
  };
}

export function summary(student: Student) {
  return { coins: student.coins, xp: student.xp, level: levelInfo(student.xp), streak: student.streak };
}

// ---------- finish ----------
export function finishSession(db: DB, student: Student, sessionId: string, extra: { moves?: number } = {}) {
  const s = ownSession(db, student, sessionId);
  if (s.status === "finished") return sessionResult(db, s, student, [], false); // idempotent
  if (s.status !== "active") throw new HttpError(409, "Session is not active");
  const rewards = getSettings(db, student.parentId).rewards;
  const levelBefore = levelInfo(student.xp).level;
  const today = myDate();
  let coins = 0, capped = false;
  const add = (r: { coins: number; capped: boolean }) => { coins += r.coins; capped = capped || r.capped; };

  if (s.kind === "game:memory") {
    const secs = (Date.now() - new Date(s.startedAt).getTime()) / 1000;
    if (secs < 8 || !extra.moves || extra.moves < 6) throw new HttpError(400, "Game not completed", "invalid");
    const done = db.coinTx.filter((t) => t.studentId === student.id && t.key?.startsWith(`game:memory:${today}:`)).length;
    if (done < 3) add(awardCoins(db, student, 20, "Permainan Ingatan", `game:memory:${today}:${done}`));
    coins += touchStreak(db, student);
    s.score = 100;
  }

  if (s.mode === "exam") {
    coins += touchStreak(db, student);
    let correctCount = 0;
    s.items.forEach((item, i) => {
      const q = questionFor(db, item);
      const a = s.answers[String(i)];
      const ok = a ? grade(q, a.answer) : false;
      if (a) a.correct = ok;
      else s.answers[String(i)] = { answer: "", correct: false, at: new Date().toISOString(), coins: 0 };
      recordAttempt(db, s, q, ok);
      if (ok) {
        correctCount++;
        const r = awardCoins(db, student, rewards.correct, `Peperiksaan: jawapan betul`, `q:${student.id}:${item.qid}:${today}`);
        s.answers[String(i)].coins = r.coins;
        add(r);
      }
    });
    s.score = Math.round((correctCount / s.items.length) * 100);
    if (s.items.length >= 10) add(awardCoins(db, student, rewards.complete10, "Lengkap peperiksaan", `c10:${s.id}`));
    if (s.score === 100 && s.items.length >= 10) add(awardCoins(db, student, rewards.perfectExam, "Markah penuh 100%!", `perfect:${s.id}`));
    s.xpEarned += awardXp(db, student, XP.examComplete + correctCount * XP.correct, "exam", `ex:${s.id}`);
  } else if (s.kind !== "game:memory") {
    const answered = Object.values(s.answers);
    const correctCount = answered.filter((a) => a.correct).length;
    s.score = s.items.length ? Math.round((correctCount / s.items.length) * 100) : 0;
    if (s.mode === "challenge" && answered.length > 0) {
      if (s.kind === "perfect" && correctCount === s.items.length) add(awardCoins(db, student, 50, "Cabaran Markah Sempurna", `chperfect:${s.id}`));
      if (s.kind === "streak" && answered.length === s.items.length) add(awardCoins(db, student, 30, "Cabaran Streak Harian", `chstreak:${student.id}:${today}`));
      s.xpEarned += awardXp(db, student, XP.challengeComplete, "challenge", `chx:${s.id}`);
    }
  }
  if (s.mode === "game" && (Object.keys(s.answers).length > 0 || s.kind === "game:memory")) s.xpEarned += awardXp(db, student, XP.game, "game", `gx:${s.id}`);

  s.coinsEarned += coins;
  s.status = "finished";
  s.finishedAt = new Date().toISOString();
  s.lastActivityAt = s.finishedAt;
  const newAchievements = checkAchievements(db, student);
  return sessionResult(db, s, student, newAchievements, levelInfo(student.xp).level > levelBefore, coins, capped);
}

export function sessionResult(db: DB, s: Session, student: Student, newAchievements: string[], levelUp: boolean, coinsNow = 0, capped = false) {
  const review = s.items.map((item, i) => {
    let q: Question | null = null;
    try { q = questionFor(db, item); } catch { /* deleted */ }
    const a = s.answers[String(i)];
    return {
      idx: i, question: q?.question ?? "(soalan dipadam)", type: q?.type, topic: q?.topic, subject: q?.subject,
      yourAnswer: a?.answer ?? "", correct: a?.correct ?? false, correctAnswer: q ? displayAnswer(q) : "", explanation: q?.explanation ?? "",
      options: q?.type === "mcq" ? q.options : q?.type === "spot" ? q.options : undefined,
      join: q?.type === "order" ? q.extra?.join ?? ", " : undefined,
    };
  });
  const correct = review.filter((r) => r.correct).length;
  return {
    id: s.id, mode: s.mode, kind: s.kind, subject: s.subject, year: s.year, score: s.score, total: s.items.length,
    correct, incorrect: s.items.length - correct, coinsEarned: s.coinsEarned, coinsNow, xpEarned: s.xpEarned, capped,
    startedAt: s.startedAt, finishedAt: s.finishedAt, durationSec: s.finishedAt ? Math.round((new Date(s.finishedAt).getTime() - new Date(s.startedAt).getTime()) / 1000) : null,
    review, newAchievements, levelUp, student: summary(student),
  };
}

export function getSessionForStudent(db: DB, student: Student, id: string) {
  const s = ownSession(db, student, id);
  if (s.status === "finished") return { finished: true, result: sessionResult(db, s, student, [], false) };
  return { finished: false, session: publicSession(db, s) };
}
