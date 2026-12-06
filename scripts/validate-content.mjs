// Validates every question shipped with the app by loading it through the SERVER's own parser
// (src/lib/server/content.ts: buildQuestion + extra/visual/answer checks), so anything this
// accepts is exactly what the app will serve. Also checks that every bank question has a
// fingerprint in shipped.txt, that ids are unique, and reports counts per subject/year/tier.
//   node scripts/validate-content.mjs
import "./ts-loader.mjs";
const fs = await import("node:fs");
const path = await import("node:path");
const content = await import("../src/lib/server/content.ts");

const warnings = [];
const origWarn = console.warn;
console.warn = (...a) => warnings.push(a.join(" "));
const qs = content.loadSeedQuestions();
console.warn = origWarn;

let errors = warnings.length;
for (const w of warnings) console.log("❌", w);
const ids = new Set(), counts = {}, rich = {};
for (const q of qs) {
  if (ids.has(q.id)) { errors++; console.log(`❌ duplicate id ${q.id}: ${q.question}`); }
  ids.add(q.id);
  if (/\bUASA\b/i.test(JSON.stringify(q))) { errors++; console.log(`❌ mentions UASA: ${q.question}`); }
  const k = `${q.subject} Y${q.year}`;
  counts[k] ??= { normal: 0, premium: 0, pro: 0 };
  counts[k][q.tier]++;
  rich[q.subject] ??= { total: 0, visual: 0, interactive: 0, kbat: 0 };
  rich[q.subject].total++;
  if (q.extra?.visual || q.extra?.opt || q.extra?.matchVis || q.extra?.passage) rich[q.subject].visual++;
  if (["order", "spot", "numberline", "match"].includes(q.type)) rich[q.subject].interactive++;
  if (q.extra?.kbat) rich[q.subject].kbat++;
}
const shippedFile = path.join(process.cwd(), "content/questions/bank/shipped.txt");
if (fs.existsSync(shippedFile)) {
  const shipped = new Set(fs.readFileSync(shippedFile, "utf8").split(/\r?\n/));
  const missing = qs.filter((q) => !shipped.has(content.shippedKey(q)));
  if (missing.length) { errors += missing.length; console.log(`❌ ${missing.length} question(s) missing from shipped.txt, e.g. ${missing[0].question}`); }
}
console.table(counts);
console.table(rich);
console.log(errors ? `❌ ${errors} problem(s)` : `✅ All ${qs.length} questions valid`);
process.exit(errors ? 1 : 0);
