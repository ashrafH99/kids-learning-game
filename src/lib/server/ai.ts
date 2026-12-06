import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { DB, Question, SubjectId, Tier } from "../types";
import { SUBJECTS, SUBJECT_IDS, isSchoolYear } from "../subjects";
import { FORMATS, QTYPES, identityText, parseExtra, type QExtra } from "../qformat";
import { HttpError } from "./auth";
import { BAD_LANGUAGE_MESSAGE, findBadWord } from "../badwords";
import { newId } from "./db";
import { buildQuestion } from "./content";
import { bank, isTier } from "./family";
import * as QB from "./questionBank";

/**
 * AI QUESTION DRAFTS (Super Admin only)
 * The Super Admin asks Claude for KSSR-style questions. Claude's answers are stored as DRAFTS
 * in db.drafts and are NEVER shown to children: each draft is checked by the same rules as
 * every other question (buildQuestion + picture/answer checks + duplicate check) and must be
 * approved by the Super Admin, who can edit, reject or regenerate it first. Approving one
 * adds it to the Question Bank through createBankQuestion (tier limits apply).
 *
 * Needs ANTHROPIC_API_KEY (server-only environment variable, e.g. Vercel → Settings →
 * Environment Variables). It is read only here, on the server, and never sent to the browser.
 */
export const AI_MODEL = process.env.EDUQUEST_AI_MODEL || "claude-opus-5-5";
const MAX_DRAFTS = 400;
const MAX_PER_REQUEST = 10;

export type DraftParams = { subject: SubjectId; year: number; topic: string; std: string; difficulty: 1 | 2 | 3; format: string; tier: Tier; count: number; note?: string };
export type Draft = {
  id: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
  params: DraftParams;
  model: string;
  tier: Tier;
  q: { topic: string; subtopic: string; difficulty: 1 | 2 | 3; type: string; question: string; options: string[]; answer: string; explanation: string; extra?: QExtra };
  /** Problems found by the checks; a draft with problems cannot be approved until fixed. */
  issues: string[];
  questionId?: string;
  reason?: string;
};

export function aiStatus() {
  const configured = !!process.env.ANTHROPIC_API_KEY;
  return {
    configured, model: AI_MODEL, formats: FORMATS, types: QTYPES,
    help: configured ? undefined : "AI generation needs an Anthropic API key. In Vercel → your project → Settings → Environment Variables, add ANTHROPIC_API_KEY (from console.anthropic.com → API Keys) for Production, then redeploy. The key stays on the server.",
  };
}

const drafts = (db: DB): Draft[] => ((db as any).drafts ??= []);

export function listDrafts(db: DB, status: string) {
  const list = drafts(db).filter((d) => status === "all" || d.status === status);
  return { drafts: [...list].reverse(), counts: { pending: drafts(db).filter((d) => d.status === "pending").length, approved: drafts(db).filter((d) => d.status === "approved").length, rejected: drafts(db).filter((d) => d.status === "rejected").length }, ai: aiStatus() };
}

function parseParams(b: any): DraftParams {
  const subject = String(b?.subject || "") as SubjectId;
  if (!SUBJECT_IDS.includes(subject)) throw new HttpError(400, "Choose a subject");
  const year = Number(b?.year);
  if (!isSchoolYear(year)) throw new HttpError(400, "Choose a school year (1–6)");
  const topic = String(b?.topic || "").trim().slice(0, 80);
  if (topic.length < 2) throw new HttpError(400, "Enter a topic");
  const std = String(b?.std || "").trim().slice(0, 200);
  const difficulty = Number(b?.difficulty || 2);
  if (![1, 2, 3].includes(difficulty)) throw new HttpError(400, "Difficulty must be 1, 2 or 3");
  const format = String(b?.format || "auto");
  if (format !== "auto" && !(format in FORMATS)) throw new HttpError(400, "Unknown question format");
  const tier = b?.tier ?? "normal";
  if (!isTier(tier)) throw new HttpError(400, "Tier must be normal, premium or pro");
  const count = Math.max(1, Math.min(MAX_PER_REQUEST, Math.floor(Number(b?.count || 5))));
  const note = b?.note ? String(b.note).trim().slice(0, 300) : undefined;
  if (findBadWord(topic, std, note)) throw new HttpError(400, BAD_LANGUAGE_MESSAGE, "bad_language");
  return { subject, year, topic, std, difficulty: difficulty as 1 | 2 | 3, format, tier, count, note };
}

// ------------------------------------------------------------------ prompt
const FORMAT_GUIDE: Record<string, string> = {
  image_mcq: 'type "mcq" with a picture on each option (extra.opt = one {"k":"pic","e":"<emoji>"} per option, same order) or one picture for the question (extra.visual).',
  count_select: 'type "mcq" or "fill" with extra.visual {"k":"count",...} and extra.check "count"; the number of objects drawn MUST equal the answer.',
  visual_tf: 'type "tf" with a picture in extra.visual that the statement is about.',
  drag_order: 'type "order": options are the items IN THE CORRECT ORDER (the app shuffles them); answer "". extra.join " → ".',
  sentence_order: 'type "order": options are the words of one sentence in the correct order; answer ""; extra.join " ".',
  number_order: 'type "order": options are numbers in the correct order (state ascending or descending in the question); answer ""; extra.join ", ".',
  missing_number: 'type "fill" or "mcq" with extra.visual {"k":"seq","items":[...]} using "?" for the missing item.',
  visual_pattern: 'type "mcq" with extra.visual {"k":"seq","items":[emojis or numbers..., "?"]}.',
  match_pictures: 'type "match" with options "word=meaning" pairs and extra.matchVis = one {"k":"pic","e":"<emoji>"} per pair (picture of the left item).',
  match_qa: 'type "match": options are 3–5 "question=answer" pairs; answer "".',
  fraction_match: 'type "match" pairing equivalent fractions (e.g. "1/2=2/4"), or "mcq" with extra.visual {"k":"fraction",...} and extra.check "fraction".',
  number_line: 'type "numberline": answer is the number; extra.line {"min","max","step"} with at most 40 steps and the answer on a step.',
  passage: 'type "mcq" with extra.passage {"title","text"} (40–120 words, original text) and a question answered from the passage.',
  spot_mistake: 'type "spot": options are 3–6 parts (words, steps or working lines) of which exactly one is wrong; answer is the 0-based index of the wrong part.',
  label_diagram: 'type "match" (label=part pairs, e.g. "A=akar") or "mcq" asking for one label, with extra.visual {"k":"diagram","name":...}.',
};

const VISUALS = `Pictures are drawn by the app from a JSON spec in extra.visual (never image URLs). Kinds:
- count: {"k":"count","items":[{"e":"🍎","n":5}]} (1–4 groups, n 0–40, total ≤ 60)
- add: {"k":"add","a":4,"b":3,"e":"⭐","op":"+"} (a,b 0–30; op "+" or "-")
- groups: {"k":"groups","g":3,"n":4,"e":"🍬"} (g groups of n)
- share: {"k":"share","total":12,"g":3,"e":"🍪"}
- fraction: {"k":"fraction","shape":"circle|rect|bar","parts":4,"shaded":1}
- fracset: {"k":"fracset","e":"🍎","n":8,"marked":3}
- clock: {"k":"clock","h":3,"m":30} (h 0–23), add "digital":true for a digital clock
- money: {"k":"money","items":[100,50,20]} (Malaysian sen values: 5,10,20,50,100,500,1000,2000,5000,10000)
- ruler: {"k":"ruler","len":7.5} · scale: {"k":"scale","max":5,"value":2.5,"unit":"kg","minor":0.5} · jug: {"k":"jug","max":1000,"value":600,"unit":"ml","minor":100}
- bars: {"k":"bars","labels":["Isnin","Selasa"],"values":[4,6],"title":"..."} · picto: {"k":"picto","labels":[...],"values":[...],"e":"🍎","per":2}
- seq: {"k":"seq","items":["2","4","?","8"]} · place: {"k":"place","h":3,"t":4,"o":5} · hgrid: {"k":"hgrid","shaded":35}
- grid: {"k":"grid","w":6,"h":4,"cells":[[0,0],[1,0]]} · cubes: {"k":"cubes","l":3,"w":2,"h":2} · coord: {"k":"coord","size":6,"points":[{"x":2,"y":3,"label":"A"}]}
- shape: {"k":"shape","shape":"segi tiga"} · shapes: {"k":"shapes","list":["kubus","sfera"]}
- diagram: {"k":"diagram","name":"plant|insect|fish|circuit|watercycle|tooth"} with parts A–D: plant=akar,batang,daun,bunga; insect=kepala,toraks,abdomen,sesungut; fish=insang,sirip,ekor,sisik; circuit=bateri,mentol,suis,wayar ("on":true|false = switch closed/open); watercycle=penyejatan,kondensasi (awan),kerpasan (hujan),air laut; tooth=enamel,dentin,pulpa,gusi
- pic: {"k":"pic","e":"🐱","n":1,"caption":"..."} · pics: {"k":"pics","list":[{"e":"🐱","label":"..."}]} · table: {"k":"table","head":["Item","Harga"],"rows":[["Pen","RM2"]]}
When the answer is read from the picture, add extra.check: count, add, groups, share, fracset, fraction, money, clock, scale, jug, ruler, place, cubes, hgrid or grid-area. The app re-checks that the picture matches the answer and rejects the question otherwise.`;

function systemPrompt() {
  return `You write questions for EduQuest Malaysia, a learning game for Malaysian primary school children (KSSR, Year 1–6).
Rules:
- Follow the KSSR (Kurikulum Standard Sekolah Rendah, Semakan) content and learning standards for the given year and subject. Describe the learning standard in words in "std"; never invent DSKP code numbers.
- Never call a question an official UASA, UPSR or exam question.
- Never use rude, insulting or bad language in any language (for example "bodoh", "bangang", "stupid", "idiot"), not even as a wrong option, an antonym or the meaning of an idiom. Leave such words out and choose a different item.
- Language: English for English (EN). Bahasa Melayu for every other subject (BM, Matematik, Sains, Sejarah, Pendidikan Islam, Pendidikan Moral). Simple, correct, age-appropriate wording for the year.
- Malaysian context: Malaysian names from different communities, RM and sen, metric units, local food, places and festivals. Never use copyrighted characters, brands, celebrities or real children.
- Pendidikan Islam must follow mainstream Ahli Sunnah wal Jamaah teaching as taught in Malaysian schools; if unsure of a fact, do not write that question.
- Each question must have exactly one correct answer, and a short explanation a child can understand (why it is correct).
- Difficulty: 1 = recall, 2 = understanding/application, 3 = KBAT (higher-order thinking: analyse, evaluate, solve a new problem). Set "kbat": true only for genuine KBAT questions.
- Never use the characters "|" or ";" anywhere in question text, options, answers or explanations.
Question types and their fields:
- mcq: "options" 4 distinct choices; "answer" is the exact text of the correct option.
- tf: "options" []; "answer" "true" or "false".
- fill: "options" []; "answer" the expected answer (accepted alternatives joined by "~", e.g. "7~tujuh").
- match: "options" 3–5 "left=right" pairs (each side unique); "answer" "".
- order: "options" the 3–6 items in the correct order; "answer" "".
- spot: "options" 3–6 parts with exactly one wrong; "answer" the 0-based index of the wrong part (e.g. "2").
- numberline: "options" []; "answer" a number; extra.line {"min","max","step"} required.
"extra_json" is a JSON object as a string (or "" for none) with any of: visual, opt, matchVis, passage, line, join, check. Only add pictures that help the child; for Mathematics prefer a picture whenever the year is 1–4.
${VISUALS}`;
}

function userPrompt(p: DraftParams, existing: string[], replacing?: Draft["q"], reviewerNote?: string) {
  const s = SUBJECTS[p.subject];
  const fmt = p.format === "auto" ? "Mix suitable formats (picture questions, ordering, matching, spot the mistake, passages...) where they fit the topic." : `Format: ${FORMATS[p.format]}. Use ${FORMAT_GUIDE[p.format]}`;
  return [
    replacing ? `Write 1 new question to REPLACE this rejected draft: ${JSON.stringify({ question: replacing.question, options: replacing.options, answer: replacing.answer })}${reviewerNote ? `\nReviewer's note: ${reviewerNote}` : ""}` : `Write ${p.count} different questions.`,
    `Subject: ${s.en} (${s.ms}). School year: Year ${p.year} (Tahun ${p.year}). Topic: ${p.topic}.`,
    p.std ? `Learning standard: ${p.std}` : "Learning standard: choose the matching KSSR learning standard for this topic and year.",
    `Difficulty: ${p.difficulty}.`,
    fmt,
    p.note ? `Extra instructions from the Super Admin: ${p.note}` : "",
    existing.length ? `These questions already exist in this bank. Do not repeat them or write near-copies:\n- ${existing.join("\n- ")}` : "",
  ].filter(Boolean).join("\n");
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["topic", "subtopic", "difficulty", "type", "question", "options", "answer", "explanation", "kbat", "std", "extra_json"],
        properties: {
          topic: { type: "string" }, subtopic: { type: "string" },
          difficulty: { type: "integer", enum: [1, 2, 3] },
          type: { type: "string", enum: [...QTYPES] },
          question: { type: "string" }, options: { type: "array", items: { type: "string" } },
          answer: { type: "string" }, explanation: { type: "string" },
          kbat: { type: "boolean" }, std: { type: "string" }, extra_json: { type: "string" },
        },
      },
    },
  },
} as const;

type RawQ = { topic: string; subtopic: string; difficulty: number; type: string; question: string; options: string[]; answer: string; explanation: string; kbat: boolean; std: string; extra_json: string };

/** Calls Claude. Runs OUTSIDE the store lock (it can take a minute). */
async function callModel(p: DraftParams, existing: string[], replacing?: Draft["q"], reviewerNote?: string): Promise<RawQ[]> {
  if (!process.env.ANTHROPIC_API_KEY) throw new HttpError(503, aiStatus().help!, "ai_not_configured");
  // The SDK reads ANTHROPIC_API_KEY (and ANTHROPIC_BASE_URL when set) from the environment.
  const client = new Anthropic({ timeout: 280_000, maxRetries: 2 });
  let msg: Anthropic.Message;
  try {
    msg = await client.messages.stream({
      model: AI_MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      output_config: { format: { type: "json_schema", schema: SCHEMA as any } },
      system: systemPrompt(),
      messages: [{ role: "user", content: userPrompt(p, existing, replacing, reviewerNote) }],
    }).finalMessage();
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new HttpError(502, "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY in Vercel → Settings → Environment Variables, then redeploy.", "ai_auth");
    if (e instanceof Anthropic.PermissionDeniedError) throw new HttpError(502, `The Anthropic API key cannot use ${AI_MODEL}. Check the key's workspace and model access in console.anthropic.com.`, "ai_permission");
    if (e instanceof Anthropic.RateLimitError) throw new HttpError(429, "The AI service is busy (rate limit). Try again in a minute.", "ai_rate_limit");
    if (e instanceof Anthropic.APIError) throw new HttpError(502, `The AI service returned an error (${e.status ?? "network"}). Try again.`, "ai_error");
    throw e;
  }
  if (msg.stop_reason === "refusal") throw new HttpError(422, "The AI declined to write these questions. Try a different topic or wording.", "ai_refusal");
  if (msg.stop_reason === "max_tokens") throw new HttpError(502, "The AI answer was cut off. Ask for fewer questions at a time.", "ai_truncated");
  const text = msg.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");
  let data: { questions?: RawQ[] };
  try { data = JSON.parse(text); } catch { throw new HttpError(502, "The AI answer could not be read. Try again.", "ai_bad_output"); }
  if (!Array.isArray(data.questions) || !data.questions.length) throw new HttpError(502, "The AI returned no questions. Try again.", "ai_bad_output");
  return data.questions.slice(0, replacing ? 1 : p.count);
}

/** Turn one AI question into draft content (pictures, std, KBAT and format go into extra). */
function toDraftQ(p: DraftParams, r: RawQ): { q: Draft["q"]; issues: string[] } {
  const issues: string[] = [];
  let extra: QExtra | undefined;
  if (r.extra_json && r.extra_json.trim()) {
    const parsed = parseExtra(r.extra_json);
    if (typeof parsed === "string") issues.push(`Picture/extra data: ${parsed}`);
    else extra = parsed;
  }
  extra = { ...(extra || {}) };
  if (r.std?.trim()) extra.std = r.std.trim().slice(0, 200);
  if (r.kbat) extra.kbat = true;
  if (p.format !== "auto") extra.format = p.format;
  const difficulty = ([1, 2, 3].includes(r.difficulty) ? r.difficulty : p.difficulty) as 1 | 2 | 3;
  const clean = (s: unknown, n: number) => String(s ?? "").replace(/[|\r\n]+/g, " ").trim().slice(0, n);
  return {
    q: {
      topic: clean(r.topic, 80) || p.topic, subtopic: clean(r.subtopic, 80) || p.topic, difficulty, type: String(r.type),
      question: clean(r.question, 600), options: (Array.isArray(r.options) ? r.options : []).map((o) => clean(o, 200)).filter(Boolean),
      answer: clean(r.answer, 200), explanation: clean(r.explanation, 600), extra: Object.keys(extra).length ? extra : undefined,
    },
    issues,
  };
}

/** Same checks as every other question, plus duplicates against the bank and other pending drafts. */
function check(db: DB, p: DraftParams, q: Draft["q"], selfId?: string): string[] {
  const issues: string[] = [];
  if (q.options.some((o) => o.includes(";"))) issues.push('An option contains ";"');
  const built = buildQuestion(p.subject, [String(p.year), q.topic, q.subtopic, String(q.difficulty), q.type, q.question, q.options.join(";"), q.answer, q.explanation], "custom", q.extra);
  if (typeof built === "string") { issues.push(built); return issues; }
  if (/\b(UASA|UPSR)\b/i.test(JSON.stringify(q))) issues.push("Mentions UASA/UPSR: questions must not be labelled as official exam questions");
  const text = identityText(built).toLowerCase();
  if (bank(db, p.subject, p.year).some((x) => identityText(x).toLowerCase() === text)) issues.push("Duplicate: this question is already in the bank");
  if (drafts(db).some((d) => d.id !== selfId && d.status === "pending" && d.params.subject === p.subject && d.params.year === p.year && draftIdentity(d) === text)) issues.push("Duplicate of another pending draft");
  return issues;
}
function draftIdentity(d: Draft) {
  const b = buildQuestion(d.params.subject, [String(d.params.year), d.q.topic, d.q.subtopic, String(d.q.difficulty), d.q.type, d.q.question, d.q.options.join(";"), d.q.answer, d.q.explanation], "custom", d.q.extra);
  return typeof b === "string" ? "" : identityText(b).toLowerCase();
}

function existingTexts(db: DB, p: DraftParams): string[] {
  const t = p.topic.toLowerCase();
  const qs = bank(db, p.subject, p.year);
  const same = qs.filter((q) => (q.topic + " " + q.subtopic).toLowerCase().includes(t));
  return [...same, ...drafts(db).filter((d) => d.status === "pending" && d.params.subject === p.subject && d.params.year === p.year).map((d) => d.q as unknown as Question)]
    .slice(-60).map((q) => q.question.slice(0, 160));
}

function prune(db: DB) {
  const list = drafts(db);
  if (list.length <= MAX_DRAFTS) return;
  const drop = new Set(list.filter((d) => d.status !== "pending").slice(0, list.length - MAX_DRAFTS).map((d) => d.id));
  (db as any).drafts = list.filter((d) => !drop.has(d.id));
}

/** Read what the model needs from the store (inside the lock). */
export function generationContext(db: DB, body: any) {
  const p = parseParams(body);
  return { p, existing: existingTexts(db, p) };
}

/** Network step: ask Claude (outside the lock). */
export async function generate(p: DraftParams, existing: string[]) {
  return callModel(p, existing);
}

/** Save the AI questions as pending drafts (inside the lock). */
export function saveDrafts(db: DB, p: DraftParams, raw: RawQ[]) {
  const now = new Date().toISOString();
  const made: Draft[] = [];
  for (const r of raw) {
    const { q, issues } = toDraftQ(p, r);
    const d: Draft = { id: newId("d_"), status: "pending", createdAt: now, updatedAt: now, params: p, model: AI_MODEL, tier: p.tier, q, issues: [] };
    d.issues = [...issues, ...check(db, p, q, d.id)];
    drafts(db).push(d);
    made.push(d);
  }
  prune(db);
  return { drafts: made, ok: made.filter((d) => !d.issues.length).length };
}

function findDraft(db: DB, id: string) {
  const d = drafts(db).find((x) => x.id === id);
  if (!d) throw new HttpError(404, "Draft not found");
  return d;
}

export function regenerationContext(db: DB, id: string) {
  const d = findDraft(db, id);
  if (d.status === "approved") throw new HttpError(409, "This draft is already in the Question Bank");
  return { d: { ...d }, existing: existingTexts(db, d.params) };
}
export async function regenerate(d: Draft, existing: string[]) {
  return callModel({ ...d.params, count: 1 }, existing, d.q, d.reason);
}
export function replaceDraft(db: DB, id: string, raw: RawQ[]) {
  const d = findDraft(db, id);
  const { q, issues } = toDraftQ(d.params, raw[0]);
  d.q = q; d.status = "pending"; d.reason = undefined; d.updatedAt = new Date().toISOString();
  d.issues = [...issues, ...check(db, d.params, q, d.id)];
  return d;
}

/** The Super Admin edits a draft; it is checked again. */
export function editDraft(db: DB, id: string, b: any) {
  const d = findDraft(db, id);
  if (d.status === "approved") throw new HttpError(409, "This draft is already in the Question Bank: edit it there");
  const q = { ...d.q };
  for (const k of ["topic", "subtopic", "type", "question", "answer", "explanation"] as const) if (typeof b[k] === "string") q[k] = b[k].replace(/[|\r\n]+/g, " ").trim();
  if (b.difficulty !== undefined) q.difficulty = Number(b.difficulty) as 1 | 2 | 3;
  if (b.options !== undefined) q.options = (Array.isArray(b.options) ? b.options : String(b.options).split(";")).map((o: unknown) => String(o).trim()).filter(Boolean);
  const issues: string[] = [];
  if (b.extra !== undefined) {
    if (b.extra === null || b.extra === "") q.extra = undefined;
    else {
      const parsed = parseExtra(typeof b.extra === "string" ? b.extra : JSON.stringify(b.extra));
      if (typeof parsed === "string") throw new HttpError(400, `Picture/extra data: ${parsed}`);
      q.extra = parsed;
    }
  }
  if (b.tier !== undefined) { if (!isTier(b.tier)) throw new HttpError(400, "Tier must be normal, premium or pro"); d.tier = b.tier; }
  d.q = q; d.updatedAt = new Date().toISOString();
  if (d.status === "rejected") d.status = "pending";
  d.issues = [...issues, ...check(db, d.params, q, d.id)];
  return d;
}

/** Approve: add to the Question Bank (checked again, tier limits apply). */
export function approveDraft(db: DB, id: string, b: any) {
  const d = findDraft(db, id);
  if (d.status === "approved") throw new HttpError(409, "Already approved");
  d.issues = check(db, d.params, d.q, d.id);
  if (d.issues.length) throw new HttpError(400, `Fix this draft first: ${d.issues[0]}`, "draft_invalid");
  const tier = b?.tier !== undefined ? b.tier : d.tier;
  const q = QB.createBankQuestion(db, {
    subject: d.params.subject, year: d.params.year, topic: d.q.topic, subtopic: d.q.subtopic, difficulty: d.q.difficulty,
    type: d.q.type as Question["type"], question: d.q.question, options: d.q.options, answer: d.q.answer, explanation: d.q.explanation,
    extra: d.q.extra, tier, enabled: b?.enabled ?? true, lang: d.params.subject === "en" ? "en" : "ms",
  });
  d.status = "approved"; d.questionId = q.id; d.tier = q.tier || "normal"; d.updatedAt = new Date().toISOString();
  return { draft: d, question: q };
}

export function rejectDraft(db: DB, id: string, b: any) {
  const d = findDraft(db, id);
  if (d.status === "approved") throw new HttpError(409, "This draft is already in the Question Bank: delete it there");
  d.status = "rejected"; d.reason = b?.reason ? String(b.reason).trim().slice(0, 300) : undefined; d.updatedAt = new Date().toISOString();
  return d;
}
