// Pure game rules shared by server and client (no secrets here).
import type { RewardValues, SubjectId } from "./types";

export const DEFAULT_REWARDS: RewardValues = {
  correct: 10,
  run5: 20,
  complete10: 30,
  dailyQuest: 50,
  perfectExam: 100,
  streak7: 150,
};

export const XP = { correct: 10, attempt: 2, examComplete: 30, quest: 40, challengeComplete: 20, game: 15 };

/** XP needed to go from level L to L+1. */
export function xpForNext(level: number) {
  return 100 + (level - 1) * 50;
}

export function levelInfo(totalXp: number) {
  let level = 1;
  let remaining = totalXp;
  while (remaining >= xpForNext(level)) {
    remaining -= xpForNext(level);
    level++;
  }
  const need = xpForNext(level);
  return { level, into: remaining, need, pct: Math.round((remaining / need) * 100) };
}

export const LEVEL_TITLES_MS = ["Perantis", "Pelajar Cilik", "Pengembara", "Penjelajah", "Pahlawan Ilmu", "Wira Bijak", "Juara", "Sarjana Muda", "Legenda", "Maharaja Ilmu"];
export const LEVEL_TITLES_EN = ["Apprentice", "Little Learner", "Wanderer", "Explorer", "Knowledge Warrior", "Clever Hero", "Champion", "Young Scholar", "Legend", "Grand Sage"];
export function levelTitle(level: number, lang: "ms" | "en") {
  const arr = lang === "ms" ? LEVEL_TITLES_MS : LEVEL_TITLES_EN;
  return arr[Math.min(arr.length - 1, Math.floor((level - 1) / 2))];
}

export interface AchievementDef {
  id: string;
  icon: string;
  ms: string;
  en: string;
  descMs: string;
  descEn: string;
  rewardItem?: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_steps", icon: "🌱", ms: "Langkah Pertama", en: "First Steps", descMs: "Jawab soalan pertama dengan betul", descEn: "Answer your first question correctly" },
  { id: "math_genius", icon: "🧮", ms: "Genius Matematik", en: "Math Genius", descMs: "50 jawapan Matematik betul", descEn: "50 correct Mathematics answers" },
  { id: "math_100", icon: "🧙", ms: "Ahli Sihir Matematik", en: "Math Wizard", descMs: "100 jawapan Matematik betul", descEn: "100 correct Mathematics answers", rewardItem: "reward_math_wizard" },
  { id: "science_explorer", icon: "🔬", ms: "Penjelajah Sains", en: "Science Explorer", descMs: "30 jawapan Sains betul", descEn: "30 correct Science answers" },
  { id: "science_perfect", icon: "🧪", ms: "Saintis Sempurna", en: "Perfect Scientist", descMs: "100% dalam peperiksaan Sains", descEn: "100% in a Science exam", rewardItem: "reward_science_costume" },
  { id: "english_champion", icon: "🏆", ms: "Juara English", en: "English Champion", descMs: "30 jawapan English betul", descEn: "30 correct English answers" },
  { id: "reading_hero", icon: "📚", ms: "Wira Membaca", en: "Reading Hero", descMs: "30 jawapan Bahasa Melayu betul", descEn: "30 correct Bahasa Melayu answers", rewardItem: "reward_reading_crown" },
  { id: "perfect_score", icon: "💯", ms: "Markah Penuh", en: "Perfect Score", descMs: "100% dalam mana-mana peperiksaan", descEn: "100% in any exam" },
  { id: "quiz_master", icon: "🎓", ms: "Pakar Kuiz", en: "Quiz Master", descMs: "Selesaikan 10 peperiksaan", descEn: "Complete 10 exams" },
  { id: "streak_3", icon: "🔥", ms: "Semangat 3 Hari", en: "3-Day Streak", descMs: "Belajar 3 hari berturut-turut", descEn: "Learn 3 days in a row" },
  { id: "streak_7", icon: "🌟", ms: "Streak 7 Hari", en: "7-Day Streak", descMs: "Belajar 7 hari berturut-turut", descEn: "Learn 7 days in a row", rewardItem: "reward_streak_medal" },
  { id: "combo_10", icon: "⚡", ms: "Kombo Kilat", en: "Lightning Combo", descMs: "10 jawapan betul berturut-turut", descEn: "10 correct answers in a row" },
  { id: "shopper", icon: "🛍️", ms: "Pembeli Pertama", en: "First Purchase", descMs: "Beli item pertama di kedai", descEn: "Buy your first shop item" },
  { id: "learning_legend", icon: "👑", ms: "Legenda Pembelajaran", en: "Learning Legend", descMs: "Capai Tahap 10", descEn: "Reach Level 10" },
];

export interface QuestDef {
  id: string;
  icon: string;
  ms: string;
  en: string;
  target: number;
  subject?: SubjectId;
  metric: "answered" | "correct" | "bestRun" | "exams" | "challenges";
}

export const QUEST_POOL: QuestDef[] = [
  { id: "mt10", icon: "🔢", ms: "Jawab 10 soalan Matematik", en: "Answer 10 Mathematics questions", target: 10, subject: "mt", metric: "answered" },
  { id: "en5", icon: "🔤", ms: "Jawab 5 soalan English", en: "Complete 5 English questions", target: 5, subject: "en", metric: "answered" },
  { id: "sn5", icon: "🔬", ms: "Cabaran Sains: 5 soalan", en: "Science challenge: 5 questions", target: 5, subject: "sn", metric: "answered" },
  { id: "bm5", icon: "📖", ms: "Jawab 5 soalan Bahasa Melayu", en: "Answer 5 Bahasa Melayu questions", target: 5, subject: "bm", metric: "answered" },
  { id: "run5", icon: "⚡", ms: "5 jawapan betul berturut-turut", en: "Get 5 correct answers in a row", target: 5, metric: "bestRun" },
  { id: "correct15", icon: "✅", ms: "Dapatkan 15 jawapan betul", en: "Get 15 correct answers", target: 15, metric: "correct" },
  { id: "exam1", icon: "📝", ms: "Selesaikan 1 peperiksaan", en: "Complete 1 exam", target: 1, metric: "exams" },
  { id: "challenge1", icon: "🏁", ms: "Selesaikan 1 cabaran", en: "Complete 1 challenge", target: 1, metric: "challenges" },
];

/** Malaysia local date (UTC+8) as YYYY-MM-DD. */
export function myDate(d: Date = new Date()) {
  return new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
