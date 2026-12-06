// Checks every shipped question through the game's own server code (src/lib/server/sessions.ts):
//  - the correct answer, sent the way the quiz screen sends it, is graded correct;
//  - typical wrong answers are graded wrong;
//  - what a child receives (toPublic) never contains the answer key, and "put in order"
//    questions never start in a correct order;
//  - pictures follow their option when options are shuffled.
//   node scripts/format-test.mjs
import "./ts-loader.mjs";
const content = await import("../src/lib/server/content.ts");
const S = await import("../src/lib/server/sessions.ts");

let pass = 0, fail = 0;
const fails = new Map();
const bad = (kind, q, msg) => { fail++; if (!fails.has(kind)) fails.set(kind, `${kind}: ${q.subject} Y${q.year} "${q.question}" ${msg}`); };
const ok = (c, kind, q, msg = "") => (c ? pass++ : bad(kind, q, msg));

/** The answer exactly as the quiz screen would send it. */
function rightAnswer(q) {
  switch (q.type) {
    case "match": return JSON.stringify(Object.fromEntries(q.options.map((o) => o.split("=").map((s) => s.trim()))));
    case "order": return JSON.stringify(q.answer.split("~")[0].split(";"));
    case "fill": return q.answer.split("~")[0];
    default: return q.answer;
  }
}
function wrongAnswers(q) {
  switch (q.type) {
    case "mcq": return q.options.filter((o) => S.norm(o) !== S.norm(q.answer));
    case "tf": return [q.answer === "true" ? "false" : "true"];
    case "match": { const p = q.options.map((o) => o.split("=").map((s) => s.trim())); const r = p.map((x) => x[1]); return [JSON.stringify(Object.fromEntries(p.map(([l], i) => [l, r[(i + 1) % r.length]])))]; }
    case "order": { const alts = new Set(q.answer.split("~").map((a) => a.toLowerCase())); const rev = [...q.options].reverse(); return alts.has(rev.join(";").toLowerCase()) ? [] : [JSON.stringify(rev)]; }
    case "spot": return q.options.map((_, i) => String(i)).filter((i) => i !== q.answer);
    case "numberline": return [String(Number(q.answer) + (q.extra?.line?.step || 1))];
    default: return [];
  }
}

const qs = content.loadSeedQuestions();
const types = {};
for (const q of qs) {
  types[q.type] = (types[q.type] || 0) + 1;
  ok(S.grade(q, rightAnswer(q)), "right answer graded correct", q, `answer=${rightAnswer(q)}`);
  for (const w of wrongAnswers(q)) ok(!S.grade(q, w), "wrong answer graded wrong", q, `wrong=${w}`);
  ok(!!S.displayAnswer(q), "answer can be shown after answering", q);

  const item = S.makeItem(q);
  const pub = S.toPublic({ questions: [q] }, { items: [item], kind: "practice" }, 0);
  const json = JSON.stringify(pub);
  ok(!("answer" in pub) && !("explanation" in pub), "public question has no answer key", q);
  if (q.type === "order") {
    const correct = new Set(q.answer.split("~").map((a) => a.toLowerCase()));
    ok(!correct.has(pub.options.join(";").toLowerCase()), "order items never start in a correct order", q, pub.options.join(";"));
    ok([...pub.options].sort().join(";") === [...q.options].sort().join(";"), "order items are all sent", q);
  }
  if (q.type === "mcq") {
    ok([...pub.options].sort().join(";") === [...q.options].sort().join(";"), "mcq options are all sent", q);
    if (q.extra?.opt) ok(pub.options.every((o, i) => JSON.stringify(pub.opt[i]) === JSON.stringify(q.extra.opt[q.options.indexOf(o)] ?? null)), "option pictures follow their option", q);
  }
  if (q.type === "match") ok(!json.includes(`"${q.options[0]}"`), "match pairs are not sent joined", q);
  if (q.type === "numberline") ok(pub.line && !json.includes(`"answer"`), "number line sent without answer", q);
}
console.log("Question types:", types);
for (const m of fails.values()) console.log("❌", m);
console.log(`${fail ? "❌" : "✅"} ${pass} checks passed, ${fail} failed (${qs.length} questions)`);
process.exit(fail ? 1 : 0);
