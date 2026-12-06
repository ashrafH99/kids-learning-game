import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Question, QType, SubjectId, VocabWord } from "../types";
import { SUBJECT_IDS, isSchoolYear, MIN_YEAR, MAX_YEAR } from "../subjects";
import { isTier } from "../tiers";
import { QTYPES, identityText, parseExtra, validateExtra, validateInteractive } from "../qformat";
import { findBadWord, stringsIn } from "../badwords";

/**
 * Seed content lives in /content (NOT in frontend components).
 * content/questions/<subject>.psv — one question per line, pipe separated:
 *   year|topic|subtopic|difficulty(1-3)|type(mcq|tf|fill|match)|question|options|answer|explanation
 *   - mcq options separated by ";" and answer = exact option text
 *   - tf answer = true/false (options empty)
 *   - fill answer = accepted answers separated by "~" (options empty)
 *   - match options = "left=right;left=right;..." (answer empty)
 *   - order options = the items in the correct order (answer empty, or other accepted orders after "~")
 *   - spot options = the parts the child taps; answer = number of the wrong part (0 = first)
 *   - numberline answer = the value; the line itself is in the extra column
 * Bank files add a 10th column (tier) and an optional 11th (extra: JSON with pictures,
 * passage, learning standard, KBAT flag... see src/lib/qformat.ts).
 * Lines starting with # are comments. New files/lines are merged automatically on server start.
 */
const CONTENT_DIR = path.join(process.cwd(), "content");

export function questionId(subject: string, year: number, text: string) {
  return `${subject}-y${year}-` + crypto.createHash("sha1").update(text.trim()).digest("hex").slice(0, 10);
}

export function sampleReference(year: number, topic: string) {
  return `KSSR Tahun ${year} · ${topic} — sampel, rujukan DSKP perlu disahkan guru`;
}

export function parseLine(subject: SubjectId, line: string, source: Question["source"]): Question | string {
  return buildQuestion(subject, line.split("|"), source);
}

/** Validate + build a question from the 9 standard fields (+ optional extra). Returns an error string when invalid. */
export function buildQuestion(subject: SubjectId, rawParts: string[], source: Question["source"], extraRaw?: unknown): Question | string {
  const parts = rawParts.map((p) => (p ?? "").trim());
  if (!SUBJECT_IDS.includes(subject)) return `Invalid subject: ${subject}`;
  if (parts.length < 9) return `Expected 9 columns, got ${parts.length}`;
  const [yearS, topic, subtopic, diffS, typeS, question, optionsS, answerS, explanation] = parts;
  const year = Number(yearS);
  const difficulty = Number(diffS);
  const type = typeS as QType;
  if (!isSchoolYear(year)) return `Invalid year: ${yearS} (must be ${MIN_YEAR}–${MAX_YEAR})`;
  if (![1, 2, 3].includes(difficulty)) return `Invalid difficulty: ${diffS}`;
  if (!(QTYPES as readonly string[]).includes(type)) return `Invalid type: ${typeS}`;
  if (!question) return "Empty question";
  const options = optionsS ? optionsS.split(";").map((o) => o.trim()).filter(Boolean) : [];
  let answer = answerS;
  if (type === "mcq") {
    if (options.length < 2) return "MCQ needs at least 2 options";
    if (!options.includes(answer)) return `Answer "${answer}" is not one of the options`;
  } else if (type === "tf") {
    const a = answer.toLowerCase();
    if (!["true", "false", "betul", "salah"].includes(a)) return "True/false answer must be true or false";
    answer = a === "true" || a === "betul" ? "true" : "false";
  } else if (type === "fill") {
    if (!answer) return "Fill-in answer is empty";
  } else if (type === "match") {
    if (options.length < 2 || options.some((o) => !o.includes("="))) return "Match options must be left=right pairs";
    answer = options.join(";");
  } else if (type === "order") {
    if (options.length && !answer) answer = options.join(";");
    const e = validateInteractive(type, options, answer);
    if (e) return e;
  } else if (type === "spot") {
    const e = validateInteractive(type, options, answer);
    if (e) return e;
  } else if (type === "numberline") {
    if (!answer || !Number.isFinite(Number(answer))) return "Number line answer must be a number";
  }
  const extra = parseExtra(extraRaw);
  if (typeof extra === "string") return extra;
  const xe = validateExtra(type, options, answer, extra);
  if (xe) return xe;
  if (type === "numberline" && !extra?.line) return "Number line question needs a line (extra.line)";
  const bad = findBadWord(topic, subtopic, question, ...options, answer, explanation, ...stringsIn(extra));
  if (bad) return `Unsuitable word "${bad}": questions must not contain rude or bad language`;
  return {
    id: questionId(subject, year, identityText({ type, question, options, extra: extra || undefined }) + "|" + topic),
    year,
    subject,
    topic,
    subtopic,
    difficulty: difficulty as 1 | 2 | 3,
    type,
    lang: subject === "en" ? "en" : "ms",
    question,
    options,
    answer,
    explanation,
    reference: sampleReference(year, topic),
    verified: false,
    enabled: true,
    source,
    updatedAt: new Date().toISOString(),
    ...(extra ? { extra } : {}),
  };
}

/**
 * Built-in questions: content/questions/bank/<subject>.psv, built by scripts/qbank/generate.mjs
 * (500 per subject per school year, spread evenly over the topics, with a 10th column giving
 * the tier: normal | premium | pro). The bank files already include the original hand-written
 * questions; content/questions/<subject>.psv is read only for a subject with no bank file.
 * db.ts adds them to a bank only while that bank still has room (see syncSeeds).
 */
let seedCache: Question[] | null = null;
export function loadSeedQuestions(): Question[] {
  if (!seedCache) {
    const out: Question[] = [];
    const read = (file: string, subject: SubjectId, withTier: boolean) => {
      const name = path.relative(CONTENT_DIR, file);
      fs.readFileSync(file, "utf8").split(/\r?\n/).forEach((line, i) => {
        if (!line.trim() || line.trim().startsWith("#")) return;
        const parts = line.split("|");
        const q = buildQuestion(subject, parts.slice(0, 9), "seed", withTier ? parts.slice(10).join("|").trim() : undefined);
        if (typeof q === "string") return console.warn(`[content] ${name}:${i + 1} skipped — ${q}`);
        const tier = withTier ? parts[9]?.trim() : "normal";
        if (!isTier(tier)) return console.warn(`[content] ${name}:${i + 1} skipped — invalid tier "${parts[9]}"`);
        out.push({ ...q, tier });
      });
    };
    for (const subject of SUBJECT_IDS) {
      const bank = path.join(CONTENT_DIR, "questions", "bank", `${subject}.psv`);
      const hand = path.join(CONTENT_DIR, "questions", `${subject}.psv`);
      if (fs.existsSync(bank)) read(bank, subject, true);
      else if (fs.existsSync(hand)) read(hand, subject, false);
    }
    seedCache = out;
  }
  return seedCache.map((q) => ({ ...q }));
}

/**
 * Fingerprint of a built-in question version. content/questions/bank/shipped.txt lists the
 * fingerprint of every version ever shipped, so a question still carrying one of them was
 * never edited by the Super Admin and may be replaced or retired when the bank changes.
 * Must match shippedKey() in scripts/qbank/generate.mjs.
 */
export function shippedKey(q: Question): string {
  const answer = q.type === "match" ? q.options.join(";") : q.answer;
  const parts = [q.id, q.tier || "normal", q.topic, q.subtopic || q.topic, q.type, q.question, q.options.join(";"), answer, q.explanation || ""];
  // Questions with pictures etc. include them, so a changed picture counts as a new version.
  // Questions without extra keep their earlier fingerprints.
  if (q.extra && Object.keys(q.extra).length) parts.push(JSON.stringify(q.extra));
  return crypto.createHash("sha1").update(parts.map((x) => String(x ?? "").trim()).join("|")).digest("hex").slice(0, 16);
}

let shippedCache: Set<string> | null = null;
export function loadShipped(): Set<string> {
  if (!shippedCache) {
    const f = path.join(CONTENT_DIR, "questions", "bank", "shipped.txt");
    shippedCache = new Set(fs.existsSync(f) ? fs.readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean) : []);
  }
  return shippedCache;
}

export function loadVocab(): VocabWord[] {
  const f = path.join(CONTENT_DIR, "vocab.json");
  if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f, "utf8"));
}
