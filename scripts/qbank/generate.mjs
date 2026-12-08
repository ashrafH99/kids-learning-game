// Builds content/questions/bank/<subject>.psv: for every subject and every school year,
// exactly 500 questions (50 Normal + 150 Premium + 300 Pro) spread EVENLY over the
// bank's topics, in every tier. The original hand-written questions
// (content/questions/<subject>.psv) are included first; generated ones fill the rest.
// The server loads only these bank files (see loadSeedQuestions / topUpBanks).
//   node scripts/qbank/generate.mjs            → all subjects
//   node scripts/qbank/generate.mjs mt sn      → some subjects
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Bank, rng, shuffle, toLine, sceneKeys } from "./lib.mjs";
import { identityText } from "../../src/lib/qformat.ts";
import * as rich from "./rich.mjs";
import { MS_SUBJECTS, translate } from "./translate.mjs";

const SUBJECTS = ["bm", "en", "mt", "sn", "sj", "pi", "pm"];
const YEARS = [1, 2, 3, 4, 5, 6];
const PLAN = [["normal", 50], ["premium", 150], ["pro", 300]]; // cumulative 50 / 200 / 500
const NEED = PLAN.reduce((a, [, n]) => a + n, 0);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const outDir = path.join(root, "content/questions/bank");
fs.mkdirSync(outDir, { recursive: true });

// Topics of the original hand-written questions → topics used by the bank.
const SEED_TOPIC = {
  bm: { Ayat: "Tatabahasa", Bacaan: "Kosa Kata", Ejaan: "Suku Kata", "Huruf dan Suku Kata": "Suku Kata", Penulisan: "Tatabahasa", Perkataan: "Kosa Kata", "Tanda Baca": "Tatabahasa" },
  en: { Alphabet: "Spelling", Phonics: "Spelling", Animals: "Vocabulary", "Body Parts": "Vocabulary", "Classroom Objects": "Vocabulary", Colours: "Vocabulary", Family: "Vocabulary", Greetings: "Vocabulary", Reading: "Vocabulary", Plurals: "Grammar", Punctuation: "Grammar", Writing: "Grammar" },
  mt: { Data: "Pengurusan Data", Koordinat: "Ruang", "Operasi Asas": "Operasi Bergabung", Ukuran: "Ukuran Panjang", "Ukuran dan Sukatan": "Ukuran Panjang" },
  sn: { "Bahan Buangan": "Pemuliharaan", Buruj: "Bumi dan Sistem Suria", Campuran: "Bahan", "Pengawetan Makanan": "Makanan", Pengukuran: "Kemahiran Saintifik", Penyerapan: "Bahan", "Sistem Suria": "Bumi dan Sistem Suria", Teknologi: "Kemahiran Saintifik" },
  sj: { "Pembentukan Malaysia": "Kemerdekaan", Perlembagaan: "Kedaulatan Negara" },
  pi: { Adab: "Akhlak" },
  pm: { Dunia: "Masyarakat" },
};
const seedTopic = (subject, t) => SEED_TOPIC[subject]?.[t] ?? (subject === "mt" ? t.replace(/ (hingga|dalam) [\d ]+$/, "") : t);

function seeds(subject) {
  const f = path.join(root, "content/questions", `${subject}.psv`);
  const out = new Map(YEARS.map((y) => [y, []]));
  if (!fs.existsSync(f)) return out;
  for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("#")) continue;
    const p = line.split("|").map((x) => x.trim());
    const type = p[4];
    out.get(Number(p[0]))?.push({ seed: true, topic: seedTopic(subject, p[1]), subtopic: p[2], difficulty: Number(p[3]) || 1, type, question: p[5], options: p[6] ? p[6].split(";").map((o) => o.trim()).filter(Boolean) : [], answer: p[7], explanation: p[8] || "" });
  }
  return out;
}

/** Water-filling: split `total` over topics as evenly as possible, never more than a topic has. */
function evenSplit(total, avail) {
  const keys = Object.keys(avail), quota = Object.fromEntries(keys.map((k) => [k, 0]));
  let left = total;
  while (left > 0) {
    const open = keys.filter((k) => quota[k] < avail[k]);
    if (!open.length) break;
    const each = Math.max(1, Math.floor(left / open.length));
    for (const k of open.sort((a, b) => quota[a] - quota[b] || avail[a] - avail[b] || a.localeCompare(b))) {
      if (left <= 0) break;
      const add = Math.min(each, avail[k] - quota[k], left);
      quota[k] += add; left -= add;
    }
  }
  return quota;
}

/** Order inside a topic: hand-written first, then round-robin over subtopics (easiest first). */
function topicOrder(items, r) {
  const bySub = new Map();
  for (const q of shuffle(r, items.filter((q) => !q.seed))) { if (!bySub.has(q.subtopic)) bySub.set(q.subtopic, []); bySub.get(q.subtopic).push(q); }
  // Subtopics with pictures / interactive formats go first in the round-robin, so even the
  // Normal tier (the first questions of each topic) has plenty of them.
  const lists = [...bySub.values()].map((l) => l.sort((a, b) => a.difficulty - b.difficulty))
    .sort((a, b) => Number(!!b[0].extra) - Number(!!a[0].extra));
  const out = items.filter((q) => q.seed);
  for (let i = 0; out.length < items.length; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

// ---- record of every question version ever shipped, so the server can tell an untouched
//      built-in question (safe to replace or retire) from one the Super Admin edited ----
const SHIPPED = path.join(outDir, "shipped.txt");
const shipped = new Set(fs.existsSync(SHIPPED) ? fs.readFileSync(SHIPPED, "utf8").split("\n").filter(Boolean) : []);
const sha = (s) => crypto.createHash("sha1").update(s).digest("hex");
/** Must match shippedKey() in src/lib/server/content.ts. */
function shippedKey(subject, year, q, tier) {
  const id = `${subject}-y${year}-` + sha((identityText(q) + "|" + q.topic.trim()).trim()).slice(0, 10);
  const answer = q.type === "match" ? q.options.join(";") : q.answer;
  const parts = [id, tier, q.topic, q.subtopic || q.topic, q.type, q.question, q.options.join(";"), answer, q.explanation || ""];
  if (q.extra && Object.keys(q.extra).length) parts.push(JSON.stringify(q.extra));
  return sha(parts.map((x) => String(x).trim()).join("|")).slice(0, 16);
}

/** Small English line under a Malay-medium question (added after ordering, so tiers stay the same). */
function withEnglish(subject, q) {
  if (!MS_SUBJECTS.includes(subject)) return;
  const en = translate(q.question);
  if (en && en.trim() !== q.question.trim()) q.extra = { ...(q.extra || {}), en };
}

const only = process.argv.slice(2);
let failed = false;
for (const subject of only.length ? only : SUBJECTS) {
  const mod = await import(`./${subject}.mjs`);
  const fix = mod.topicOf || ((q) => q);
  const hand = seeds(subject);
  const lines = [`# ${subject.toUpperCase()} — built by scripts/qbank/generate.mjs. Do not edit by hand; edit the generator and run it again.`,
    "# year|topic|subtopic|difficulty|type|question|options|answer|explanation|tier|extra(JSON, optional)"];
  const report = [];
  for (const year of YEARS) {
    const B = new Bank(subject, year);
    for (const q of hand.get(year)) { B.seen.add(B.key(q.question)); sceneKeys(q).forEach((k) => B.seen.add(k)); } // never repeat a hand-written question, even with another name
    mod.build(year, B, rng(`${subject}-${year}`));
    rich.build(subject, year, B, rng(`${subject}-${year}-rich`)); // pictures + interactive formats
    const gen = B.items.map(fix);
    const genTopics = new Set(gen.map((q) => q.topic));
    const biggest = [...genTopics].sort((a, b) => gen.filter((q) => q.topic === b).length - gen.filter((q) => q.topic === a).length)[0];
    const hw = hand.get(year).map(fix).map((q) => (genTopics.has(q.topic) ? q : { ...q, topic: biggest }));
    const all = [...hw, ...gen];
    const byTopic = {};
    for (const q of all) (byTopic[q.topic] ??= []).push(q);
    const r = rng(`${subject}-${year}-order`);
    for (const t of Object.keys(byTopic)) byTopic[t] = topicOrder(byTopic[t], r);
    const avail = Object.fromEntries(Object.entries(byTopic).map(([t, l]) => [t, l.length]));
    const quota = evenSplit(NEED, avail);
    const used = Object.fromEntries(Object.keys(byTopic).map((t) => [t, 0]));
    let total = 0;
    let cum = 0;
    for (const [tier, n] of PLAN) {
      cum += n; // even at every tier boundary: split the cumulative 50 / 200 / 500, then take what is new
      const target = evenSplit(cum, quota);
      const take = Object.fromEntries(Object.keys(byTopic).map((t) => [t, Math.max(0, target[t] - used[t])]));
      // Interleave topics so the file order is balanced too.
      const lists = Object.keys(byTopic).map((t) => byTopic[t].slice(used[t], used[t] + take[t]));
      for (const t of Object.keys(byTopic)) used[t] += take[t];
      for (let i = 0; lists.some((l) => l[i]); i++) for (const l of lists) if (l[i]) {
        withEnglish(subject, l[i]);
        lines.push(toLine(year, l[i], tier)); total++;
        shipped.add(shippedKey(subject, year, l[i], tier));
      }
    }
    const counts = Object.values(quota).filter((n) => n > 0);
    if (total < NEED) { failed = true; report.push(`Y${year}: ONLY ${total}/${NEED}`); }
    else report.push(`Y${year}: ${counts.length} topics ${Math.min(...counts)}–${Math.max(...counts)}`);
  }
  fs.writeFileSync(path.join(outDir, `${subject}.psv`), lines.join("\n") + "\n");
  console.log(subject.padEnd(3), report.join(" · "));
}
fs.writeFileSync(SHIPPED, [...shipped].sort().join("\n") + "\n");
if (failed) { console.error("Some banks are short. Add more content to the generator."); process.exit(1); }
