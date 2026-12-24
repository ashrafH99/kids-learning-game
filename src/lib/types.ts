// Core domain types for EduQuest Malaysia.
import type { QExtra, QTypeName, Visual } from "./qformat";
export type { QExtra, Visual } from "./qformat";
export type Lang = "ms" | "en";
export type SubjectId = "bm" | "en" | "mt" | "sn" | "sj" | "pi" | "pm";
export type QType = QTypeName; // mcq | tf | fill | match | order | spot | numberline
export type Mode = "practice" | "exam" | "challenge" | "game";

export interface Question {
  id: string;
  year: number; // 1..6
  subject: SubjectId;
  topic: string;
  subtopic: string;
  difficulty: 1 | 2 | 3;
  type: QType;
  lang: Lang;
  question: string;
  options: string[]; // mcq: choices; match: "left=right" pairs; order: items in the correct order; spot: the parts to tap
  answer: string; // mcq: option text; tf: "true"/"false"; fill: alternatives joined by "~"; order: items joined by ";" (other accepted orders after "~"); spot: index of the wrong part; numberline: the value
  explanation: string;
  reference: string;
  verified: boolean; // true only once a teacher has verified the DSKP reference
  enabled: boolean;
  source: "seed" | "custom" | "import";
  updatedAt: string;
  /** Legacy: questions made by a family before the bank moved to Super Admin. Never served while set. */
  ownerId?: string | null;
  /** Question Bank tier this question belongs to (missing = "normal"). Set only by the Super Admin. */
  tier?: Tier;
  /** Pictures, passage, learning standard, KBAT flag, number line... (see src/lib/qformat.ts). */
  extra?: QExtra;
}

export type Tier = "normal" | "premium" | "pro";

/** Question as sent to students: never contains the answer key. */
export interface PublicQuestion {
  idx: number;
  id: string;
  subject: SubjectId;
  topic: string;
  type: QType;
  lang: Lang;
  question: string;
  options: string[]; // for match: left items
  right?: string[]; // for match: shuffled right items
  hint?: string;
  media?: string; // emoji etc. for mini games
  visual?: Visual;
  passage?: { title?: string; text: string };
  /** Small English translation of the question, shown under it. */
  en?: string;
  image?: string; // URL of an uploaded picture
  imageAlt?: string;
  /** mcq: picture per option (same order as options). */
  opt?: (Visual | null)[];
  optImg?: (string | null)[];
  /** match: picture per left item (same order as options). */
  matchVis?: (Visual | null)[];
  /** numberline: the line to tap on. */
  line?: { min: number; max: number; step: number; label?: number };
  kbat?: boolean;
}

export interface AvatarConfig {
  base: string; // kid | cat | robot | bunny
  skin: number;
  hairColor: string;
  hair: string | null;
  top: string | null;
  bottom: string | null;
  shoes: string | null;
  hat: string | null;
  glasses: string | null;
  accessory: string | null;
  costume: string | null;
}

export interface Parent {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  failedLogins: number;
  lockedUntil: string | null;
  /** Set for an additional parent (e.g. spouse): the id of the main parent whose family they share. */
  ownerId?: string | null;
  /** Question Bank tier assigned by the Super Admin (main parent only; missing = "normal"). Children inherit it. */
  tier?: Tier;
  /** Set when the Super Admin gave a temporary password: the parent must choose a new one before using the dashboard. */
  mustChangePassword?: boolean;
  /** When the password was last reset: logins made before this time are ended. */
  passwordChangedAt?: string;
  /** The built-in demo family (opened from the Super Admin's private demo link; it has no usable password). */
  demo?: boolean;
  /** The registration link this account was created through, if any (src/lib/server/registration.ts). */
  registrationLinkId?: string;
  /** Filled in by requireParent(): the account actually logged in, and whether it is the main parent. */
  loginId?: string;
  isOwner?: boolean;
}

/** A parent registration link made by the Super Admin (src/lib/server/registration.ts). */
export interface RegistrationLink {
  id: string;
  token: string;
  capacity: number;
  used: number; // accounts successfully created through this link
  createdAt: string;
  fullAt: string | null;
}

export interface Student {
  id: string;
  parentId: string;
  fullName: string;
  username: string;
  pinHash: string;
  year: number;
  avatar: AvatarConfig;
  xp: number;
  coins: number;
  streak: { current: number; best: number; lastDate: string | null };
  active: boolean;
  createdAt: string;
  pinFails: number;
  lockedUntil: string | null;
  /** Per-child Question Bank access set by the Super Admin. Missing fields are inherited from the parent. */
  accessOverride?: { tier?: Tier | null };
  /**
   * Chosen by the parent when the child's profile is set up (and changeable on the Parent
   * Dashboard): Islamic Studies ("pi") or Moral Education ("pm"). The single source of truth
   * for which of the two subjects the child gets in Challenges. Missing only for children
   * created before this setting existed, until the parent picks.
   */
  religiousSubject?: ReligiousSubject;
}

export type ReligiousSubject = "pi" | "pm";

export interface RewardValues {
  correct: number;
  run5: number;
  complete10: number;
  dailyQuest: number;
  perfectExam: number;
  streak7: number;
}

export interface Settings {
  parentId: string;
  enabledSubjects: SubjectId[];
  leaderboardEnabled: boolean;
  dailyCoinLimit: number; // 0 = unlimited
  rewards: RewardValues;
  disabledShopCategories: string[];
  allowLowerYearPractice: boolean;
  /** Shared sample questions this family has switched off or replaced with its own copy. */
  hiddenQuestionIds: string[];
  /** This family's shop price / availability changes (the catalogue itself is shared). */
  shopOverrides: Record<string, { price?: number; available?: boolean }>;
}

export type ItemSlot = "hair" | "top" | "bottom" | "shoes" | "hat" | "glasses" | "accessory" | "costume";
export type ItemCategory =
  | "tops" | "bottoms" | "shoes" | "hair" | "hats" | "glasses"
  | "accessories" | "costumes" | "limited" | "legendary";

export interface ShopItem {
  id: string;
  name: { ms: string; en: string };
  category: ItemCategory;
  slot: ItemSlot;
  price: number;
  rarity: "common" | "rare" | "epic" | "legendary";
  art: string; // rendering key used by the layered SVG avatar
  color: string;
  available: boolean;
  starter?: boolean; // free for everyone
  unlockAchievement?: string; // earned only through achievements
}

export interface InventoryEntry {
  studentId: string;
  itemId: string;
  acquiredAt: string;
  source: "purchase" | "achievement" | "starter" | "parent";
}

export interface CoinTx {
  id: string;
  studentId: string;
  at: string;
  amount: number; // + earned, - spent
  balance: number;
  kind: "earn" | "spend" | "adjust" | "bonus";
  activity: string;
  key: string | null; // idempotency key
}

export interface XpTx {
  id: string;
  studentId: string;
  at: string;
  amount: number;
  activity: string;
  key: string | null;
}

export interface SessionItem {
  qid: string | null; // bank question id, or null for generated items
  gen?: Question; // generated question (mini games)
  order?: string[]; // shuffled presentation of options/right side
}

export interface SessionAnswer {
  answer: string;
  correct: boolean;
  at: string;
  coins: number;
}

export interface Session {
  id: string;
  studentId: string;
  mode: Mode;
  kind: string; // practice | exam | beat_clock | perfect | ten | mixed | streak | game:<name>
  year: number;
  subject: SubjectId | "all";
  topic: string | null;
  difficulty: number | null;
  items: SessionItem[];
  answers: Record<string, SessionAnswer>;
  startedAt: string;
  lastActivityAt: string;
  finishedAt: string | null;
  timeLimitSec: number | null;
  status: "active" | "finished" | "abandoned";
  run: number;
  bestRun: number;
  coinsEarned: number;
  xpEarned: number;
  score: number | null; // percentage when finished
}

export interface Attempt {
  studentId: string;
  sessionId: string;
  qid: string | null;
  year: number;
  subject: SubjectId;
  topic: string;
  mode: Mode;
  correct: boolean;
  at: string;
}

export interface StudentAchievement {
  studentId: string;
  achievementId: string;
  at: string;
}

export interface QuestClaim {
  studentId: string;
  date: string;
  questId: string;
  at: string;
}

export interface DB {
  version: number;
  secret: string;
  parents: Parent[];
  students: Student[];
  settings: Settings[];
  questions: Question[];
  /** Bumped on every Question Bank change; lets other server instances know to reload questions. */
  questionsRev: number;
  shopItems: ShopItem[];
  inventory: InventoryEntry[];
  coinTx: CoinTx[];
  xpTx: XpTx[];
  sessions: Session[];
  attempts: Attempt[];
  achievements: StudentAchievement[];
  questClaims: QuestClaim[];
  vocab: VocabWord[];
  deletedSeedIds: string[];
  /** Recent parent sign-ups (hashed IP), for rate limiting. */
  signupLog: { ip: string; at: string }[];
  /** One entry per unique browser (anonymous random id from a first-party cookie; no IP stored). */
  visitors: { id: string; at: string }[];
  /** Failed owner-login counter for lockout. */
  adminLogin: { fails: number; lockedUntil: string | null };
  /** Parent password reset links (only hashes) and recent reset requests, for rate limiting (src/lib/server/reset.ts). */
  resetTokens?: import("./server/reset").ResetToken[];
  resetRequests?: import("./server/reset").ResetRequest[];
  /** Private demo link made by the Super Admin (src/lib/server/demo.ts): only a hash of its secret is stored. */
  demo?: { tokenHash: string; createdAt: string } | null;
  /** Parent registration links made by the Super Admin, oldest first. Never deleted. */
  registrationLinks?: RegistrationLink[];
  /** AI question drafts awaiting Super Admin review (src/lib/server/ai.ts). Never served to children. */
  drafts?: import("./server/ai").Draft[];
}

export interface VocabWord {
  year: number;
  en: string;
  ms: string;
  emoji: string;
}
