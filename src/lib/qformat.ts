// Shared question format: visual specs, extra metadata, validation and answer checks.
// Used by the server (content.ts, questionBank.ts, ai.ts), the quiz screen, and the
// bank generator (scripts/qbank/*.mjs imports this file directly). Keep it free of
// imports and of TypeScript-only syntax that Node cannot strip (no enums).

/** Every question type. "order", "spot" and "numberline" are the interactive types. */
export const QTYPES = ["mcq", "tf", "fill", "match", "order", "spot", "numberline"] as const;
export type QTypeName = (typeof QTYPES)[number];

export const SHAPES_2D = ["segi empat sama", "segi empat tepat", "segi tiga", "bulatan", "pentagon", "heksagon", "oktagon", "semi bulatan", "lelayang", "trapezium", "oval"] as const;
export const SHAPES_3D = ["kubus", "kuboid", "silinder", "kon", "sfera", "piramid", "prisma", "hemisfera"] as const;
export const DIAGRAMS = ["plant", "insect", "fish", "circuit", "watercycle", "tooth"] as const;
/** Number of labelled parts (A, B, C…) each diagram has, in marker order. */
export const DIAGRAM_PARTS: Record<(typeof DIAGRAMS)[number], number> = { plant: 4, insect: 4, fish: 4, circuit: 4, watercycle: 4, tooth: 4 };

/**
 * A picture drawn by code (SVG), so what the child sees always matches the data:
 * if a question shows 7 apples, `n` is 7 and the answer was computed from that 7.
 * No copyrighted characters or artwork: shapes, generic money, emoji objects.
 */
export type Visual =
  | { k: "count"; items: { e: string; n: number }[]; frame?: boolean }
  | { k: "add"; a: number; b: number; e: string; e2?: string; op: "+" | "-" }
  | { k: "groups"; g: number; n: number; e: string }
  | { k: "share"; total: number; g: number; e: string }
  | { k: "fraction"; shape: "circle" | "rect" | "bar"; parts: number; shaded: number }
  | { k: "fracset"; e: string; n: number; marked: number }
  | { k: "shape"; shape: string; label?: string }
  | { k: "shapes"; list: string[] }
  | { k: "clock"; h: number; m: number; digital?: boolean }
  | { k: "ruler"; len: number; e?: string; start?: number; max?: number; unit?: "cm" | "mm" }
  | { k: "scale"; value: number; max: number; unit: "kg" | "g"; e?: string; minor?: number }
  | { k: "jug"; value: number; max: number; unit: "ml" | "l"; minor?: number }
  | { k: "money"; items: number[] }
  | { k: "bars"; labels: string[]; values: number[]; unit?: string; title?: string }
  | { k: "picto"; labels: string[]; values: number[]; e: string; per: number; title?: string }
  | { k: "line"; min: number; max: number; step: number; label?: number; marks?: number[]; q?: number; jumps?: [number, number][] }
  | { k: "seq"; items: string[] }
  | { k: "place"; th?: number; h: number; t: number; o: number }
  | { k: "grid"; w: number; h: number; cells: [number, number][] }
  | { k: "hgrid"; shaded: number }
  | { k: "cubes"; l: number; w: number; h: number }
  | { k: "coord"; size: number; points: { x: number; y: number; label: string }[] }
  | { k: "diagram"; name: (typeof DIAGRAMS)[number]; labels?: string[]; on?: boolean }
  | { k: "pic"; e: string; n?: number; caption?: string }
  | { k: "pics"; list: { e: string; label?: string }[] }
  | { k: "table"; head: string[]; rows: string[][] };

/** Answer-consistency checks the validator runs (the picture must agree with the answer). */
export type Check = "count" | "add" | "groups" | "share" | "fracset" | "money" | "fraction" | "clock" | "scale" | "jug" | "ruler" | "place" | "cubes" | "hgrid" | "grid-area";

/** Optional extra data on a question (stored in Question.extra, column 11 of the bank files). */
export interface QExtra {
  /** Small English translation of the question text, shown under it (Malay-medium subjects). */
  en?: string;
  /** Picture shown with the question. */
  visual?: Visual;
  /** Passage the question is about (reading comprehension). */
  passage?: { title?: string; text: string };
  /** Learning standard, described in words (no invented DSKP codes). */
  std?: string;
  /** Higher-order thinking (KBAT / HOTS) question. */
  kbat?: boolean;
  /** Uploaded picture (Super Admin image library id). */
  image?: string;
  imageAlt?: string;
  /** mcq: a picture for each option, same order as `options`. */
  opt?: (Visual | null)[];
  /** mcq: an uploaded picture for each option, same order as `options`. */
  optImg?: (string | null)[];
  /** match: a picture for each left item, same order as `options`. */
  matchVis?: (Visual | null)[];
  /** numberline: the line the child taps on. */
  line?: { min: number; max: number; step: number; label?: number };
  /** order: how the answer is shown (" " for a sentence, " , " for numbers). */
  join?: string;
  /** Interaction format, for the admin and reports (e.g. "count_select", "image_mcq"). */
  format?: string;
  /** The picture must agree with the answer in this way. */
  check?: Check;
}

export const FORMATS: Record<string, string> = {
  image_mcq: "Image multiple choice",
  count_select: "Count and select",
  visual_tf: "Visual true / false",
  drag_order: "Drag and drop / order",
  sentence_order: "Rearrange words into a sentence",
  number_order: "Order numbers",
  missing_number: "Missing numbers",
  visual_pattern: "Visual pattern",
  match_pictures: "Match pictures to words",
  match_qa: "Match questions to answers",
  fraction_match: "Equivalent fractions matching",
  number_line: "Number line",
  passage: "Passage-based question",
  spot_mistake: "Identify the mistake",
  label_diagram: "Label the diagram",
};

const isInt = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
const isNum = (n: unknown, lo: number, hi: number) => typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
const isStr = (s: unknown, max = 80) => typeof s === "string" && s.trim().length > 0 && s.length <= max;
const strs = (a: unknown, min: number, max: number, len = 80) => Array.isArray(a) && a.length >= min && a.length <= max && a.every((s) => isStr(s, len));
const nums = (a: unknown, min: number, max: number, lo: number, hi: number) => Array.isArray(a) && a.length >= min && a.length <= max && a.every((n) => isNum(n, lo, hi));

const okMinor = (v: any) => v.minor === undefined || (isNum(v.minor, 0.001, v.max) && v.max / v.minor <= 40 && Math.abs(v.max / v.minor - Math.round(v.max / v.minor)) < 1e-6);

/** null when the visual is well formed, otherwise what is wrong. */
export function validateVisual(v: any): string | null {
  if (!v || typeof v !== "object") return "visual must be an object";
  switch (v.k) {
    case "count": {
      if (!Array.isArray(v.items) || !v.items.length || v.items.length > 4) return "count: 1–4 item groups";
      if (v.items.some((i: any) => !isStr(i?.e, 16) || !isInt(i?.n, 0, 40))) return "count: each item needs e (emoji) and n (0–40)";
      if (v.items.reduce((a: number, i: any) => a + i.n, 0) > 60) return "count: at most 60 objects";
      return null;
    }
    case "add": return isInt(v.a, 0, 30) && isInt(v.b, 0, 30) && isStr(v.e, 16) && (v.op === "+" || (v.op === "-" && v.b <= v.a)) ? null : "add: a, b (0–30), e, op + or - (b ≤ a for -)";
    case "groups": return isInt(v.g, 1, 10) && isInt(v.n, 0, 12) && isStr(v.e, 16) ? null : "groups: g 1–10, n 0–12, e";
    case "share": return isInt(v.total, 1, 60) && isInt(v.g, 1, 10) && isStr(v.e, 16) ? null : "share: total 1–60, g 1–10, e";
    case "fraction": return ["circle", "rect", "bar"].includes(v.shape) && isInt(v.parts, 1, 12) && isInt(v.shaded, 0, v.parts) ? null : "fraction: shape, parts 1–12, shaded 0–parts";
    case "fracset": return isStr(v.e, 16) && isInt(v.n, 1, 24) && isInt(v.marked, 0, v.n) ? null : "fracset: e, n 1–24, marked 0–n";
    case "shape": return isStr(v.shape, 30) && ([...SHAPES_2D, ...SHAPES_3D] as string[]).includes(v.shape) ? null : "shape: unknown shape";
    case "shapes": return strs(v.list, 2, 6, 30) && v.list.every((s: string) => ([...SHAPES_2D, ...SHAPES_3D] as string[]).includes(s)) ? null : "shapes: 2–6 known shapes";
    case "clock": return isInt(v.h, 0, 23) && isInt(v.m, 0, 59) ? null : "clock: h 0–23, m 0–59";
    case "ruler": return isNum(v.len, 0.5, 30) && (v.start === undefined || isNum(v.start, 0, 29)) && (v.max === undefined || isInt(v.max, 5, 30)) && (v.start ?? 0) + v.len <= (v.max ?? 15) && Math.round(v.len * 10) === v.len * 10 ? null : "ruler: len 0.5–30 (1 decimal), fits on the ruler";
    case "scale": return isNum(v.max, 1, 10000) && isNum(v.value, 0, v.max) && ["kg", "g"].includes(v.unit) && okMinor(v) ? null : "scale: value 0–max, unit kg/g, minor dividing max (≤ 40 ticks)";
    case "jug": return isNum(v.max, 1, 10000) && isNum(v.value, 0, v.max) && ["ml", "l"].includes(v.unit) && okMinor(v) ? null : "jug: value 0–max, unit ml/l, minor dividing max (≤ 40 ticks)";
    case "money": return nums(v.items, 1, 12, 5, 10000) && v.items.every((n: number) => [5, 10, 20, 50, 100, 500, 1000, 2000, 5000, 10000].includes(n)) ? null : "money: 1–12 Malaysian notes/coins in sen";
    case "bars": return strs(v.labels, 2, 7, 20) && nums(v.values, v.labels.length, v.labels.length, 0, 100000) ? null : "bars: 2–7 labels with values";
    case "picto": return strs(v.labels, 2, 6, 20) && nums(v.values, v.labels.length, v.labels.length, 0, 1000) && isStr(v.e, 16) && isInt(v.per, 1, 100) && v.values.every((n: number) => Number.isInteger((n / v.per) * 2) && n / v.per <= 12) ? null : "picto: values must be whole or half symbols (≤ 12)";
    case "line": {
      if (!isNum(v.min, -1e6, 1e6) || !isNum(v.max, v.min, 1e6) || !isNum(v.step, 0.001, 1e6)) return "line: min < max, step > 0";
      if ((v.max - v.min) / v.step > 40) return "line: at most 40 ticks";
      return null;
    }
    case "seq": return strs(v.items, 3, 10, 16) ? null : "seq: 3–10 items";
    case "place": return [v.h, v.t, v.o].every((n) => isInt(n, 0, 9)) && (v.th === undefined || isInt(v.th, 0, 9)) ? null : "place: digits 0–9";
    case "grid": return isInt(v.w, 2, 12) && isInt(v.h, 2, 12) && Array.isArray(v.cells) && v.cells.length > 0 && v.cells.every((c: any) => Array.isArray(c) && isInt(c[0], 0, v.w - 1) && isInt(c[1], 0, v.h - 1)) ? null : "grid: w,h 2–12, cells inside";
    case "hgrid": return isInt(v.shaded, 0, 100) ? null : "hgrid: shaded 0–100";
    case "cubes": return isInt(v.l, 1, 6) && isInt(v.w, 1, 6) && isInt(v.h, 1, 6) ? null : "cubes: 1–6 each side";
    case "coord": return isInt(v.size, 3, 10) && Array.isArray(v.points) && v.points.length >= 1 && v.points.length <= 6 && v.points.every((p: any) => isInt(p.x, 0, v.size) && isInt(p.y, 0, v.size) && isStr(p.label, 3)) ? null : "coord: size 3–10, 1–6 points";
    case "diagram": return (DIAGRAMS as readonly string[]).includes(v.name) && (v.labels === undefined || (strs(v.labels, 1, 4, 30) && v.labels.length === DIAGRAM_PARTS[v.name as (typeof DIAGRAMS)[number]])) ? null : "diagram: unknown diagram, or labels do not match its parts";
    case "pic": return isStr(v.e, 16) && (v.n === undefined || isInt(v.n, 1, 12)) && (v.caption === undefined || isStr(v.caption, 60)) ? null : "pic: e, n 1–12";
    case "pics": return Array.isArray(v.list) && v.list.length >= 2 && v.list.length <= 6 && v.list.every((p: any) => isStr(p?.e, 16) && (p.label === undefined || isStr(p.label, 30))) ? null : "pics: 2–6 pictures";
    case "table": return strs(v.head, 2, 6, 30) && Array.isArray(v.rows) && v.rows.length >= 1 && v.rows.length <= 8 && v.rows.every((r: any) => strs(r, v.head.length, v.head.length, 30)) ? null : "table: head + rows of the same width";
    default: return `unknown visual kind "${v.k}"`;
  }
}

/** Value written as a Malaysian money amount, e.g. 1250 sen → "RM12.50". */
export function rmText(sen: number) {
  const w = Math.floor(sen / 100), c = Math.round(sen % 100);
  return `RM${w}${c ? "." + String(c).padStart(2, "0") : ""}`;
}
const parseRm = (s: string) => { const m = /^rm\s*([\d ]+)(?:\.(\d{1,2}))?$/i.exec(s.trim().replace(/,/g, "")); return m ? Number(m[1].replace(/ /g, "")) * 100 + (m[2] ? Number(m[2].padEnd(2, "0")) : 0) : NaN; };
const firstNum = (s: string) => { const m = /-?\d[\d ]*(?:\.\d+)?/.exec(s); return m ? Number(m[0].replace(/ /g, "")) : NaN; };

/** For the checks: the answer value the child must give (first accepted answer for fill). */
function answerText(type: string, answer: string) {
  return type === "fill" ? answer.split("~")[0] : answer;
}

/**
 * Does the picture agree with the answer? null when it does. Only runs when the question
 * names a check, so a picture that is context (not the thing counted) is not checked.
 */
export function checkVisualAnswer(type: string, answer: string, extra: QExtra): string | null {
  const v = extra.visual as any, c = extra.check;
  if (!c) return null;
  if (!v) return `check "${c}" needs a visual`;
  if (type !== "mcq" && type !== "fill" && type !== "numberline") return `check "${c}" only for mcq, fill or numberline`;
  const a = answerText(type, answer), n = firstNum(a);
  const need = (k: string) => (v.k === k ? null : `check "${c}" needs a ${k} visual`);
  switch (c) {
    case "count": return need("count") ?? (v.items.reduce((s: number, i: any) => s + i.n, 0) === n ? null : `picture shows ${v.items.reduce((s: number, i: any) => s + i.n, 0)} objects but the answer is ${a}`);
    case "add": return need("add") ?? ((v.op === "+" ? v.a + v.b : v.a - v.b) === n ? null : `picture gives ${v.op === "+" ? v.a + v.b : v.a - v.b} but the answer is ${a}`);
    case "groups": return need("groups") ?? (v.g * v.n === n ? null : `picture shows ${v.g * v.n} but the answer is ${a}`);
    case "share": return need("share") ?? (v.total % v.g === 0 && v.total / v.g === n ? null : `sharing ${v.total} into ${v.g} is not ${a}`);
    case "fracset": return need("fracset") ?? (a.replace(/\s/g, "") === `${v.marked}/${v.n}` ? null : `picture shows ${v.marked}/${v.n} but the answer is ${a}`);
    case "fraction": return need("fraction") ?? (a.replace(/\s/g, "") === `${v.shaded}/${v.parts}` ? null : `picture shows ${v.shaded}/${v.parts} but the answer is ${a}`);
    case "money": { if (need("money")) return need("money"); const sum = v.items.reduce((s: number, x: number) => s + x, 0); return parseRm(a) === sum ? null : `picture shows ${rmText(sum)} but the answer is ${a}`; }
    case "clock": { if (need("clock")) return need("clock"); const h12 = ((v.h + 11) % 12) + 1, mm = String(v.m).padStart(2, "0"); return a.includes(`${h12}:${mm}`) || a.includes(`${String(v.h).padStart(2, "0")}${mm}`) ? null : `clock shows ${h12}:${mm} but the answer is ${a}`; }
    case "scale": return need("scale") ?? (Math.abs(v.value - n) < 1e-9 ? null : `scale shows ${v.value} but the answer is ${a}`);
    case "jug": return need("jug") ?? (Math.abs(v.value - n) < 1e-9 ? null : `jug shows ${v.value} but the answer is ${a}`);
    case "ruler": return need("ruler") ?? (Math.abs((v.unit === "mm" ? v.len * 10 : v.len) - n) < 1e-9 ? null : `ruler shows ${v.len} cm but the answer is ${a}`);
    case "place": return need("place") ?? (((v.th ?? 0) * 1000 + v.h * 100 + v.t * 10 + v.o) === n ? null : `blocks show ${(v.th ?? 0) * 1000 + v.h * 100 + v.t * 10 + v.o} but the answer is ${a}`);
    case "cubes": return need("cubes") ?? (v.l * v.w * v.h === n ? null : `cubes make ${v.l * v.w * v.h} but the answer is ${a}`);
    case "hgrid": return need("hgrid") ?? (v.shaded === n ? null : `grid shows ${v.shaded}% but the answer is ${a}`);
    case "grid-area": return need("grid") ?? (new Set(v.cells.map((x: number[]) => x.join(","))).size === n ? null : `grid shows ${new Set(v.cells.map((x: number[]) => x.join(","))).size} squares but the answer is ${a}`);
    default: return `unknown check "${c}"`;
  }
}

/**
 * Validates the extra data together with the question's type, options and answer.
 * Returns null when everything is consistent, otherwise the first problem found.
 */
export function validateExtra(type: string, options: string[], answer: string, extra: QExtra | undefined | null): string | null {
  if (extra !== undefined && extra !== null && (typeof extra !== "object" || Array.isArray(extra))) return "extra must be an object";
  const x: any = extra || {};
  if (JSON.stringify(x).length > 8000) return "extra is too large";
  const known = ["en", "visual", "passage", "std", "kbat", "image", "imageAlt", "opt", "optImg", "matchVis", "line", "join", "format", "check"];
  const unknown = Object.keys(x).filter((k) => !known.includes(k));
  if (unknown.length) return `unknown extra field: ${unknown[0]}`;
  if (x.visual !== undefined) { const e = validateVisual(x.visual); if (e) return e; }
  if (x.passage !== undefined && (!x.passage || !isStr(x.passage.text, 2500) || (x.passage.title !== undefined && !isStr(x.passage.title, 100)))) return "passage needs text (max 2500 characters)";
  if (x.std !== undefined && !isStr(x.std, 200)) return "std must be text (max 200)";
  if (x.en !== undefined && !isStr(x.en, 600)) return "en (English translation) must be text (max 600)";
  if (x.kbat !== undefined && typeof x.kbat !== "boolean") return "kbat must be true or false";
  if (x.image !== undefined && !/^img_[a-z0-9]{8,32}$/.test(String(x.image))) return "image must be an image id from the library";
  if (x.imageAlt !== undefined && !isStr(x.imageAlt, 150)) return "imageAlt must be text";
  if (x.format !== undefined && !(x.format in FORMATS)) return `unknown format "${x.format}"`;
  if (x.join !== undefined && (typeof x.join !== "string" || x.join.length > 5)) return "join must be short text";
  if (x.opt !== undefined) {
    if (type !== "mcq" || !Array.isArray(x.opt) || x.opt.length !== options.length) return "opt: one picture (or null) per mcq option";
    for (const v of x.opt) if (v !== null) { const e = validateVisual(v); if (e) return "option picture: " + e; }
  }
  if (x.optImg !== undefined && (type !== "mcq" || !Array.isArray(x.optImg) || x.optImg.length !== options.length || x.optImg.some((s: any) => s !== null && !/^img_[a-z0-9]{8,32}$/.test(String(s))))) return "optImg: one image id (or null) per mcq option";
  if (x.matchVis !== undefined) {
    if (type !== "match" || !Array.isArray(x.matchVis) || x.matchVis.length !== options.length) return "matchVis: one picture (or null) per match pair";
    for (const v of x.matchVis) if (v !== null) { const e = validateVisual(v); if (e) return "match picture: " + e; }
  }
  if (type === "numberline") {
    const l = x.line;
    if (!l || !isNum(l.min, -1e6, 1e6) || !isNum(l.max, l.min + 1e-9, 1e6) || !isNum(l.step, 0.001, 1e6)) return "numberline needs line {min, max, step}";
    const ticks = (l.max - l.min) / l.step;
    if (ticks > 20 || Math.abs(ticks - Math.round(ticks)) > 1e-6) return "numberline: (max − min) / step must be a whole number ≤ 20";
    if (l.label !== undefined && !isNum(l.label, l.step, l.max - l.min)) return "numberline: label must be a multiple of step";
    const a = Number(answer), k = (a - l.min) / l.step;
    if (!Number.isFinite(a) || a < l.min || a > l.max || Math.abs(k - Math.round(k)) > 1e-6) return "numberline: answer must be a tick on the line";
  } else if (x.line !== undefined) return "line is only for numberline questions";
  if (x.check) { const e = checkVisualAnswer(type, answer, x); if (e) return e; }
  return null;
}

/** Validates the parts that depend on the new interactive types (order, spot). */
export function validateInteractive(type: string, options: string[], answer: string): string | null {
  if (type === "order") {
    if (options.length < 2 || options.length > 10) return "order needs 2–10 items";
    if (new Set(options.map((o) => o.toLowerCase())).size === 1) return "order items must not all be the same";
    const main = options.join(";");
    const alts = answer ? answer.split("~") : [main];
    if (alts[0] !== main) return "order answer must start with the items in the correct order";
    const sorted = [...options].map((o) => o.toLowerCase()).sort().join(";");
    if (alts.some((alt) => alt.split(";").map((o) => o.toLowerCase()).sort().join(";") !== sorted)) return "each accepted order must use the same items";
    return null;
  }
  if (type === "spot") {
    if (options.length < 3 || options.length > 16) return "spot needs 3–16 parts to tap";
    const i = Number(answer);
    if (!Number.isInteger(i) || i < 0 || i >= options.length || String(i) !== answer) return "spot answer must be the number of the wrong part (0 = first)";
    return null;
  }
  return null;
}

/** Parses extra from a bank file / CSV cell (JSON). Empty → undefined. */
export function parseExtra(raw: unknown): QExtra | undefined | string {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw === "object") return Object.keys(raw as object).length ? (raw as QExtra) : undefined;
  try {
    const v = JSON.parse(String(raw));
    if (!v || typeof v !== "object" || Array.isArray(v)) return "extra must be a JSON object";
    return Object.keys(v).length ? v : undefined;
  } catch {
    return "extra is not valid JSON";
  }
}

/** JSON for a bank file / CSV cell: "|" never appears, so the line can still be split on it. */
export function extraCell(extra: QExtra | undefined) {
  return extra && Object.keys(extra).length ? JSON.stringify(extra).replace(/\|/g, "\\u007c") : "";
}

/**
 * Text that identifies a question for ids and duplicate checks. Plain questions use only
 * the question text (as before, so existing ids never change). Questions whose wording is
 * an instruction shared by many questions ("Arrange the words…", a passage question,
 * "Count the apples") also include their items, picture and passage.
 */
export function identityText(q: { type: string; question: string; options: string[]; extra?: QExtra }) {
  const x = q.extra;
  const rich = q.type === "order" || q.type === "spot" || q.type === "numberline" || !!(x && (x.visual || x.passage || x.opt || x.matchVis || x.image || x.line));
  if (!rich) return q.question.trim();
  return [q.question.trim(), q.options.join(";"), JSON.stringify(x?.visual ?? null), x?.passage?.text ?? "", JSON.stringify(x?.line ?? null), JSON.stringify(x?.opt ?? null), x?.image ?? ""].join("¦");
}
