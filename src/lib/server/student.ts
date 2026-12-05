import "server-only";
import crypto from "node:crypto";
import type { AvatarConfig, DB, ItemSlot, Student } from "../types";
import { ACHIEVEMENTS, QUEST_POOL, XP, levelInfo, myDate, addDays } from "../game";
import { BASES, HAIR_COLORS, SKIN_TONES } from "../shopCatalog";
import { HttpError } from "./auth";
import { awardCoins, awardXp, checkAchievements, getSettings, spendCoins, earnedOn } from "./economy";
import { summary } from "./sessions";
import { childAccess, childQuestions, familyShopItem, familyShopItems } from "./family";

export function ownedItemIds(db: DB, student: Student): Set<string> {
  const ids = new Set(db.shopItems.filter((i) => i.starter).map((i) => i.id));
  for (const inv of db.inventory) if (inv.studentId === student.id) ids.add(inv.itemId);
  return ids;
}

export function dailyQuests(db: DB, student: Student, date = myDate()) {
  const settings = getSettings(db, student.parentId);
  const pool = QUEST_POOL.filter((q) => !q.subject || settings.enabledSubjects.includes(q.subject));
  const score = (id: string) => crypto.createHash("md5").update(student.id + date + id).digest().readUInt32BE(0);
  const chosen = [...pool].sort((a, b) => score(a.id) - score(b.id)).slice(0, 3);
  const todayAttempts = db.attempts.filter((a) => a.studentId === student.id && myDate(new Date(a.at)) === date);
  const todaySessions = db.sessions.filter((s) => s.studentId === student.id && myDate(new Date(s.startedAt)) === date);
  return chosen.map((q) => {
    let progress = 0;
    if (q.metric === "answered") progress = todayAttempts.filter((a) => a.subject === q.subject).length;
    if (q.metric === "correct") progress = todayAttempts.filter((a) => a.correct).length;
    if (q.metric === "bestRun") progress = todaySessions.reduce((m, s) => Math.max(m, s.bestRun), 0);
    if (q.metric === "exams") progress = todaySessions.filter((s) => s.mode === "exam" && s.status === "finished").length;
    if (q.metric === "challenges") progress = todaySessions.filter((s) => s.mode === "challenge" && s.status === "finished").length;
    const claimed = db.questClaims.some((c) => c.studentId === student.id && c.date === date && c.questId === q.id);
    return { ...q, progress: Math.min(progress, q.target), done: progress >= q.target, claimed, reward: settings.rewards.dailyQuest };
  });
}

export function claimQuest(db: DB, student: Student, questId: string) {
  const date = myDate();
  const q = dailyQuests(db, student, date).find((x) => x.id === questId);
  if (!q) throw new HttpError(404, "Quest not found for today");
  if (q.claimed) throw new HttpError(409, "Already claimed", "duplicate");
  if (!q.done) throw new HttpError(400, "Quest not completed yet", "incomplete");
  db.questClaims.push({ studentId: student.id, date, questId, at: new Date().toISOString() });
  const r = awardCoins(db, student, getSettings(db, student.parentId).rewards.dailyQuest, `Misi harian: ${q.ms}`, `quest:${student.id}:${date}:${questId}`);
  const xp = awardXp(db, student, XP.quest, "quest", `qx:${student.id}:${date}:${questId}`);
  const newAchievements = checkAchievements(db, student);
  return { coins: r.coins, capped: r.capped, xp, student: summary(student), newAchievements };
}

export function studentHome(db: DB, student: Student) {
  const settings = getSettings(db, student.parentId);
  const mine = db.attempts.filter((a) => a.studentId === student.id);
  const access = childAccess(db, student);
  const ownYear = childQuestions(db, student, { year: access.mainYear }).filter((q) => settings.enabledSubjects.includes(q.subject));
  const subjects = settings.enabledSubjects.map((sub) => {
    const total = ownYear.filter((q) => q.subject === sub).length;
    const mastered = new Set(mine.filter((a) => a.correct && a.subject === sub && a.year === access.mainYear && a.qid).map((a) => a.qid)).size;
    const att = mine.filter((a) => a.subject === sub);
    return { id: sub, total, mastered, progress: total ? Math.round((mastered / total) * 100) : 0, accuracy: att.length ? Math.round((att.filter((a) => a.correct).length / att.length) * 100) : null };
  });
  const totalQ = subjects.reduce((s, x) => s + x.total, 0);
  const mastered = subjects.reduce((s, x) => s + x.mastered, 0);
  const unlocked = db.achievements.filter((a) => a.studentId === student.id);
  const today = myDate();
  // Streak is "alive" if learned today or yesterday.
  const streakAlive = student.streak.lastDate === today || student.streak.lastDate === addDays(today, -1);
  const activeExam = db.sessions.find((s) => s.studentId === student.id && s.mode === "exam" && s.status === "active");
  return {
    student: publicStudent(student),
    level: levelInfo(student.xp),
    streak: { ...student.streak, current: streakAlive ? student.streak.current : 0, learnedToday: student.streak.lastDate === today },
    subjects,
    overallProgress: totalQ ? Math.round((mastered / totalQ) * 100) : 0,
    quests: dailyQuests(db, student, today),
    achievements: ACHIEVEMENTS.map((a) => ({ ...a, unlockedAt: unlocked.find((u) => u.achievementId === a.id)?.at || null })),
    settings: { enabledSubjects: settings.enabledSubjects, leaderboardEnabled: settings.leaderboardEnabled, allowLowerYearPractice: settings.allowLowerYearPractice, dailyCoinLimit: settings.dailyCoinLimit, rewards: settings.rewards },
    earnedToday: earnedOn(db, student.id, today),
    activeExamId: activeExam && !(activeExam.timeLimitSec && Date.now() > new Date(activeExam.startedAt).getTime() + activeExam.timeLimitSec * 1000) ? activeExam.id : null,
    access: { tier: access.tier, years: access.years, mainYear: access.mainYear, perSubject: access.perSubject },
    challenge: { subject: challengeSubject(student), canChoose: student.religion !== "other" },
    stats: { answered: mine.length, correct: mine.filter((a) => a.correct).length },
  };
}

export function publicStudent(s: Student) {
  return { id: s.id, fullName: s.fullName, username: s.username, year: s.year, avatar: s.avatar, xp: s.xp, coins: s.coins, streak: s.streak, religion: s.religion ?? null };
}

/**
 * Challenges include either Pendidikan Islam or Pendidikan Moral, never both. A child whose
 * parent set the religion to "other" (not Muslim) always gets Moral; any other child picks one
 * (the last pick is remembered; Pendidikan Islam until they choose).
 */
export function challengeSubject(student: Student, requested?: unknown): "pi" | "pm" {
  if (student.religion === "other") return "pm";
  if (requested === "pi" || requested === "pm") return requested;
  return student.challengeSubject ?? "pi";
}

export function topicsFor(db: DB, student: Student, yearIn: number, subject: string) {
  const access = childAccess(db, student);
  const year = yearIn || access.mainYear;
  if (!access.years.includes(year)) throw new HttpError(403, "Year not allowed", "year_not_allowed");
  const map = new Map<string, number>();
  for (const q of childQuestions(db, student, { year, subject })) map.set(q.topic, (map.get(q.topic) || 0) + 1);
  const mine = db.attempts.filter((a) => a.studentId === student.id && a.year === year && a.subject === subject);
  return [...map.entries()].map(([topic, count]) => {
    const att = mine.filter((a) => a.topic === topic);
    return { topic, count, attempted: att.length, accuracy: att.length ? Math.round((att.filter((a) => a.correct).length / att.length) * 100) : null };
  });
}

export function shopView(db: DB, student: Student) {
  const settings = getSettings(db, student.parentId);
  const owned = ownedItemIds(db, student);
  return {
    coins: student.coins,
    disabledCategories: settings.disabledShopCategories,
    items: familyShopItems(db, student.parentId)
      .filter((i) => i.available || owned.has(i.id))
      .map((i) => ({ ...i, owned: owned.has(i.id), purchasable: !i.starter && !i.unlockAchievement && i.available && !settings.disabledShopCategories.includes(i.category) })),
    avatar: student.avatar,
  };
}

export function buyItem(db: DB, student: Student, itemId: string) {
  const item = familyShopItem(db, student.parentId, itemId);
  if (!item || !item.available) throw new HttpError(404, "Item not available");
  const settings = getSettings(db, student.parentId);
  if (settings.disabledShopCategories.includes(item.category)) throw new HttpError(403, "Category disabled");
  if (item.starter || item.unlockAchievement) throw new HttpError(400, "This item cannot be bought", "not_for_sale");
  if (ownedItemIds(db, student).has(item.id)) throw new HttpError(409, "Already owned", "owned");
  spendCoins(db, student, item.price, `Beli: ${item.name.ms}`, `buy:${student.id}:${item.id}`);
  db.inventory.push({ studentId: student.id, itemId: item.id, acquiredAt: new Date().toISOString(), source: "purchase" });
  const newAchievements = checkAchievements(db, student);
  return { ok: true, coins: student.coins, newAchievements };
}

const SLOTS: ItemSlot[] = ["hair", "top", "bottom", "shoes", "hat", "glasses", "accessory", "costume"];

export function saveAvatar(db: DB, student: Student, cfg: Partial<AvatarConfig>) {
  const owned = ownedItemIds(db, student);
  const next: AvatarConfig = { ...student.avatar };
  if (cfg.base !== undefined) {
    if (!BASES.some((b) => b.id === cfg.base)) throw new HttpError(400, "Invalid character type");
    next.base = cfg.base;
  }
  if (cfg.skin !== undefined) {
    if (!Number.isInteger(cfg.skin) || cfg.skin < 0 || cfg.skin >= SKIN_TONES.length) throw new HttpError(400, "Invalid skin tone");
    next.skin = cfg.skin;
  }
  if (cfg.hairColor !== undefined) {
    if (!HAIR_COLORS.includes(cfg.hairColor)) throw new HttpError(400, "Invalid hair colour");
    next.hairColor = cfg.hairColor;
  }
  for (const slot of SLOTS) {
    const v = cfg[slot];
    if (v === undefined) continue;
    if (v === null) { next[slot] = null; continue; }
    const item = db.shopItems.find((i) => i.id === v);
    if (!item || item.slot !== slot) throw new HttpError(400, `Invalid item for ${slot}`);
    if (!owned.has(v)) throw new HttpError(403, "You do not own this item", "not_owned");
    next[slot] = v;
  }
  student.avatar = next;
  return next;
}

export function defaultAvatar(i = 0): AvatarConfig {
  return { base: "kid", skin: i % 3, hairColor: HAIR_COLORS[i % 2], hair: i % 2 ? "hair_long" : "hair_short", top: "top_basic", bottom: i % 2 ? "bottom_skirt_school" : "bottom_pants", shoes: "shoes_basic", hat: null, glasses: null, accessory: null, costume: null };
}

export function coinHistory(db: DB, student: Student) {
  return db.coinTx.filter((t) => t.studentId === student.id).slice(-200).reverse();
}

export function leaderboard(db: DB, student: Student) {
  const settings = getSettings(db, student.parentId);
  if (!settings.leaderboardEnabled) throw new HttpError(403, "Leaderboard disabled by parent", "disabled");
  const weekAgo = Date.now() - 7 * 86400000;
  return db.students
    .filter((s) => s.parentId === student.parentId && s.active)
    .map((s) => ({
      id: s.id, name: s.fullName.split(" ")[0], avatar: s.avatar, level: levelInfo(s.xp).level, xp: s.xp, me: s.id === student.id,
      weekXp: db.xpTx.filter((t) => t.studentId === s.id && new Date(t.at).getTime() > weekAgo).reduce((a, t) => a + t.amount, 0),
      streak: s.streak.current,
    }))
    .sort((a, b) => b.weekXp - a.weekXp);
}

export function examHistory(db: DB, student: Student) {
  return db.sessions
    .filter((s) => s.studentId === student.id && s.mode === "exam" && s.status === "finished")
    .map((s) => ({ id: s.id, subject: s.subject, year: s.year, score: s.score, total: s.items.length, correct: Object.values(s.answers).filter((a) => a.correct).length, finishedAt: s.finishedAt, durationSec: Math.round((new Date(s.finishedAt!).getTime() - new Date(s.startedAt).getTime()) / 1000) }))
    .reverse();
}
