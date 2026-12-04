import "server-only";
import type { DB, Student, Settings } from "../types";
import { ACHIEVEMENTS, DEFAULT_REWARDS, levelInfo, myDate, addDays } from "../game";
import { SUBJECT_IDS } from "../subjects";
import { newId } from "./db";
import { HttpError } from "./auth";

export function getSettings(db: DB, parentId: string): Settings {
  let s = db.settings.find((x) => x.parentId === parentId);
  if (!s) {
    s = {
      parentId,
      enabledSubjects: [...SUBJECT_IDS],
      leaderboardEnabled: true,
      dailyCoinLimit: 600,
      rewards: { ...DEFAULT_REWARDS },
      disabledShopCategories: [],
      allowLowerYearPractice: true,
      hiddenQuestionIds: [],
      shopOverrides: {},
    };
    db.settings.push(s);
  }
  s.hiddenQuestionIds ??= [];
  s.shopOverrides ??= {};
  return s;
}

export function earnedOn(db: DB, studentId: string, date: string) {
  let sum = 0;
  for (const t of db.coinTx) {
    if (t.studentId === studentId && t.kind === "earn" && t.amount > 0 && myDate(new Date(t.at)) === date) sum += t.amount;
  }
  return sum;
}

export function hasKey(db: DB, key: string) {
  return db.coinTx.some((t) => t.key === key);
}

export interface AwardResult { coins: number; capped: boolean }

/**
 * Award activity coins. Idempotent on `key` (a key can only ever pay once) and
 * respects the parent's configurable daily earning limit. Never negative.
 */
export function awardCoins(db: DB, student: Student, amount: number, activity: string, key: string | null): AwardResult {
  if (amount <= 0) return { coins: 0, capped: false };
  if (key && hasKey(db, key)) return { coins: 0, capped: false };
  const settings = getSettings(db, student.parentId);
  let capped = false;
  if (settings.dailyCoinLimit > 0) {
    const remaining = settings.dailyCoinLimit - earnedOn(db, student.id, myDate());
    if (remaining < amount) {
      capped = true;
      amount = Math.max(0, remaining);
    }
  }
  if (amount <= 0) return { coins: 0, capped };
  student.coins += amount;
  db.coinTx.push({ id: newId("c_"), studentId: student.id, at: new Date().toISOString(), amount, balance: student.coins, kind: "earn", activity, key });
  return { coins: amount, capped };
}

export function spendCoins(db: DB, student: Student, amount: number, activity: string, key: string) {
  if (amount < 0 || !Number.isInteger(amount)) throw new HttpError(400, "Invalid amount");
  if (hasKey(db, key)) throw new HttpError(409, "Already processed", "duplicate");
  if (student.coins < amount) throw new HttpError(400, "Not enough coins", "insufficient");
  student.coins -= amount;
  db.coinTx.push({ id: newId("c_"), studentId: student.id, at: new Date().toISOString(), amount: -amount, balance: student.coins, kind: "spend", activity, key });
}

/** Parent adjustment / bonus. Bonuses bypass the daily limit. Balance never drops below zero. */
export function parentAdjust(db: DB, student: Student, amount: number, reason: string, bonus: boolean) {
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) throw new HttpError(400, "Invalid amount");
  if (student.coins + amount < 0) throw new HttpError(400, "Balance cannot go below zero", "negative");
  student.coins += amount;
  db.coinTx.push({ id: newId("c_"), studentId: student.id, at: new Date().toISOString(), amount, balance: student.coins, kind: bonus ? "bonus" : "adjust", activity: reason || (bonus ? "Bonus" : "Adjustment"), key: null });
}

export function awardXp(db: DB, student: Student, amount: number, activity: string, key: string | null) {
  if (amount <= 0) return 0;
  if (key && db.xpTx.some((t) => t.key === key)) return 0;
  student.xp += amount;
  db.xpTx.push({ id: newId("x_"), studentId: student.id, at: new Date().toISOString(), amount, activity, key });
  return amount;
}

/** Update learning streak for today. Returns coins awarded for streak milestones. */
export function touchStreak(db: DB, student: Student): number {
  const today = myDate();
  const s = student.streak;
  if (s.lastDate === today) return 0;
  s.current = s.lastDate === addDays(today, -1) ? s.current + 1 : 1;
  s.best = Math.max(s.best, s.current);
  s.lastDate = today;
  if (s.current > 0 && s.current % 7 === 0) {
    const r = getSettings(db, student.parentId).rewards.streak7;
    // Streak rewards are a milestone, keyed per date so they can only be paid once.
    return awardCoins(db, student, r, `Streak ${s.current} hari`, `streak7:${student.id}:${today}`).coins;
  }
  return 0;
}

export function studentStats(db: DB, studentId: string) {
  const correctBySubject: Record<string, number> = {};
  let correct = 0, answered = 0;
  for (const a of db.attempts) {
    if (a.studentId !== studentId) continue;
    answered++;
    if (a.correct) { correct++; correctBySubject[a.subject] = (correctBySubject[a.subject] || 0) + 1; }
  }
  const exams = db.sessions.filter((s) => s.studentId === studentId && s.mode === "exam" && s.status === "finished");
  const bestRun = db.sessions.reduce((m, s) => (s.studentId === studentId ? Math.max(m, s.bestRun) : m), 0);
  return { correct, answered, correctBySubject, exams, bestRun };
}

/** Evaluate all achievements; grant new ones (and their reward items). Returns newly unlocked ids. */
export function checkAchievements(db: DB, student: Student): string[] {
  const have = new Set(db.achievements.filter((a) => a.studentId === student.id).map((a) => a.achievementId));
  const st = studentStats(db, student.id);
  const perfect = st.exams.filter((e) => e.score === 100 && e.items.length >= 10);
  const cond: Record<string, boolean> = {
    first_steps: st.correct >= 1,
    math_genius: (st.correctBySubject.mt || 0) >= 50,
    math_100: (st.correctBySubject.mt || 0) >= 100,
    science_explorer: (st.correctBySubject.sn || 0) >= 30,
    science_perfect: perfect.some((e) => e.subject === "sn"),
    english_champion: (st.correctBySubject.en || 0) >= 30,
    reading_hero: (st.correctBySubject.bm || 0) >= 30,
    perfect_score: perfect.length > 0,
    quiz_master: st.exams.length >= 10,
    streak_3: student.streak.best >= 3,
    streak_7: student.streak.best >= 7,
    combo_10: st.bestRun >= 10,
    shopper: db.inventory.some((i) => i.studentId === student.id && i.source === "purchase"),
    learning_legend: levelInfo(student.xp).level >= 10,
  };
  const fresh: string[] = [];
  for (const def of ACHIEVEMENTS) {
    if (have.has(def.id) || !cond[def.id]) continue;
    const at = new Date().toISOString();
    db.achievements.push({ studentId: student.id, achievementId: def.id, at });
    if (def.rewardItem && !db.inventory.some((i) => i.studentId === student.id && i.itemId === def.rewardItem)) {
      db.inventory.push({ studentId: student.id, itemId: def.rewardItem, acquiredAt: at, source: "achievement" });
    }
    fresh.push(def.id);
  }
  return fresh;
}
