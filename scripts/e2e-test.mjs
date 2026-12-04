// End-to-end API test of the full family journey + security / anti-farming checks.
// Usage: start the server with a fresh EDUQUEST_DATA_DIR, then:
//   BASE=http://localhost:3000 EDUQUEST_DATA_DIR=/path node scripts/e2e-test.mjs
// The test reads the DB file only to look up correct answers (like a teacher's answer key).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://localhost:3000";
const DB_FILE = path.join(process.env.EDUQUEST_DATA_DIR || "data", "eduquest-db.json");
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log("  ✅", msg); } else { fail++; console.log("  ❌", msg); } };
const step = (s) => console.log("\n▶ " + s);

function client() {
  let cookie = "";
  return async (p, opts = {}) => {
    const res = await fetch(BASE + "/api" + p, {
      method: opts.method || (opts.body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", cookie },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    for (const c of res.headers.getSetCookie?.() || []) {
      const kv = c.split(";")[0];
      const [k] = kv.split("=");
      const jar = Object.fromEntries(cookie.split("; ").filter(Boolean).map((x) => [x.split("=")[0], x]));
      if (/Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(c)) delete jar[k]; else jar[k] = kv;
      cookie = Object.values(jar).join("; ");
    }
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };
}
// Postgres mode: read the stored collections with psql. Local mode: read the JSON file.
const PG = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const db = () => PG
  ? JSON.parse(execFileSync("psql", [PG, "-At", "-c", "select json_object_agg(key, data) from eduquest_store"], { encoding: "utf8", maxBuffer: 1 << 28 }))
  : JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
function correctAnswer(qid) {
  const q = db().questions.find((x) => x.id === qid);
  if (q.type === "match") return JSON.stringify(Object.fromEntries(q.options.map((o) => o.split("=").map((s) => s.trim()))));
  if (q.type === "fill") return q.answer.split("~")[0];
  return q.answer;
}
const sessionQids = (sid) => db().sessions.find((s) => s.id === sid).items.map((i) => i.qid);

const parent = client(), s1 = client(), s2 = client(), anon = client();

step("1. Parent first-run setup & login");
let r = await anon("/auth/status");
ok(r.data.needsSetup === true, "fresh install requires setup");
r = await parent("/auth/setup", { body: { name: "Ibu Test", email: "parent@example.com", password: "supersecret1" } });
ok(r.status === 200, "parent account created");
r = await anon("/auth/setup", { body: { name: "Hacker", email: "x@example.com", password: "supersecret1" } });
ok(r.status === 403, "second setup is refused (no public registration)");
r = await anon("/auth/parent", { body: { email: "parent@example.com", password: "wrong-password" } });
ok(r.status === 401, "wrong parent password rejected");
r = await parent("/auth/parent", { body: { email: "parent@example.com", password: "supersecret1" } });
ok(r.status === 200, "parent logs in");

step("2–3. Parent creates two students with different years");
r = await parent("/parent/students", { body: { fullName: "Aina Sofea", username: "aina", pin: "1234", year: 3 } });
ok(r.status === 200, "student 1 (Year 3) created");
const aina = r.data.id;
r = await parent("/parent/students", { body: { fullName: "Adam Haris", username: "adam", pin: "5678", year: 5 } });
ok(r.status === 200, "student 2 (Year 5) created");
const adam = r.data.id;
r = await parent("/parent/students", { body: { fullName: "Dup", username: "aina", pin: "1111", year: 1 } });
ok(r.status === 409, "duplicate username rejected");
r = await parent("/parent/students", { body: { fullName: "Bad Pin", username: "badpin", pin: "12a4", year: 1 } });
ok(r.status === 400, "non-4-digit PIN rejected");
ok(!JSON.stringify(db().students).includes('"1234"'), "PINs are stored hashed, never in plain text");

step("4. Student 1 logs in");
r = await s1("/auth/student", { body: { username: "aina", pin: "0000" } });
ok(r.status === 401, "wrong PIN rejected");
r = await s1("/auth/student", { body: { username: "aina", pin: "1234" } });
ok(r.status === 200, "student 1 logs in with PIN");
r = await s1("/student/home");
ok(r.data.student.year === 3 && r.data.student.coins === 0, "student 1 sees own profile (Year 3, 0 coins)");

step("5–6. Mathematics practice — correct answers earn coins, wrong answers never deduct");
r = await s1("/session/start", { body: { mode: "practice", subject: "mt", count: 10 } });
ok(r.status === 200 && r.data.questions.length === 10, "practice session with 10 Maths questions");
const pr = r.data;
ok(pr.questions.every((q) => !("answer" in q)), "questions sent to student contain no answer key");
const qids = sessionQids(pr.id);
ok(db().questions.filter((q) => qids.includes(q.id)).every((q) => q.year === 3 && q.subject === "mt"), "all questions are Year 3 Mathematics only (no year mixing)");
r = await s1(`/session/${pr.id}/answer`, { body: { idx: 0, answer: "definitely-wrong" } });
ok(r.data.correct === false && r.data.coins === 0 && r.data.correctAnswer && r.data.explanation, "wrong answer: feedback + correct answer + explanation, 0 coins");
ok(r.data.student.coins === 0, "balance not reduced by wrong answer");
r = await s1(`/session/${pr.id}/answer`, { body: { idx: 1, answer: correctAnswer(qids[1]) } });
ok(r.data.correct === true && r.data.coins === 10, "correct answer earns 10 coins");
r = await s1(`/session/${pr.id}/answer`, { body: { idx: 1, answer: correctAnswer(qids[1]) } });
ok(r.data.coins === 0 && r.data.repeat === true, "re-submitting the same answer pays nothing");
// Parallel duplicate requests for question 2
const dup = await Promise.all(Array.from({ length: 8 }, () => s1(`/session/${pr.id}/answer`, { body: { idx: 2, answer: correctAnswer(qids[2]) } })));
ok(dup.reduce((a, x) => a + (x.data.coins || 0), 0) === 10, "8 parallel duplicate requests → paid exactly once (10 coins)");
for (let i = 3; i < 10; i++) r = await s1(`/session/${pr.id}/answer`, { body: { idx: i, answer: correctAnswer(qids[i]) } });
// 9 correct (idx1..9), run of 8 → one run5 bonus (+20); 10 answered → +30
r = await s1(`/session/${pr.id}/finish`, { method: "POST" });
ok(r.status === 200 && r.data.correct === 9, "practice finished: 9/10 correct");
let home = (await s1("/student/home")).data;
ok(home.student.coins === 9 * 10 + 20 + 30, `coins = 9×10 + 5-streak 20 + complete-10 30 = 140 (got ${home.student.coins})`);
const fin2 = await s1(`/session/${pr.id}/finish`, { method: "POST" });
ok((await s1("/student/home")).data.student.coins === home.student.coins, "finishing twice pays nothing extra");

step("Anti-farming: replaying the same questions in a new session the same day pays no coins");
r = await s1("/session/start", { body: { mode: "practice", subject: "mt", count: 20 } });
const pr2 = r.data, q2 = sessionQids(pr2.id);
const before = (await s1("/student/home")).data.student.coins;
let farmed = 0;
for (let i = 0; i < q2.length; i++) {
  if (!qids.slice(1).includes(q2[i])) continue;
  const x = await s1(`/session/${pr2.id}/answer`, { body: { idx: i, answer: correctAnswer(q2[i]) } });
  farmed += x.data.coins;
  if (x.data.coins) console.log("   (paid", x.data.coins, "— streak/complete bonus)");
}
const after = (await s1("/student/home")).data.student.coins;
ok(after - before === farmed && db().coinTx.filter((t) => t.key?.startsWith("q:") && t.studentId === aina).length === 9, "each question paid at most once per day (9 per-question payouts total)");

step("7–8. Examination (10 questions): no answers revealed during exam, results saved");
r = await s1("/session/start", { body: { mode: "exam", subject: "all", count: 10, timer: true } });
ok(r.status === 200 && r.data.timeLimitSec === 600, "timed 10-question exam started (10 min)");
const ex = r.data, eq = sessionQids(ex.id);
ok(db().questions.filter((q) => eq.includes(q.id)).every((q) => q.year === 3), "exam questions all from Year 3");
r = await s1(`/session/${ex.id}/answer`, { body: { idx: 0, answer: correctAnswer(eq[0]) } });
ok(r.data.saved === true && !("correct" in r.data) && !("correctAnswer" in r.data), "exam answer autosaved without revealing correctness");
r = await s1(`/session/${ex.id}`);
ok(r.data.finished === false && r.data.session.saved["0"] && !("correct" in r.data.session.saved["0"]), "resume shows saved answers but no marks");
for (let i = 0; i < 10; i++) await s1(`/session/${ex.id}/answer`, { body: { idx: i, answer: correctAnswer(eq[i]) } });
const coinsBeforeExam = (await s1("/student/home")).data.student.coins;
r = await s1(`/session/${ex.id}/finish`, { method: "POST" });
ok(r.data.score === 100 && r.data.correct === 10 && r.data.review.length === 10, "auto-marked 100%, review available after submission");
ok(db().coinTx.some((t) => t.key === `perfect:${ex.id}` && t.amount === 100), "100% exam → +100 perfect-score bonus");
const exFinishedAgain = await Promise.all([1, 2, 3].map(() => s1(`/session/${ex.id}/finish`, { method: "POST" })));
ok(exFinishedAgain.every((x) => x.data.score === 100), "re-finishing returns stored result");
ok(db().coinTx.filter((t) => t.key === `perfect:${ex.id}`).length === 1, "perfect bonus paid exactly once");
r = await s1(`/session/${ex.id}/answer`, { body: { idx: 0, answer: "x" } });
ok(r.status === 409, "cannot change answers after submission");
r = await s1("/student/exams");
ok(r.data.length === 1 && r.data[0].score === 100, "exam stored in history");
ok(db().achievements.some((a) => a.studentId === aina && a.achievementId === "perfect_score"), "Perfect Score badge unlocked");

step("Daily quests: claim once only");
home = (await s1("/student/home")).data;
const doneQuest = home.quests.find((q) => q.done);
if (doneQuest) {
  const claims = await Promise.all([1, 2, 3].map(() => s1(`/quests/${doneQuest.id}/claim`, { method: "POST" })));
  ok(claims.filter((c) => c.status === 200).length === 1 && claims.filter((c) => c.status === 409).length === 2, `quest "${doneQuest.id}" claimed exactly once under parallel requests`);
} else ok(true, "(no quest complete yet — skipped)");
const notDone = home.quests.find((q) => !q.done);
if (notDone) { r = await s1(`/quests/${notDone.id}/claim`, { method: "POST" }); ok(r.status === 400, "incomplete quest cannot be claimed"); }

step("9–10. Shop: purchase + equip");
home = (await s1("/student/home")).data;
const bal = home.student.coins;
r = await s1("/shop/buy", { body: { itemId: "legend_aura" } });
ok(r.status === 400 && r.data.code === "insufficient" && (await s1("/student/home")).data.student.coins === bal, "cannot buy unaffordable item, balance unchanged");
r = await s1("/shop/buy", { body: { itemId: "reward_math_wizard" } });
ok(r.status === 400, "achievement-only item cannot be bought");
r = await s1("/avatar", { body: { hat: "hat_cap" } });
ok(r.status === 403, "cannot equip an item not owned");
const buys = await Promise.all([1, 2, 3].map(() => s1("/shop/buy", { body: { itemId: "hat_cap" } })));
ok(buys.filter((b) => b.status === 200).length === 1, "parallel duplicate purchase → bought once");
home = (await s1("/student/home")).data;
ok(home.student.coins === bal - 150, `150 coins deducted once (${bal} → ${home.student.coins})`);
r = await s1("/avatar", { body: { hat: "hat_cap", base: "cat", hairColor: "#7c3aed" } });
ok(r.status === 200 && r.data.hat === "hat_cap" && r.data.base === "cat", "purchased cap equipped + appearance saved");
r = await s1("/student/coins");
ok(r.data.some((t) => t.amount === -150 && t.activity.includes("Topi")), "purchase recorded in coin history");

step("11–12. Student 1 logs out; Student 2 sees a separate profile");
await s1("/auth/logout", { method: "POST" });
r = await s1("/student/home");
ok(r.status === 401, "logged out student cannot access data");
r = await s2("/auth/student", { body: { username: "adam", pin: "5678" } });
ok(r.status === 200, "student 2 logs in");
r = await s2("/student/home");
ok(r.data.student.fullName === "Adam Haris" && r.data.student.year === 5 && r.data.student.coins === 0, "student 2 has own profile, Year 5, 0 coins");
r = await s2("/shop");
ok(!r.data.items.find((i) => i.id === "hat_cap").owned && r.data.avatar.hat === null, "student 2 has own separate inventory");

step("Data isolation between students");
r = await s2(`/session/${ex.id}`);
ok(r.status === 404, "student 2 cannot read student 1's exam");
r = await s2(`/session/${pr2.id}/answer`, { body: { idx: 0, answer: "x" } });
ok(r.status === 404, "student 2 cannot answer in student 1's session");
r = await s2(`/session/${pr2.id}/finish`, { method: "POST" });
ok(r.status === 404, "student 2 cannot finish student 1's session");
r = await s2("/parent/overview");
ok(r.status === 401, "student cannot access parent APIs");
r = await s2(`/parent/students/${aina}`);
ok(r.status === 401, "student cannot read sibling analytics");
r = await s2("/session/start", { body: { mode: "exam", subject: "mt", count: 10, year: 3 } });
const s2Qids = sessionQids(r.data.id);
const yr = db().questions.filter((q) => s2Qids.includes(q.id)).map((q) => q.year);
ok(yr.every((y) => y === 5), "exam ignores requested year: student 2 only gets Year 5");
r = await s2("/session/start", { body: { mode: "practice", subject: "mt", year: 6 } });
ok(r.status === 403, "cannot practise a higher year than enrolled");

step("13–16. Parent monitoring");
r = await parent("/parent/overview");
ok(r.data.children.length === 2, "parent sees both children");
const ainaSum = r.data.children.find((c) => c.id === aina);
ok(ainaSum.answered >= 20 && ainaSum.examsTaken === 1 && ainaSum.avgExam === 100, "student 1 progress, exams and average visible");
r = await parent(`/parent/students/${aina}`);
ok(r.data.subjects.find((s) => s.subject === "mt").attempted > 0, "subject analytics available");
ok(r.data.exams.length === 1 && r.data.activity.length >= 2, "exam results and activity history visible");
ok(r.data.coins.transactions.length > 5 && r.data.purchases.some((p) => p.itemId === "hat_cap") && r.data.equipped.includes("hat_cap"), "coin transactions, purchases and equipped items visible");
r = await parent(`/parent/exams/${ex.id}`);
ok(r.status === 200 && r.data.review.length === 10, "parent can review exam attempt");
r = await parent("/parent/activity?mode=exam");
ok(r.data.length >= 1 && r.data.every((a) => a.mode === "exam"), "activity filter by mode works");
r = await parent("/parent/coins");
ok(r.data.some((t) => t.student === "Aina Sofea" && t.amount === -150), "all coin transactions incl. purchases visible");
r = await parent(`/parent/students/${adam}/coins`, { body: { amount: -50, reason: "test" } });
ok(r.status === 400, "parent adjustment cannot make balance negative");
r = await parent(`/parent/students/${adam}/coins`, { body: { amount: 75, reason: "Tolong ibu", bonus: true } });
ok(r.status === 200 && r.data.coins === 75, "parent bonus awarded");
r = await parent("/parent/reports?type=weekly");
ok(r.data.rows.length === 2, "weekly report generated");

step("Settings: daily coin limit & subject toggles");
await parent("/parent/settings", { method: "PATCH", body: { dailyCoinLimit: 20, enabledSubjects: ["mt", "bm", "en", "sn", "pi", "pm"] } });
r = await s2("/session/start", { body: { mode: "practice", subject: "sj" } });
ok(r.status === 403, "disabled subject cannot be started");
r = await s2("/session/start", { body: { mode: "practice", subject: "sn", count: 10 } });
const sq = sessionQids(r.data.id);
let earned = 0;
for (let i = 0; i < 5; i++) earned += (await s2(`/session/${r.data.id}/answer`, { body: { idx: i, answer: correctAnswer(sq[i]) } })).data.coins;
ok(earned === 20, `daily limit enforced: earned ${earned} of 50 possible (limit 20)`);

step("Question bank: CSV import");
r = await parent("/parent/questions/import", { body: { csv: 'year,subject,topic,subtopic,difficulty,type,question,options,answer,explanation\n2,mt,Wang,Tambah,1,mcq,"RM3 + RM4 = ?",RM7;RM6;RM8,RM7,"3+4=7"\n9,mt,X,Y,1,mcq,bad,a;b,a,x\n' } });
ok(r.data.added === 1 && r.data.errorCount === 1, "valid row imported, invalid row reported");

step("PIN brute-force lockout");
const bad = client();
for (let i = 0; i < 5; i++) await bad("/auth/student", { body: { username: "adam", pin: "0000" } });
r = await bad("/auth/student", { body: { username: "adam", pin: "5678" } });
ok(r.status === 429, "account locked after 5 wrong PINs (even correct PIN refused while locked)");

console.log(`\n${fail ? "❌" : "✅"} ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
