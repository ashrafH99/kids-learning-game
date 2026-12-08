// English translation (shown small under the question) for the Malay-medium subjects.
// Translations are kept per sentence in content/questions/translations/*.tsv ("Malay<TAB>English"),
// with children's names, numbers and RM amounts replaced by {n1} {d1} {rm1}… so one line covers many
// questions. A question gets a translation only when every one of its sentences has one (never half).
//   node scripts/qbank/translate.mjs todo [limit]   → lists the sentences that still need English
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = path.join(root, "content/questions/translations");
export const MS_SUBJECTS = ["bm", "mt", "sn", "sj", "pi", "pm"];
const NAMES = ["Mei Ling", "Wei Jie", "Ah Kow", "Li Ying", "Ali", "Aina", "Ravi", "Siti", "Daniel", "Nurul", "Kumar", "Hafiz", "Priya", "Aisyah", "Amir", "Sofia", "Jason", "Hakim", "Arif", "Farid", "Devi", "Jessica", "Rajesh", "Farah", "Lily", "Aiman", "Sara", "Hana", "Amin", "Adam", "Zara", "Muthu", "Ahmad", "Fatimah", "Lim", "Tan", "Raju", "Ben", "Lina"];
const NAME_RE = new RegExp(`\\b(${NAMES.join("|")})\\b`, "g");

export function sentences(text) {
  return text.trim().split(/(?<=[.?!])\s+(?=["“‘'(A-Z0-9])/).filter(Boolean);
}

/** "Ali ada RM5.50 dan 3 biji epal." → { key: "{n1} ada {rm1} dan {d1} biji epal.", vals: {...} } */
export function mask(s) {
  const vals = {}; let n = 0, d = 0, m = 0;
  let k = s.replace(/RM ?\d+(?:[.,]\d+)*/g, (x) => { vals[`{rm${++m}}`] = x; return `{rm${m}}`; });
  k = k.replace(/\{rm\d+\}|\d+(?:[.,:/]\d+)*/g, (x) => { if (x[0] === "{") return x; vals[`{d${++d}}`] = x; return `{d${d}}`; });
  k = k.replace(NAME_RE, (x, _1, i) => { if (/[-']/.test(k[i - 1] || "")) return x; vals[`{n${++n}}`] = x; return `{n${n}}`; });
  return { key: k, vals };
}

let table = null;
export function load() {
  if (table) return table;
  table = new Map();
  if (!fs.existsSync(DIR)) return table;
  for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith(".tsv")).sort()) {
    for (const line of fs.readFileSync(path.join(DIR, f), "utf8").split("\n")) {
      if (!line.trim() || line.startsWith("#")) continue;
      const i = line.indexOf("\t");
      if (i < 0) throw new Error(`${f}: no tab in line: ${line.slice(0, 80)}`);
      const ms = line.slice(0, i).trim(), en = line.slice(i + 1).trim();
      // The English must use exactly the same placeholders as the Malay.
      const ph = (s) => (s.match(/\{(?:n|d|rm)\d+\}/g) || []).sort().join(",");
      if (ph(ms) !== ph(en)) throw new Error(`${f}: placeholders differ: ${ms} → ${en}`);
      if (en) table.set(ms, en);
    }
  }
  return table;
}

/** The English for a question text, or null when any sentence has no translation yet. */
export function translate(text) {
  const t = load(), out = [];
  for (const s of sentences(text)) {
    const { key, vals } = mask(s);
    const en = t.get(key);
    if (!en) return null;
    out.push(en.replace(/\{(?:n|d|rm)\d+\}/g, (p) => vals[p] ?? p));
  }
  return out.join(" ");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]) && process.argv[2] === "todo") {
  const t = load(), todo = new Map();
  for (const sub of MS_SUBJECTS) {
    for (const line of fs.readFileSync(path.join(root, "content/questions/bank", `${sub}.psv`), "utf8").split("\n")) {
      if (!line.trim() || line.startsWith("#")) continue;
      for (const s of sentences(line.split("|")[5])) { const { key } = mask(s); if (!t.has(key)) todo.set(key, (todo.get(key) || 0) + 1); }
    }
  }
  const lim = Number(process.argv[3]) || 1e9, list = [...todo.keys()].sort();
  console.error(`${list.length} sentences still need English`);
  process.stdout.write(list.slice(0, lim).join("\n") + "\n");
}
