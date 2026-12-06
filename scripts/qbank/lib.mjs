// Shared helpers for the Question Bank generator (see scripts/qbank/generate.mjs).
import { validateExtra, validateInteractive, identityText, extraCell } from "../../src/lib/qformat.ts";
import { CORRECTIONS } from "./corrections.mjs";
// Every question is validated here exactly like the server validates content
// (src/lib/server/content.ts buildQuestion), so a bad question can never be written.

/** Deterministic random numbers, so the bank is identical every time it is generated. */
export function rng(seed) {
  let a = 0;
  for (const c of String(seed)) a = (Math.imul(a ^ c.charCodeAt(0), 2654435761) + 1) >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** n distinct items from arr, none equal to any of `not`. */
export function distinct(r, arr, n, not = []) {
  const out = [], seen = new Set(not.map(String));
  for (const x of shuffle(r, arr)) { if (out.length >= n) break; if (!seen.has(String(x))) { seen.add(String(x)); out.push(x); } }
  return out;
}
export const fmt = (n) => n.toLocaleString("en-US").replace(/,/g, " "); // 12 345 (Malaysian textbook style)
export const rm = (sen) => { const w = Math.floor(sen / 100), c = sen % 100; return `RM${fmt(w)}${c ? "." + String(c).padStart(2, "0") : ""}`; };

/**
 * Collects questions for one subject, one school year. `add` checks the question,
 * refuses duplicates (same text in the same bank) and records the topic for balancing.
 */
// Every child's name used by the generators, masked out when comparing questions.
const NAMES = ["Ali", "Aina", "Mei Ling", "Kumar", "Siti", "Ah Kow", "Devi", "Farid", "Nurul", "Jason", "Priya", "Hakim", "Daniel", "Arif", "Wei Jie", "Hafiz", "Jessica", "Rajesh", "Farah", "Amir", "Li Ying", "Ravi", "Aisyah", "Sofia", "Aiman", "Mei", "Zaid", "Sara", "Ahmad", "Aminah", "Raju", "Ah Chong", "Siva", "Lim", "Muthu", "Hana", "Irfan", "Zara", "Adam", "Iman", "Wani"];
const NAME_RE = new RegExp(`\\b(${[...NAMES].sort((a, b) => b.length - a.length).join("|")})\\b`, "g");
// First linking word of a statement: "Ibu negeri Kedah ialah …" → stem "ibu negeri kedah ialah".
const STEM_RE = /^(.*?\b(ialah|adalah|bermaksud|melambangkan|menunjukkan nilai|petanda|dengan cara|menggunakan|terletak di|diturunkan kepada|dihidangkan semasa|disambut oleh|bergelar|is|are|means|comes after|comes before)\b)/;
export function sceneKeys(q) {
  const x = q.extra || {};
  if (["order", "spot", "match", "numberline"].includes(q.type) || x.visual || x.passage || x.opt || x.image || x.matchVis || x.line) return [];
  const t = q.question.replace(/\b(a\.s|s\.a\.w|S\.A\.W|r\.a|s\.w\.t)\./g, (m) => m.replace(/\./g, "")).replace(/\b(saw|swt|as)\b/gi, (m) => m.toLowerCase()).replace(NAME_RE, "{n}").replace(/\s+/g, " ").trim().toLowerCase();
  const keys = ["scene:" + t];
  const first = t.match(/^(.+?[.!?])\s+\S/);
  if (first && first[1].length >= 20 && !first[1].endsWith("?")) keys.push("scene1:" + first[1]);
  if (q.type === "tf") { const m = t.match(STEM_RE); if (m && m[1].length >= 12) keys.push("stem:" + m[1]); }
  return keys;
}

export class Bank {
  constructor(subject, year) { this.subject = subject; this.year = year; this.items = []; this.seen = new Set(); this.rejected = 0; }
  key(text) { return text.trim().toLowerCase().replace(/\s+/g, " "); }
  has(text) { return this.seen.has(this.key(text)); }
  add(q) {
    // "Nabi Musa a.s.." / "s.a.w.." → one full stop (an ellipsis "..." is left alone).
    const dots = (t) => String(t ?? "").replace(/([A-Za-z])\.\.(?!\.)/g, "$1.");
    q = { ...q, question: dots(q.question), explanation: dots(q.explanation), options: q.options.map(dots), answer: q.type === "mcq" || q.type === "order" ? q.answer.split("~").map((a) => a.split(";").map(dots).join(";")).join("~") : q.answer };
    if (q.extra && !Object.keys(q.extra).length) delete q.extra;
    const err = validate(q);
    if (err) throw new Error(`[${this.subject} Y${this.year}] ${err}: ${q.question}`);
    const k = this.key(identityText(q));
    if (this.seen.has(k)) { this.rejected++; return false; }
    // No repeats in disguise: the same scenario with another child's name, the same situation
    // asked again in another form, or the same true/false stem with a different claim.
    const scenes = sceneKeys(q);
    if (scenes.some((x) => this.seen.has(x))) { this.rejected++; return false; }
    this.seen.add(k);
    scenes.forEach((x) => this.seen.add(x));
    this.items.push({ difficulty: 1, subtopic: "", explanation: "", ...q });
    return true;
  }
  /** extra.opt (pictures per option) may be given as a function of the option text. */
  mcq(topic, subtopic, difficulty, question, answer, wrong, explanation, extra) {
    const opts = [String(answer), ...wrong.map(String)];
    if (new Set(opts.map((o) => o.trim().toLowerCase())).size !== opts.length) throw new Error(`[${this.subject} Y${this.year}] duplicate option: ${question} → ${opts.join(" / ")}`);
    if (extra && typeof extra.opt === "function") extra = { ...extra, opt: opts.map(extra.opt) };
    return this.add({ topic, subtopic, difficulty, type: "mcq", question, options: opts, answer: String(answer), explanation, extra });
  }
  tf(topic, subtopic, difficulty, question, truth, explanation, extra) {
    // The explanation always starts with the verdict, so a false statement is never left looking like a fact.
    const [yes, no] = this.subject === "en" ? ["True", "False"] : ["Betul", "Salah"];
    let ex = String(explanation || "").trim();
    // A bare "Salah." / "Pernyataan ini salah." teaches nothing: use the written correction.
    if (!truth && /^(Salah\.|Pernyataan ini salah\.|False\.|This statement is false\.)?$/.test(ex)) {
      if (!CORRECTIONS[question]) throw new Error(`[${this.subject} Y${this.year}] false statement with no correction (add it to corrections.mjs): ${question}`);
      ex = CORRECTIONS[question];
    }
    const verdict = truth ? yes : no;
    const full = new RegExp(`^(${yes}|${no})[.!:]`).test(ex) ? ex : `${verdict}.${ex ? " " + ex : ""}`;
    return this.add({ topic, subtopic, difficulty, type: "tf", question, options: [], answer: truth ? "true" : "false", explanation: full, extra });
  }
  fill(topic, subtopic, difficulty, question, answers, explanation, extra) {
    const a = [...new Set((Array.isArray(answers) ? answers : [answers]).map(String))];
    return this.add({ topic, subtopic, difficulty, type: "fill", question, options: [], answer: a.join("~"), explanation, extra });
  }
  match(topic, subtopic, difficulty, question, pairs, explanation, extra) {
    return this.add({ topic, subtopic, difficulty, type: "match", question, options: pairs.map(([l, r]) => `${l}=${r}`), answer: "", explanation, extra });
  }
  /** Items given in the correct order; `alts` are other orders that are also correct. */
  order(topic, subtopic, difficulty, question, items, explanation, extra, alts = []) {
    return this.add({ topic, subtopic, difficulty, type: "order", question, options: items.map(String), answer: [items.join(";"), ...alts.map((a) => a.join(";"))].join("~"), explanation, extra });
  }
  /** Parts of a sentence/working; `wrong` is the index of the part that is wrong. */
  spot(topic, subtopic, difficulty, question, parts, wrong, explanation, extra) {
    return this.add({ topic, subtopic, difficulty, type: "spot", question, options: parts.map(String), answer: String(wrong), explanation, extra });
  }
  numberline(topic, subtopic, difficulty, question, value, line, explanation, extra = {}) {
    return this.add({ topic, subtopic, difficulty, type: "numberline", question, options: [], answer: String(value), explanation, extra: { ...extra, line } });
  }
}

const BAD = /[|\n\r]/;
export function validate(q) {
  for (const k of ["topic", "subtopic", "question", "answer", "explanation"]) if (BAD.test(q[k] || "")) return `"|" or newline in ${k}`;
  if (!q.question?.trim()) return "empty question";
  if (!q.topic?.trim()) return "empty topic";
  if (![1, 2, 3].includes(q.difficulty ?? 1)) return "bad difficulty";
  if (q.type === "mcq") {
    if (q.options.length < 2) return "mcq needs 2+ options";
    if (q.options.some((o) => !o.trim() || /[;|]/.test(o))) return "bad option text";
    if (!q.options.includes(q.answer)) return "answer not in options";
  } else if (q.type === "tf") {
    if (!["true", "false"].includes(q.answer)) return "tf answer";
  } else if (q.type === "fill") {
    if (!q.answer.trim() || /[;|]/.test(q.answer)) return "fill answer";
  } else if (q.type === "match") {
    if (q.options.length < 2 || q.options.some((o) => (o.match(/=/g) || []).length !== 1 || /[;|]/.test(o))) return "match pairs";
    const L = q.options.map((o) => o.split("=")[0].trim()), R = q.options.map((o) => o.split("=")[1].trim());
    if (new Set(L).size !== L.length || new Set(R).size !== R.length) return "match items must be unique";
  } else if (q.type === "order" || q.type === "spot") {
    if (q.options.some((o) => !o.trim() || o !== o.trim() || /[;|]/.test(o))) return "bad item text";
    const e = validateInteractive(q.type, q.options, q.answer);
    if (e) return e;
  } else if (q.type === "numberline") {
    if (!Number.isFinite(Number(q.answer))) return "numberline answer";
  } else return "bad type";
  const xe = validateExtra(q.type, q.options, q.answer, q.extra);
  if (xe) return "extra: " + xe;
  if (q.type === "numberline" && !q.extra?.line) return "numberline needs a line";
  if (q.extra?.passage && /[|]/.test(q.extra.passage.text)) return "| in passage";
  return null;
}

/** Round-robin over topics (easiest first within each topic) so every tier covers every topic. */
export function balance(items, r) {
  const byTopic = new Map();
  for (const q of shuffle(r, items)) { const k = q.topic + "/" + q.subtopic; if (!byTopic.has(k)) byTopic.set(k, []); byTopic.get(k).push(q); }
  const lists = [...byTopic.values()].map((l) => l.sort((a, b) => a.difficulty - b.difficulty));
  const out = [];
  for (let i = 0; out.length < items.length; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

export function toLine(year, q, tier) {
  const cells = [year, q.topic, q.subtopic || q.topic, q.difficulty, q.type, q.question, q.options.join(";"), q.answer, q.explanation || "", tier];
  if (q.extra && Object.keys(q.extra).length) cells.push(extraCell(q.extra));
  return cells.join("|");
}

/**
 * Question generator for a table of facts [a, b] (e.g. [state, capital]).
 * Asks it four ways: a → b (MCQ), b → a (MCQ, only when b belongs to one row),
 * a true statement and a false statement. Wrong options always come from other rows
 * whose answer is different, so there is exactly one correct option.
 *   q(a) question for b · rq(b) question for a · st(a, b) statement · why(a, b) explanation
 */
export function facts(B, r, topic, sub, d, rows, { q, rq, st, why }) {
  return () => {
    const [a, b] = pick(r, rows), form = int(r, 0, 3);
    const mine = new Set(rows.filter((x) => x[0] === a).map((x) => x[1]));
    const otherB = [...new Set(rows.filter((x) => !mine.has(x[1])).map((x) => x[1]))];
    const ex = why(a, b);
    if (form === 0 && q) return otherB.length && B.mcq(topic, sub, d, q(a), b, distinct(r, otherB, 3), ex);
    if (form === 1 && rq && rows.filter((x) => x[1] === b).length === 1) {
      const theirs = new Set(rows.filter((x) => x[1] === b).map((x) => x[0]));
      const otherA = [...new Set(rows.filter((x) => !theirs.has(x[0])).map((x) => x[0]))];
      return B.mcq(topic, sub, d + (d < 3 ? 1 : 0), rq(b), a, distinct(r, otherA, 3), ex);
    }
    if (!st) return;
    if (form === 2 || !otherB.length) return B.tf(topic, sub, d, st(a, b), true, ex);
    return B.tf(topic, sub, d, st(a, pick(r, otherB)), false, ex);
  };
}

/**
 * Runs every generator until it stops producing new questions (or reaches `perGen`),
 * so each topic contributes its whole pool of distinct questions. generate.mjs then
 * picks an even number per topic from these candidates.
 */
export function run(B, gens, perGen = 400) {
  for (const [, fn] of gens) {
    let made = 0, misses = 0;
    while (made < perGen && misses < 300) {
      const before = B.items.length;
      try { fn(); } catch (e) { if (!/duplicate option/.test(e.message)) throw e; }
      if (B.items.length > before) { made++; misses = 0; } else misses++;
    }
  }
}
