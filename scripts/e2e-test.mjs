// End-to-end API test of the full family journey + security / anti-farming checks.
// Usage: start the server with a fresh EDUQUEST_DATA_DIR, then:
//   BASE=http://localhost:3000 EDUQUEST_DATA_DIR=/path node scripts/e2e-test.mjs
// The test reads the DB file only to look up correct answers (like a teacher's answer key).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { identityText } from "../src/lib/qformat.ts";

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
      headers: { "Content-Type": "application/json", cookie, ...(opts.headers || {}) },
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
  ? JSON.parse(execFileSync("psql", [PG, "-At", "-c", "select (select json_object_agg(key, data) from eduquest_store)::jsonb || jsonb_build_object('questions', coalesce((select jsonb_agg(data order by position) from eduquest_questions), '[]'::jsonb))"], { encoding: "utf8", maxBuffer: 1 << 28 }))
  : JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
// One question by id (the full bank holds 21,000 questions, so it is not dumped for each answer).
const question = (qid) => PG
  ? JSON.parse(execFileSync("psql", [PG, "-At", "-c", `select data from eduquest_questions where id = '${qid.replace(/'/g, "")}'`], { encoding: "utf8" }))
  : db().questions.find((x) => x.id === qid);
function correctAnswer(qid) {
  const q = question(qid);
  if (q.type === "match") return JSON.stringify(Object.fromEntries(q.options.map((o) => o.split("=").map((s) => s.trim()))));
  if (q.type === "fill") return q.answer.split("~")[0];
  if (q.type === "order") return JSON.stringify(q.answer.split("~")[0].split(";")); // the quiz sends the placed items
  return q.answer;
}
const sessionQids = (sid) => db().sessions.find((s) => s.id === sid).items.map((i) => i.qid);

const parent = client(), s1 = client(), s2 = client(), anon = client();

step("1. Parent first-run setup & login");
let r = await anon("/auth/status");
ok(r.data.needsSetup === true, "fresh install requires setup");
r = await parent("/auth/setup", { body: { name: "Ibu Test", email: "parent@example.com", password: "supersecret1" } });
ok(r.status === 200, "parent account created");
r = await anon("/auth/signup", { body: { name: "Copycat", email: "PARENT@example.com", password: "supersecret1" } });
ok(r.status === 409, "sign-up with an existing email is refused");
r = await anon("/auth/signup", { body: { name: "Short", email: "short@example.com", password: "123" } });
ok(r.status === 400, "weak password refused at sign-up");
r = await anon("/auth/parent", { body: { email: "parent@example.com", password: "wrong-password" } });
ok(r.status === 401, "wrong parent password rejected");
r = await parent("/auth/parent", { body: { email: "parent@example.com", password: "supersecret1" } });
ok(r.status === 200, "parent logs in");

step("2–3. Parent creates two students with different years");
r = await parent("/parent/students", { body: { religiousSubject: "pi", fullName: "Aina Sofea", username: "aina", pin: "1234", year: 3 } });
ok(r.status === 200, "student 1 (Year 3) created");
const aina = r.data.id;
r = await parent("/parent/students", { body: { religiousSubject: "pi", fullName: "Adam Haris", username: "adam", pin: "5678", year: 5 } });
ok(r.status === 200, "student 2 (Year 5) created");
const adam = r.data.id;
r = await parent("/parent/students", { body: { religiousSubject: "pi", fullName: "Dup", username: "aina", pin: "1111", year: 1 } });
ok(r.status === 409, "duplicate username rejected");
r = await parent("/parent/students", { body: { religiousSubject: "pi", fullName: "Bad Pin", username: "badpin", pin: "12a4", year: 1 } });
ok(r.status === 400, "non-4-digit PIN rejected");
r = await parent("/parent/students", { body: { religiousSubject: "pi", fullName: "Budak B0D0H", pin: "1357", year: 1 } });
ok(r.status === 400 && r.data.code === "bad_language", "a child name with bad language is refused");
r = await parent("/parent/students", { body: { religiousSubject: "pi", fullName: "Ali", username: "stupidboy", pin: "1357", year: 1 } });
ok(r.status === 400 && r.data.code === "bad_language", "a username with bad language is refused");
r = await anon("/auth/signup", { body: { name: "Bangang", email: "rude@example.com", password: "supersecret1" } });
ok(r.status === 400 && r.data.code === "bad_language", "a parent name with bad language is refused");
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

step("Islamic Studies / Moral Education (parent's setting, used by Challenges)");
{
  const subjectsOf = (sid) => new Set(sessionQids(sid).map((q) => q.split("-")[0]));
  const start = async (body) => { const x = await s2("/session/start", { body }); return x.status === 200 ? subjectsOf(x.data.id) : new Set(["error " + x.status]); };
  const all = async () => { const out = new Set(); for (const kind of ["mixed", "ten", "perfect", "streak", "beat_clock"]) for (const s of await start({ mode: "challenge", kind })) out.add(s); for (const s of await start({ mode: "game", kind: "tf_speed" })) out.add(s); return out; };
  r = await parent("/parent/students", { body: { fullName: "No Choice", pin: "9753", year: 2 } });
  ok(r.status === 400 && r.data.code === "religious_subject", "a child profile cannot be created without choosing Islamic Studies or Moral Education (400)");
  r = await parent("/parent/students", { body: { fullName: "Bad Choice", pin: "9753", year: 2, religiousSubject: "art" } });
  ok(r.status === 400, "an unknown choice is refused (400)");
  r = await s2("/student/home");
  ok(r.data.student.religiousSubject === "pi" && !("challenge" in r.data), "Adam's profile says Islamic Studies; there is no choice for the child to make");
  let got = await all();
  ok(got.has("pi") && !got.has("pm"), "Islamic Studies: every challenge and the True/False game include Islamic Studies and no Moral Education");
  got = await start({ mode: "challenge", kind: "mixed", religiousSubject: "pm" });
  ok(got.has("pi") && !got.has("pm"), "the child cannot switch it from Challenges (a choice sent with the request is ignored)");
  r = await parent(`/parent/students/${adam}`, { method: "PATCH", body: { religiousSubject: "bogus" } });
  ok(r.status === 400, "parent: an invalid change is refused (400)");
  r = await parent(`/parent/students/${adam}`, { method: "PATCH", body: { religiousSubject: "pm" } });
  ok(r.status === 200 && r.data.religiousSubject === "pm", "parent changes Adam to Moral Education from the Parent Dashboard");
  got = await all();
  ok(got.has("pm") && !got.has("pi"), "Challenges follow the change at once: Moral Education and no Islamic Studies");
  ok(db().students.find((x) => x.id === aina).religiousSubject === "pi" && db().students.find((x) => x.id === adam).religiousSubject === "pm", "each child keeps their own setting (Aina: Islamic Studies, Adam: Moral Education), saved in the database");
  r = await parent(`/parent/students/${adam}`, { method: "PATCH", body: { fullName: "Adam Haris" } });
  ok(r.status === 200 && r.data.religiousSubject === "pm", "editing other profile fields keeps the setting");
  r = await parent(`/parent/students/${adam}`, { method: "PATCH", body: { religiousSubject: "pi" } });
  ok(r.status === 200 && (await all()).has("pi"), "changing back to Islamic Studies works the same way");
}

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
const p6 = sessionQids(r.data.id);
ok(r.status === 200 && db().questions.filter((q) => p6.includes(q.id)).every((q) => q.year === 6), "practice is open for every year up to Year 6 (Year 5 child practises Year 6)");
r = await s2("/session/start", { body: { mode: "practice", subject: "mt", year: 7 } });
ok(r.status === 403, "years outside 1–6 are refused");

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

step("Question Bank is not part of the Parent Dashboard");
for (const [path, init] of [["/parent/questions", undefined], ["/parent/questions", { body: { subject: "mt", year: 1, topic: "x", type: "tf", question: "x", answer: "true" } }], ["/parent/questions/import", { body: { csv: "a" } }]]) {
  r = await parent(path, init);
  ok(r.status === 404, `parent ${init ? "POST" : "GET"} ${path} no longer exists (${r.status})`);
}
r = await parent("/admin/questions");
ok(r.status === 401, "parent cannot open the Super Admin question bank API");
r = await parent("/parent/overview");
ok(r.data.plan?.tier === "normal" && r.data.plan.perSubject === 50, "a new family starts on the Normal tier (50 per subject)");

step("Multi-family: separate parent accounts are fully private");
const famB = client(), deviceB = client(), coB = client();
r = await famB("/auth/signup", { body: { name: "Bapa B", email: "familyb@example.com", password: "familyb-pass1" } });
ok(r.status === 200, "a second family can sign up");
r = await famB("/parent/overview");
ok(r.status === 200 && r.data.children.length === 0, "new family starts with no children (cannot see family A)");
r = await famB(`/parent/students/${aina}`);
ok(r.status === 404, "family B cannot view family A's child");
r = await famB(`/parent/students/${aina}`, { method: "PATCH", body: { pin: "0000", pinConfirm: "0000" } });
ok(r.status === 404, "family B cannot change family A's child PIN");
r = await famB(`/parent/students/${aina}?confirm=Aina%20Sofea`, { method: "DELETE" });
ok(r.status === 404, "family B cannot delete family A's child");
r = await famB("/parent/shop/top_tee_red", { method: "PATCH", body: { price: 1 } });
const ainaAgain = client();
await ainaAgain("/auth/student", { body: { username: "aina", pin: "1234" } });
r = await ainaAgain("/shop");
ok(r.data.items.find((i) => i.id === "top_tee_red").price !== 1, "family B's shop price change does not affect family A");

step("Child profiles: add with avatar, PIN confirmation, unique PIN");
r = await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Hana B", year: 2, pin: "2468", pinConfirm: "2469" } });
ok(r.status === 400, "mismatched PIN confirmation refused");
r = await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Hana B", year: 2, pin: "2468", pinConfirm: "2468", avatar: { base: "nope" } } });
ok(r.status === 400, "invalid avatar refused");
r = await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Hana B", year: 2, pin: "2468", pinConfirm: "2468", avatar: { base: "bunny", skin: 2, hairColor: "#c2410c", hair: "hair_tudung" } } });
ok(r.status === 200 && r.data.avatar.base === "bunny" && r.data.avatar.hair === "hair_tudung", "child created without username, with chosen avatar");
const hana = r.data.id;
r = await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Irfan B", year: 7, pin: "1357", pinConfirm: "1357" } });
ok(r.status === 400, "school level outside Standard 1–6 refused");
r = await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Irfan B", year: 4, pin: "2468", pinConfirm: "2468" } });
ok(r.status === 409, "sibling cannot reuse an existing PIN");
r = await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Irfan B", year: 4, pin: "1357", pinConfirm: "1357" } });
const irfan = r.data.id;
ok(r.status === 200, "second child created");
r = await famB(`/parent/students/${irfan}`, { method: "PATCH", body: { fullName: "Irfan Bin B", year: 5, avatar: { base: "robot" } } });
ok(r.status === 200 && r.data.fullName === "Irfan Bin B" && r.data.year === 5 && r.data.avatar.base === "robot", "parent edits child name, level and avatar");

step("Child login: choose profile + PIN (device linked by parent login)");
r = await anon("/auth/student", { body: { studentId: hana, pin: "2468" } });
ok(r.status === 401 && r.data.code === "device_not_linked", "profile login refused on a device no parent has linked");
r = await deviceB("/auth/parent", { body: { email: "familyb@example.com", password: "familyb-pass1" } });
await deviceB("/auth/logout", { method: "POST" });
r = await deviceB("/auth/family");
ok(r.data.linked && r.data.students.length === 2 && r.data.students.every((k) => k.id && k.name && k.avatar && k.year) && !r.data.students.some((k) => k.id === aina), "linked device lists only family B's profiles (name, avatar, level)");
r = await deviceB("/auth/student", { body: { studentId: aina, pin: "1234" } });
ok(r.status === 401, "family A's child cannot log in through family B's device");
r = await deviceB("/auth/student", { body: { studentId: hana, pin: "1357" } });
ok(r.status === 401, "sibling's PIN does not open another child's profile");
r = await deviceB("/auth/student", { body: { studentId: hana, pin: "2468" } });
ok(r.status === 200, "child logs in with profile + own PIN only");
r = await deviceB("/student/home");
ok(r.data.student.id === hana && r.data.student.coins === 0, "child sees own separate profile");
r = await deviceB("/session/start", { body: { mode: "practice", subject: "mt" } });
const hq = sessionQids(r.data.id);
for (let i = 0; i < 3; i++) await deviceB(`/session/${r.data.id}/answer`, { body: { idx: i, answer: correctAnswer(hq[i]) } });
r = await deviceB("/student/home");
ok(r.data.student.coins >= 30, "child's progress and coins are saved to the database");
r = await famB(`/parent/students/${irfan}`, { method: "PATCH", body: { pin: "9999", pinConfirm: "9999" } });
ok(r.status === 200, "parent resets a child's PIN");
await deviceB("/auth/logout", { method: "POST" });
r = await deviceB("/auth/student", { body: { studentId: irfan, pin: "1357" } });
ok(r.status === 401, "old PIN stops working after reset");
r = await deviceB("/auth/student", { body: { studentId: irfan, pin: "9999" } });
ok(r.status === 200, "new PIN works");

step("Parent monitoring, reports, second parent, removing a child");
r = await famB(`/parent/students/${hana}`);
ok(r.status === 200 && r.data.child.answered >= 3 && r.data.child.coins >= 30, "parent sees child's coins and answers");
r = await famB("/parent/reports?type=daily");
ok(r.status === 200 && /^Daily/.test(r.data.title) && r.data.rows.some((x) => x.Child === "Hana B" && x["Questions answered"] >= 3), "daily progress report includes today's activity");
r = await famB("/parent/parents", { body: { name: "Ibu B", email: "ibub@example.com", password: "ibub-pass12" } });
ok(r.status === 200, "main parent adds a second parent");
r = await coB("/auth/parent", { body: { email: "ibub@example.com", password: "ibub-pass12" } });
r = await coB("/parent/overview");
ok(r.data.children.length === 2, "second parent sees the same children");
r = await famB(`/parent/students/${hana}?confirm=wrong`, { method: "DELETE" });
ok(r.status === 400, "removal needs the child's name typed as confirmation");
r = await famB(`/parent/students/${hana}?confirm=hana%20b`, { method: "DELETE" });
ok(r.status === 200, "parent removes a child profile");
const afterDel = db();
ok(!afterDel.students.some((x) => x.id === hana) && !afterDel.coinTx.some((t) => t.studentId === hana) && !afterDel.attempts.some((t) => t.studentId === hana) && !afterDel.sessions.some((t) => t.studentId === hana), "removed child's progress, coins and sessions are deleted");
r = await deviceB("/auth/family");
ok(r.data.students.length === 1, "removed child disappears from the profile screen");

step("Owner Control Panel (/admin): security and live numbers");
const BROWSER = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" };
r = await anon("/admin/stats");
ok(r.status === 401, "anonymous visitor cannot read owner stats");
r = await famB("/admin/stats");
ok(r.status === 401, "logged-in parent cannot read owner stats");
r = await deviceB("/admin/stats");
ok(r.status === 401, "logged-in child cannot read owner stats");
r = await famB("/admin/login", { body: { email: "familyb@example.com", password: "familyb-pass1" } });
ok(r.status === 401 || r.status === 503, "parent credentials do not work as owner login");
const ADMIN_EMAIL = process.env.ADMIN_EMAIL, ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  r = await anon("/admin/session");
  ok(r.data.configured === false, "owner login reports 'not set up' when ADMIN_EMAIL/ADMIN_PASSWORD are missing");
} else {
  const owner = client(), v1 = client(), v2 = client(), bot = client();
  r = await owner("/admin/login", { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD + "x" } });
  ok(r.status === 401, "wrong owner password rejected");
  r = await owner("/admin/login", { body: { email: ADMIN_EMAIL.toUpperCase(), password: ADMIN_PASSWORD } });
  ok(r.status === 200, "owner logs in");
  r = await owner("/admin/stats");
  const snap = db();
  const playedIds = new Set(snap.sessions.filter((x) => snap.students.some((s) => s.id === x.studentId) && (x.status === "finished" || Object.keys(x.answers).length)).map((x) => x.studentId));
  ok(r.status === 200 && r.data.parentsRegistered === snap.parents.length && r.data.childrenRegistered === snap.students.length && r.data.childrenPlayed === playedIds.size && r.data.websiteVisitors === (snap.visitors || []).length, `owner sees real database counts (parents ${r.data.parentsRegistered}, children ${r.data.childrenRegistered}, played ${r.data.childrenPlayed}, visitors ${r.data.websiteVisitors})`);
  ok(r.data.childrenPlayed < r.data.childrenRegistered, "children who never played are not counted as 'played'");
  const fb = r.data.families.find((f) => f.name === "Bapa B");
  ok(fb && fb.children.length === snap.students.filter((s) => s.parentId === fb.id).length && fb.children.some((c) => c.name === "Irfan Bin B"), "owner sees each parent's name, number of children and children's names");
  const fa = r.data.families.find((f) => f.name === "Ibu Test");
  const ainaRow = fa && fa.children.find((c) => c.name.startsWith("Aina"));
  const ainaSecs = snap.sessions.filter((x) => x.studentId === ainaRow?.id && (x.status === "finished" || Object.keys(x.answers).length)).reduce((a, x) => a + Math.max(0, Math.min(Math.round((Date.parse(x.finishedAt || x.lastActivityAt) - Date.parse(x.startedAt)) / 1000), 10800)), 0);
  ok(ainaRow && ainaRow.playSec === ainaSecs && ainaRow.lastPlayed && fa.totalPlaySec === fa.children.reduce((a, c) => a + c.playSec, 0), `owner sees time played per child (Aina ${ainaRow?.playSec}s, matches database)`);
  ok(!r.data.families.some((f) => f.name === "Ibu B"), "second parents are not listed as separate families");
  ok(r.data.families.every((f) => ["normal", "premium", "pro"].includes(f.tier)), "owner sees each parent's Question Bank tier");

  // ----- Question Bank tiers (Super Admin only) -----
  for (const [who, c] of [["parent", famB], ["child", deviceB], ["visitor", anon]]) {
    const a = await c("/admin/questions"), b = await c("/admin/questions", { body: { subject: "mt", year: 1, topic: "x", type: "tf", question: "hack", answer: "true" } });
    const t = await c(`/admin/parents/${fb.id}/tier`, { method: "PATCH", body: { tier: "pro" } });
    ok(a.status === 401 && b.status === 401 && t.status === 401, `${who} cannot list, add questions or change tiers (401)`);
  }
  // Every bank (subject × school year) is fully populated from the database: Normal 50, Premium 200, Pro 500.
  r = await owner("/admin/questions/summary");
  ok(r.data.rows.length === r.data.subjects.length * r.data.years.length && r.data.years.join() === "1,2,3,4,5,6", `one bank per subject per school year (${r.data.subjects.length} subjects × ${r.data.years.length} years = ${r.data.rows.length} banks)`);
  ok(r.data.limits.normal === 50 && r.data.limits.premium === 200 && r.data.limits.pro === 500, "tier limits are 50 / 200 / 500 per subject, per school year");
  const notFull = r.data.rows.filter((x) => x.available.normal !== 50 || x.available.premium !== 200 || x.available.pro !== 500);
  ok(notFull.length === 0, `every bank shows 50/50, 200/200, 500/500 (${r.data.rows.length - notFull.length}/${r.data.rows.length} full${notFull.length ? ": " + notFull.slice(0, 3).map((x) => x.subject + x.year).join(",") : ""})`);
  ok(r.data.rows.every((x) => x.normal === 50 && x.normal + x.premium === 200 && x.normal + x.premium + x.pro === 500), "the counts come from stored questions: 50 Normal + 150 Premium + 300 Pro in each bank");
  {
    const all = db().questions.filter((q) => !q.ownerId && q.enabled), seenText = new Set();
    let dup = 0;
    // Same rule as the server: picture questions may share wording when their pictures differ.
    for (const q of all) { const k = `${q.subject}|${q.year}|${identityText(q).toLowerCase()}`; if (seenText.has(k)) dup++; seenText.add(k); }
    ok(all.length === 42 * 500 && dup === 0, `${all.length} questions stored, no question repeated inside a bank`);
    const bad = all.filter((q) => (q.type === "mcq" && (!q.options.includes(q.answer) || new Set(q.options).size !== q.options.length)) || (q.type === "tf" && !["true", "false"].includes(q.answer)));
    ok(bad.length === 0, "every stored question has a valid answer (MCQ answer is one of its distinct options)");
    // Questions are spread evenly over each bank's topics, in every tier (Normal, Normal+Premium, all).
    const spread = {};
    for (const q of all) for (const [t, ranks] of [["normal", ["normal"]], ["premium", ["normal", "premium"]], ["pro", ["normal", "premium", "pro"]]]) if (ranks.includes(q.tier || "normal")) { const b = (spread[`${q.subject}${q.year} ${t}`] ??= {}); b[q.topic] = (b[q.topic] || 0) + 1; }
    // A topic that has run out of different questions keeps what it has (no near-repeats to pad it);
    // the topics that still have questions share the rest evenly, and no topic takes over a bank.
    const uneven = Object.entries(spread).filter(([k, c]) => { const v = Object.values(c), total = v.reduce((a, b) => a + b, 0), max = Math.max(...v); return max > total / 2 && v.length > 1; });
    ok(uneven.length === 0, `topics are spread over every bank and tier (no topic takes more than half)${uneven.length ? ": " + uneven.slice(0, 3).map(([k, c]) => k + " " + JSON.stringify(c)).join("; ") : ""}`);
    const sceneSeen = new Map(), repeats = [];
    for (const q of all) {
      if (["order", "spot", "match", "numberline"].includes(q.type) || q.extra?.visual || q.extra?.passage || q.extra?.opt || q.extra?.image || q.extra?.line) continue;
      const k = `${q.subject}${q.year}|` + q.question.replace(/\b(Ali|Aina|Mei Ling|Kumar|Siti|Ah Kow|Devi|Farid|Nurul|Jason|Priya|Hakim|Daniel|Arif|Wei Jie|Hafiz|Jessica|Rajesh|Farah|Amir|Li Ying|Ravi|Aisyah|Sofia)\b/g, "{n}").toLowerCase();
      if (sceneSeen.has(k)) repeats.push(q.question); else sceneSeen.set(k, q.id);
    }
    ok(repeats.length === 0, `no question repeats in a bank with only a different child's name${repeats.length ? ": " + repeats.slice(0, 2).join(" / ") : ""}`);
  }
  r = await owner("/admin/questions?subject=mt&year=3");
  ok(r.status === 200 && r.data.length === 500 && ["normal", "premium", "pro"].every((t) => r.data.some((q) => q.tier === t)), "owner lists the Maths Year 3 bank (500 questions in three tiers)");
  const mt3 = r.data;
  // A full bank refuses more questions in every tier.
  for (const tier of ["normal", "premium", "pro"]) {
    r = await owner("/admin/questions", { body: { subject: "mt", year: 3, topic: "Full", subtopic: "x", difficulty: 1, type: "tf", question: `Full bank ${tier}: 1 + 1 = 2`, answer: "true", explanation: "x", tier } });
    ok(r.status === 409 && r.data.code === "tier_full", `a full bank refuses a new ${tier} question`);
  }
  const csv = "year,subject,topic,subtopic,type,question,options,answer,explanation\n" + Array.from({ length: 3 }, (_, i) => `3,mt,Isi,Isi,tf,"Fill ${i}: ${i} + 1 = ${i + 1}",,true,x`).join("\n");
  r = await owner("/admin/questions/import", { body: { csv, tier: "normal" } });
  ok(r.data.added === 0 && r.data.errorCount === 3 && /Normal is full/.test(r.data.errors[0]), "CSV import into a full bank adds nothing");
  r = await owner(`/admin/questions/${mt3.find((q) => q.tier === "premium").id}`, { method: "PATCH", body: { tier: "normal" } });
  ok(r.status === 409, "a question cannot be moved into a full tier");
  // Switching a question off frees its place; the owner can then add another one.
  const swap = async (tier, topic, question) => {
    const off = mt3.find((q) => q.tier === tier && q.enabled && !q.question.startsWith("Tier"));
    await owner(`/admin/questions/${off.id}`, { method: "PATCH", body: { enabled: false } });
    const add = await owner("/admin/questions", { body: { subject: "mt", year: 3, topic, subtopic: "x", difficulty: 1, type: "tf", question, answer: "true", explanation: "x", tier } });
    return { off, add };
  };
  let sw = await swap("premium", "Tier Premium Topic", "Premium only: 2 + 2 = 4");
  ok(sw.add.status === 200 && sw.add.data.tier === "premium", "after switching one Premium question off, the owner adds a Premium question");
  const premQ = sw.add.data.id;
  r = await owner(`/admin/questions/${sw.off.id}`, { method: "PATCH", body: { enabled: true } });
  ok(r.status === 409, "switching a question back on in a full bank is refused");
  sw = await swap("pro", "Tier Pro Topic", "Pro only: 3 + 3 = 6");
  const proQ = sw.add.data.id;
  ok(sw.add.status === 200, "owner adds a Pro question the same way");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 7, topic: "x", subtopic: "x", difficulty: 1, type: "tf", question: "Year 7?", answer: "true", explanation: "x" } });
  ok(r.status === 400, "questions must belong to a school year (1–6)");
  r = await owner("/admin/questions/summary");
  const sm = r.data.rows.find((x) => x.subject === "mt" && x.year === 3), sm4 = r.data.rows.find((x) => x.subject === "mt" && x.year === 4);
  ok(sm.available.pro === 500 && sm.inactive === 2, "summary shows the bank still full, with 2 questions switched off");
  ok(sm4.available.normal === 50 && sm4.available.pro === 500 && sm4.inactive === 0, "changes in Maths Year 3 do not touch Maths Year 4 (separate banks)");
  if (PG) {
    const q = (sql) => execFileSync("psql", [PG, "-At", "-c", sql], { encoding: "utf8" }).trim();
    ok(q("select count(*) from eduquest_store where key = 'questions'") === "0" && Number(q("select count(*) from eduquest_questions")) === db().questions.length, "questions are stored one row per question in eduquest_questions");
    ok(q("select count(*) from (select subject, year from eduquest_questions where enabled group by subject, year having count(*) = 500 and count(*) filter (where tier = 'normal') = 50 and count(*) filter (where tier = 'premium') = 150) b") === "42", "database rows: all 42 banks hold 50 Normal + 150 Premium + 300 Pro active questions");
    ok(q("select count(*) from pg_indexes where indexname = 'eduquest_questions_bank_idx'") === "1", "questions are indexed by subject, year and tier");
  }

  // Family A ("Ibu Test", child Aina in Year 3) is on Normal.
  const home = async () => (await ainaAgain("/student/home")).data.subjects.find((x) => x.id === "mt").total;
  ok(await home() === 50, "Normal family's child gets 50 Maths questions for her year");
  r = await ainaAgain("/session/start", { body: { mode: "practice", subject: "mt", topic: "Tier Premium Topic" } });
  ok(r.status === 400, "Normal child cannot start a session with Premium questions (backend refuses)");
  r = await ainaAgain("/student/topics?subject=mt");
  ok(!r.data.some((t) => t.topic.startsWith("Tier ")), "Premium/Pro topics are not even listed for a Normal child");
  r = await owner(`/admin/parents/${fa.id}/tier`, { method: "PATCH", body: { tier: "premium" } });
  ok(r.status === 200 && r.data.tier === "premium", "owner assigns Premium to family A");
  ok(await home() === 200, "children inherit the parent's tier immediately (200 Maths questions)");
  r = await ainaAgain("/session/start", { body: { mode: "practice", subject: "mt", topic: "Tier Premium Topic" } });
  ok(r.status === 200 && r.data.questions.length === 1 && r.data.questions[0].id === premQ, "Premium child now gets the Premium question");
  r = await ainaAgain("/session/start", { body: { mode: "practice", subject: "mt", topic: "Tier Pro Topic" } });
  ok(r.status === 400, "Premium child still cannot get Pro questions");
  r = await parent("/parent/overview");
  ok(r.data.plan.tier === "premium" && r.data.plan.perSubject === 200, "parent dashboard shows the plan the owner assigned (view only)");
  r = await owner(`/admin/parents/${fa.id}/tier`, { method: "PATCH", body: { tier: "gold" } });
  ok(r.status === 400, "unknown tier refused");
  r = await owner(`/admin/parents/${fa.id}/tier`, { method: "PATCH", body: { tier: "pro" } });
  ok(await home() === 500, "Pro gets all 500 Maths questions (Normal + Premium + Pro)");
  r = await owner(`/admin/parents/${fa.id}/tier`, { method: "PATCH", body: { tier: "normal" } });
  ok(await home() === 50, "owner can move a family back down at any time");

  // ----- Tier per family + per-child tier override. The school year is the parent's choice (child profile). -----
  for (const [who, c] of [["parent", parent], ["child", ainaAgain]]) {
    const x = await c(`/admin/students/${ainaRow.id}/access`, { method: "PATCH", body: { tier: "pro" } });
    ok(x.status === 401, `${who} cannot change a child's tier`);
  }
  r = await owner(`/admin/parents/${fa.id}/access`, { method: "PATCH", body: { years: [1] } });
  ok(r.status === 404, "the owner has no school-year control any more (route removed)");
  r = await owner(`/admin/parents/${fa.id}/tier`, { method: "PATCH", body: { tier: "pro" } });
  ok(r.status === 200 && r.data.tier === "pro" && !("years" in r.data), "owner assigns family A: Pro tier");
  const famA = async () => (await owner("/admin/stats")).data.families.find((f) => f.id === fa.id);
  let A = await famA();
  const aina2 = A.children.find((c) => c.name.startsWith("Aina")), adam2 = A.children.find((c) => c.name.startsWith("Adam"));
  const enabledA = (await parent("/parent/settings")).data.enabledSubjects.length;
  ok(!("years" in A) && !("years" in aina2.access), "admin data has no school-year selection");
  ok(aina2.access.tier === "pro" && aina2.access.perSubject === 500 && aina2.access.entitled === enabledA * 500 && aina2.access.available === enabledA * 500, `Pro = ${enabledA} subjects × 500 = ${aina2.access.entitled} questions for the child's year, all in the bank (500 PER subject)`);
  ok(adam2.access.tier === "pro" && adam2.access.from.tier === "parent", "every child of the parent inherits the tier (Adam too)");
  r = await ainaAgain("/student/home");
  ok(r.data.access.mainYear === 3 && r.data.subjects.every((x) => x.total === 500), "the child plays her own year (Year 3, set by the parent): 500 questions in each subject");
  r = await ainaAgain("/student/home");
  ok(r.data.access.years.join() === "1,2,3,4,5,6", "practice offers Year 1 to Year 6");
  r = await ainaAgain("/session/start", { body: { mode: "practice", subject: "bm" } });
  const y3q = sessionQids(r.data.id);
  ok(r.status === 200 && db().questions.filter((q) => y3q.includes(q.id)).every((q) => q.year === 3 && q.subject === "bm"), "child plays Year 3 questions");
  r = await owner(`/admin/students/${adam2.id}/access`, { method: "PATCH", body: { tier: "normal" } });
  ok(r.status === 200, "owner sets a tier override for one child (Adam: Normal)");
  A = await famA();
  const adam3 = A.children.find((c) => c.id === adam2.id), aina3 = A.children.find((c) => c.id === aina2.id);
  ok(adam3.access.tier === "normal" && adam3.access.from.tier === "child" && adam3.access.entitled === enabledA * 50, "the override applies to that child only");
  ok(aina3.access.tier === "pro", "siblings keep the parent's tier");
  r = await owner(`/admin/students/${adam2.id}/access`, { method: "PATCH", body: { tier: "gold" } });
  ok(r.status === 400, "unknown tier refused for a child");
  r = await owner(`/admin/students/${adam2.id}/access`, { method: "PATCH", body: { tier: null } });
  A = await famA();
  ok(A.children.find((c) => c.id === adam2.id).access.from.tier === "parent" && !A.children.find((c) => c.id === adam2.id).override, "removing the override makes the child inherit again");
  r = await owner(`/admin/parents/${fa.id}/tier`, { method: "PATCH", body: { tier: "normal" } });
  r = await owner(`/admin/questions/${proQ}`, { method: "DELETE" });
  r = await owner("/admin/questions?subject=mt&year=3&tier=pro");
  ok(r.status === 200 && !r.data.some((q) => q.id === proQ), "owner deletes a question");

  step("Picture library and visual question formats (Super Admin only)");
  const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  for (const [who, c] of [["anonymous", anon], ["parent", parent], ["child", s1]]) {
    const st = await Promise.all([c("/admin/images"), c("/admin/images", { body: { data: PNG } }), c("/admin/drafts"), c("/admin/ai/status"), c("/admin/drafts/generate", { body: { subject: "mt", year: 1, topic: "x" } })]);
    ok(st.every((x) => x.status === 401), `${who} cannot use the picture library or AI drafts (401)`);
  }
  r = await owner("/admin/images", { body: { data: PNG, name: "Dot", alt: "A dot" } });
  ok(r.status === 200 && /^img_/.test(r.data.id) && r.data.mime === "image/png" && r.data.width === 1, "owner uploads a PNG (type and size read from the file itself)");
  const imgId = r.data.id;
  r = await owner("/admin/images", { body: { data: "data:image/svg+xml;base64," + Buffer.from("<svg onload='alert(1)'/>").toString("base64") } });
  ok(r.status === 400, "SVG (could carry scripts) is refused");
  r = await owner("/admin/images", { body: { data: Buffer.alloc(800 * 1024, 1).toString("base64") } });
  ok(r.status === 413, "a picture over the size limit is refused");
  let img = await fetch(BASE + "/api/img/" + imgId);
  ok(img.status === 200 && img.headers.get("content-type") === "image/png" && (await img.arrayBuffer()).byteLength > 50, "anyone can view a library picture (children's questions show it)");
  ok((await fetch(BASE + "/api/img/img_doesnotexist1")).status === 404 && (await fetch(BASE + "/api/img/..%2F..%2Fetc")).status === 404, "unknown or malformed picture ids give 404");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 2, topic: "Gambar", subtopic: "x", difficulty: 1, type: "mcq", question: "E2E: which picture is red?", options: "Merah;Biru;Hijau", answer: "Merah", explanation: "x", enabled: false, extra: { image: imgId, imageAlt: "dot", optImg: [imgId, null, null], kbat: true, std: "E2E" } } });
  ok(r.status === 200 && r.data.extra.image === imgId && r.data.extra.optImg[0] === imgId, "owner adds a question with a picture and option pictures");
  const picQ = r.data.id;
  r = await owner("/admin/questions", { body: { subject: "mt", year: 2, topic: "Gambar", subtopic: "x", difficulty: 1, type: "mcq", question: "E2E: missing picture", options: "A;B", answer: "A", explanation: "x", enabled: false, extra: { image: "img_notinlibrary1" } } });
  ok(r.status === 400, "a picture that is not in the library is refused");
  for (const [field, val] of [["question", "Siapakah yang bodoh?"], ["options", "pandai;b o d o h;rajin"], ["explanation", "You are stupid"], ["topic", "Sial"]]) {
    const body = { subject: "bm", year: 2, topic: "Kosa Kata", subtopic: "x", difficulty: 1, type: "mcq", question: "E2E: pilih perkataan", options: "pandai;rajin;tekun", answer: "pandai", explanation: "x", enabled: false };
    body[field] = val;
    if (field === "options") body.answer = "pandai";
    r = await owner("/admin/questions", { body });
    ok(r.status === 400 && /Unsuitable word/.test(r.data.error), `a question with bad language in its ${field} is refused`);
  }
  r = await owner("/admin/questions", { body: { subject: "pi", year: 3, topic: "Najis", subtopic: "x", difficulty: 1, type: "tf", question: "E2E: Anjing dan babi tergolong dalam najis mughallazah.", answer: "true", explanation: "x", enabled: false } });
  ok(r.status === 200, "ordinary words that look similar are still allowed (anjing, babi in a najis lesson)");
  r = await owner("/admin/images", { body: { data: PNG, name: "bodoh" } });
  ok(r.status === 400 && r.data.code === "bad_language", "a picture name with bad language is refused");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 1, topic: "Membilang", subtopic: "x", difficulty: 1, type: "mcq", question: "E2E: how many apples?", options: "4;5;6", answer: "6", explanation: "x", enabled: false, extra: { visual: { k: "count", items: [{ e: "🍎", n: 5 }] }, check: "count" } } });
  ok(r.status === 400 && /5/.test(r.data.error), "a picture that does not match the answer is refused (5 apples drawn, answer 6)");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 1, topic: "Susun", subtopic: "x", difficulty: 1, type: "order", question: "E2E: order from smallest", options: "2;7;9", answer: "", explanation: "x", enabled: false } });
  ok(r.status === 200 && r.data.answer === "2;7;9", "owner adds a 'put in order' question");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 1, topic: "Garis", subtopic: "x", difficulty: 1, type: "numberline", question: "E2E: tap 7", options: "", answer: "7", explanation: "x", enabled: false } });
  ok(r.status === 400, "a number line question without a line is refused");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 1, topic: "Garis", subtopic: "x", difficulty: 1, type: "numberline", question: "E2E: tap 7", options: "", answer: "7", explanation: "x", enabled: false, extra: { line: { min: 0, max: 10, step: 1 } } } });
  ok(r.status === 200, "owner adds a number line question");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 1, topic: "Salah", subtopic: "x", difficulty: 1, type: "spot", question: "E2E: tap the mistake", options: "2+2=4;3+3=7;4+4=8", answer: "1", explanation: "x", enabled: false } });
  ok(r.status === 200, "owner adds a 'spot the mistake' question");
  r = await owner("/admin/questions", { body: { subject: "mt", year: 1, topic: "Salah", subtopic: "x", difficulty: 1, type: "spot", question: "E2E: tap the mistake 2", options: "a;b;c", answer: "5", explanation: "x", enabled: false } });
  ok(r.status === 400, "spot-the-mistake answer must point at one of the parts");
  r = await owner("/admin/images/" + imgId + "/replace", { body: { data: PNG } });
  ok(r.status === 200 && r.data.version === 2 && r.data.name === "Dot", "owner replaces a picture (same id, questions update, name kept)");
  r = await owner("/admin/images");
  ok(r.status === 200 && r.data.find((m) => m.id === imgId)?.used === 1, "library shows how many questions use each picture");
  r = await owner("/admin/images/" + imgId, { method: "DELETE" });
  ok(r.status === 409 && r.data.code === "image_in_use", "removing a picture in use asks for confirmation");
  r = await owner("/admin/images/" + imgId + "?force=1", { method: "DELETE" });
  ok(r.status === 200 && r.data.questionsUpdated === 1, "confirmed removal takes the picture off its questions");
  r = await owner("/admin/questions?subject=mt&year=2&q=E2E: which picture");
  ok(r.data[0]?.id === picQ && !r.data[0].extra.image && !r.data[0].extra.optImg && r.data[0].extra.kbat === true, "the question keeps working without the picture (other details kept)");
  ok((await fetch(BASE + "/api/img/" + imgId)).status === 404, "removed picture is gone");

  step("AI question drafts: never published without Super Admin approval");
  r = await owner("/admin/ai/status");
  ok(r.status === 200 && typeof r.data.configured === "boolean", "AI status is reported honestly (connected or not)");
  if (!r.data.configured) {
    r = await owner("/admin/drafts/generate", { body: { subject: "mt", year: 1, topic: "Membilang", count: 3 } });
    ok(r.status === 503 && r.data.code === "ai_not_configured" && /ANTHROPIC_API_KEY/.test(r.data.error), "without ANTHROPIC_API_KEY, generation says exactly what to set (no fake questions)");
    r = await owner("/admin/drafts");
    ok(r.status === 200 && r.data.drafts.length === 0, "no drafts were made up");
  } else {
    r = await owner("/admin/drafts/generate", { body: { subject: "mt", year: 1, topic: "x", difficulty: 9 } });
    ok(r.status === 400, "invalid generation settings are refused");
    r = await owner("/admin/drafts/generate", { body: { subject: "mt", year: 1, topic: "Membilang", std: "Membilang objek", difficulty: 1, format: "count_select", tier: "premium", count: 3 } });
    ok(r.status === 200 && r.data.drafts.length === 3, `owner generates drafts (AI called outside the store lock)${r.status !== 200 ? " → " + r.status + " " + JSON.stringify(r.data) : ""}`);
    if (r.status !== 200) throw new Error("AI generation failed");
    const [dGood, dBad, dOrder] = r.data.drafts;
    ok(dGood.issues.length === 0 && dGood.q.extra.visual.k === "count" && dGood.q.extra.std && dGood.tier === "premium", "a good draft passes every check and keeps its metadata");
    ok(dBad.issues.some((i) => /5/.test(i)), "a draft whose picture does not match its answer is flagged");
    ok(dOrder.q.type === "order" && dOrder.issues.length === 0, "an ordering draft passes");
    r = await owner("/admin/questions?subject=mt&year=1&q=Mock AI");
    ok(r.data.length === 0, "drafts are NOT in the Question Bank (children never see them)");
    r = await owner(`/admin/drafts/${dBad.id}/approve`, { body: { enabled: false } });
    ok(r.status === 400 && r.data.code === "draft_invalid", "a draft with problems cannot be approved");
    r = await owner(`/admin/drafts/${dBad.id}`, { method: "PATCH", body: { answer: "5" } });
    ok(r.status === 200 && r.data.issues.length === 0, "owner edits the draft and it passes the checks");
    r = await owner(`/admin/drafts/${dBad.id}/approve`, { body: { enabled: false } });
    ok(r.status === 200 && r.data.question.tier === "premium" && r.data.question.extra.check === "count", "owner approves: question added to the bank with its tier and metadata");
    r = await owner(`/admin/drafts/${dBad.id}/approve`, { body: {} });
    ok(r.status === 409, "a draft cannot be approved twice");
    r = await owner(`/admin/drafts/${dOrder.id}/reject`, { body: { reason: "too easy" } });
    ok(r.status === 200 && r.data.status === "rejected", "owner rejects a draft");
    r = await owner(`/admin/drafts/${dOrder.id}/regenerate`, { body: {} });
    ok(r.status === 200 && r.data.status === "pending" && /baharu/.test(r.data.q.question), "owner regenerates a rejected draft: a new version waits for review");
    r = await owner("/admin/drafts?status=pending");
    ok(r.data.counts.approved === 1 && r.data.counts.pending === 2, "review queue counts are right");
    r = await owner("/admin/questions?subject=mt&year=1&q=Mock AI");
    ok(r.data.length === 1 && r.data[0].question.includes("epal"), "only the approved draft is in the bank");
  }

  const before = (await owner("/admin/stats")).data;
  await v1("/track/visit", { method: "POST", body: {}, headers: BROWSER });
  await v1("/track/visit", { method: "POST", body: {}, headers: BROWSER });
  await v2("/track/visit", { method: "POST", body: {}, headers: BROWSER });
  await bot("/track/visit", { method: "POST", body: {}, headers: { "User-Agent": "Googlebot/2.1" } });
  await famB("/parent/students", { body: { religiousSubject: "pi", fullName: "Zara B", year: 1, pin: "8642", pinConfirm: "8642" } });
  await anon("/auth/signup", { body: { name: "Parent C", email: "familyc@example.com", password: "familyc-pass1" } });
  r = await deviceB("/session/start", { body: { mode: "practice", subject: "mt" } });
  await deviceB(`/session/${r.data.id}/answer`, { body: { idx: 0, answer: "x" } });
  r = await owner("/admin/stats");
  ok(r.data.websiteVisitors === before.websiteVisitors + 2, "unique visitors: 2 new browsers counted once each, bot ignored");
  ok(r.data.parentsRegistered === before.parentsRegistered + 1 && r.data.childrenRegistered === before.childrenRegistered + 1, "registrations update the numbers immediately");
  ok(r.data.childrenPlayed === before.childrenPlayed + 1, "a child playing for the first time increases 'Children Played'");

  // ---------- Super Admin resets a parent's password ----------
  {
    const bOld = client(), bNew = client(), nosy = client();
    await bOld("/auth/parent", { body: { email: "familyb@example.com", password: "familyb-pass1" } });
    ok((await bOld("/parent/overview")).status === 200, "parent B is logged in on a device");
    const famRow = (await owner("/admin/stats")).data.families.find((f) => f.logins?.some((l) => l.email === "familyb@example.com"));
    const login = famRow?.logins.find((l) => l.email === "familyb@example.com");
    ok(!!login && !JSON.stringify(famRow).includes("scrypt"), "the owner sees each family's parent logins (emails), never a password or hash");
    ok((await bOld(`/admin/parents/${login.id}/reset-password`, { body: {} })).status === 401 && (await nosy(`/admin/parents/${login.id}/reset-password`, { body: {} })).status === 401, "parents and strangers cannot reset passwords");
    r = await owner(`/admin/parents/${login.id}/reset-password`, { body: {} });
    const temp = r.data.tempPassword;
    ok(r.status === 200 && /^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(temp || ""), "the owner resets the password and gets a temporary password (shown once)");
    ok(!JSON.stringify(db().parents).includes(temp), "the temporary password is stored only as a hash");
    ok((await bOld("/parent/overview")).status === 401, "the parent's earlier logins end at once");
    ok((await bNew("/auth/parent", { body: { email: "familyb@example.com", password: "familyb-pass1" } })).status === 401, "the old password stops working");
    r = await bNew("/auth/parent", { body: { email: "familyb@example.com", password: temp } });
    ok(r.status === 200 && r.data.mustChange === true, "the parent logs in with the temporary password and is told to choose a new one");
    r = await bNew("/parent/overview");
    ok(r.status === 403 && r.data.code === "must_change_password", "the dashboard stays closed until a new password is chosen (checked on the server)");
    ok((await bNew("/parent/password", { body: { currentPassword: temp, newPassword: temp, confirm: temp } })).status === 400, "the new password must differ from the temporary one");
    ok((await bNew("/parent/password", { body: { currentPassword: temp, newPassword: "familyb-pass1", confirm: "familyb-pass2" } })).status === 400, "the two new passwords must match");
    r = await bNew("/parent/password", { body: { currentPassword: temp, newPassword: "familyb-pass1", confirm: "familyb-pass1" } });
    ok(r.status === 200 && (await bNew("/parent/overview")).status === 200, "after choosing a new password the dashboard opens (still logged in)");
    ok(!(await owner("/admin/stats")).data.families.find((f) => f.id === famRow.id).logins.find((l) => l.id === login.id).mustChange, "the owner sees the temporary password has been replaced");
    const demoParent = db().parents.find((p) => p.demo);
    if (demoParent) ok((await owner(`/admin/parents/${demoParent.id}/reset-password`, { body: {} })).status === 404, "the demo family's password cannot be reset");
  }

  // ---------- private demo link ----------
  const stranger = client(), demoKid = client(), demoDad = client(), oldLink = client();
  r = await stranger("/admin/demo", { method: "POST", body: {} });
  ok(r.status === 401, "only the Super Admin can make a demo link");
  r = await stranger("/auth/demo", { body: { token: "x".repeat(32), year: 1 } });
  ok(r.status === 404, "demo cannot be opened before a link is made (or with a made-up link)");
  r = await owner("/admin/demo", { method: "POST", body: {} });
  const demoToken = r.data.token;
  ok(r.status === 200 && /^[A-Za-z0-9_-]{30,}$/.test(demoToken) && r.data.enabled, "Super Admin makes a demo link (long random secret)");
  r = await owner("/admin/demo");
  ok(r.data.enabled && !JSON.stringify(r.data).includes(demoToken), "the link's secret is not shown again (only a hash is stored)");
  const statsBeforeDemo = (await owner("/admin/stats")).data;
  r = await demoKid("/auth/demo", { body: { token: demoToken, year: 3, religious: "pm" } });
  ok(r.status === 200, "demo link opens a demo child without a password");
  r = await demoKid("/student/home");
  ok(r.status === 200 && r.data.student?.year === 3, "demo child is the chosen school year");
  ok(r.data.access?.tier === "pro", "demo child has full (Pro) access");
  r = await demoKid("/session/start", { body: { mode: "practice", subject: "pm" } });
  ok(r.status === 200, "demo child can play");
  await demoKid(`/session/${r.data.id}/answer`, { body: { idx: 0, answer: "x" } });
  for (const path of ["/admin/stats", "/admin/questions", "/parent/overview"]) {
    r = await demoKid(path);
    ok(r.status === 401, `demo child cannot open ${path}`);
  }
  r = await demoDad("/auth/demo", { body: { token: demoToken, as: "parent" } });
  ok(r.status === 200 && (await demoDad("/parent/overview")).status === 200, "demo link opens the demo parent dashboard");
  r = await demoDad("/parent/parents", { body: { name: "Intruder", email: "intruder@example.com", password: "intruder-pass1" } });
  ok(r.status === 403, "no parent login can be added to the demo family");
  ok((await demoDad("/admin/stats")).status === 401, "demo parent cannot open admin data");
  r = await owner("/admin/stats");
  ok(r.data.parentsRegistered === statsBeforeDemo.parentsRegistered && r.data.childrenRegistered === statsBeforeDemo.childrenRegistered && r.data.childrenPlayed === statsBeforeDemo.childrenPlayed && !r.data.families.some((f) => /demo/i.test(f.parentName || f.name || "")), "the demo family is left out of the owner's numbers and family list");
  r = await owner("/admin/demo", { method: "POST", body: {} });
  ok((await oldLink("/auth/demo", { body: { token: demoToken, year: 1 } })).status === 404, "making a new link stops the old one");
  ok((await oldLink("/auth/demo", { body: { token: r.data.token, year: 1 } })).status === 200, "the new link works");
  await owner("/admin/demo", { method: "DELETE" });
  ok((await stranger("/auth/demo", { body: { token: r.data.token, year: 1 } })).status === 404, "turning the demo off stops the link at once");

  // ---------- registration links ----------
  {
    step("Registration links (Super Admin): 100 successful sign-ups per link");
    const REFUSED = "This registration link has reached its maximum registration capacity of 100 users. Please contact the administrator for a new registration link.";
    const make = () => owner("/admin/registration-links", { method: "POST", body: {} });
    const list = async () => (await owner("/admin/registration-links")).data;
    const used = async (id) => (await list()).find((l) => l.id === id).used;
    const tokenOf = (l) => l.url.split("/register/")[1];
    const reg = (c, link, n, extra = {}) => c("/auth/signup", { body: { name: "Link Parent", email: `link${n}@example.com`, password: "link-pass-1", registrationToken: tokenOf(link), ...extra } });
    const check = (link) => client()("/auth/registration-link/check", { body: { token: tokenOf(link) } });

    ok((await famB("/admin/registration-links", { method: "POST", body: {} })).status === 401 && (await deviceB("/admin/registration-links", { method: "POST", body: {} })).status === 401 && (await client()("/admin/registration-links", { method: "POST", body: {} })).status === 401 && (await famB("/admin/registration-links")).status === 401, "parents, children and visitors cannot make or list registration links");
    const n0 = (await list()).length;
    const a = (await make()).data;
    ok((await list()).length === n0 + 1 && a.used === 0 && a.capacity === 100 && a.remaining === 100 && a.status === "ACTIVE", "one click makes exactly one link: 0 / 100, ACTIVE");
    const b = (await make()).data, c = (await make()).data;
    ok(new Set([a.url, b.url, c.url]).size === 3 && (await list()).length === n0 + 3 && db().registrationLinks.length === n0 + 3, "three clicks make three different links, each stored in the database");

    ok((await check(a)).status === 200 && (await check(a)).status === 200 && (await used(a.id)) === 0, "opening a link does not use a place");
    const first = client();
    r = await reg(first, a, "a0");
    ok(r.status === 200 && (await first("/parent/overview")).status === 200 && (await used(a.id)) === 1, "a parent registers through link A, is logged in, and one place is used");
    ok(db().parents.find((p) => p.email === "linka0@example.com").registrationLinkId === a.id, "the account is associated with link A");
    r = await first("/parent/students", { body: { religiousSubject: "pi", fullName: "Anak Pautan", year: 2, pin: "2468", pinConfirm: "2468" } });
    const kid = r.data.id;
    ok(r.status === 200 && (await first("/auth/student", { body: { studentId: kid, pin: "2468" } })).status === 200, "that parent adds a child, who logs in with a PIN");
    ok((await reg(client(), a, "a0")).status === 409 && (await reg(client(), a, "bad", { password: "123" })).status === 400 && (await reg(client(), a, "bad", { email: "nope" })).status === 400 && (await used(a.id)) === 1, "duplicate and failed registrations do not use a place");
    ok((await reg(client(), { url: "/register/made-up" }, "x")).status === 404 && (await reg(client(), a, "x", { registrationToken: "" })).status === 404 && (await reg(client(), a, "x", { registrationToken: null })).status === 404 && !db().parents.some((p) => p.email === "linkx@example.com"), "a made-up or empty link is refused and creates no account");
    const same = await Promise.all(Array.from({ length: 6 }, () => reg(client(), b, "b0")));
    ok(same.filter((x) => x.status === 200).length === 1 && (await used(b.id)) === 1, "the same registration sent 6 times at once makes one account and uses one place");

    // 90 more one after another in small groups, then 30 at once for the last 9 places.
    for (let i = 1; i <= 90; i += 10) await Promise.all(Array.from({ length: 10 }, (_, k) => reg(client(), a, "a" + (i + k))));
    ok((await used(a.id)) === 91, "link A counts 91 / 100");
    const rush = await Promise.all(Array.from({ length: 30 }, (_, k) => reg(client(), a, "rush" + k)));
    const refused = rush.filter((x) => x.status === 410);
    ok(rush.filter((x) => x.status === 200).length === 9 && refused.length === 21, "30 parents register at the same moment for the last 9 places: exactly 9 succeed");
    ok(refused.every((x) => x.data.code === "registration_link_full" && x.data.error === REFUSED), "everyone after the 100th gets the 'maximum registration capacity' message");
    const fullA = (await list()).find((l) => l.id === a.id);
    ok(fullA.used === 100 && fullA.remaining === 0 && fullA.status === "FULL" && db().parents.filter((p) => p.registrationLinkId === a.id).length === 100, "link A is FULL with exactly 100 accounts in the database, and stays in the history");
    ok((await check(a)).status === 410 && (await reg(client(), a, "a101")).status === 410 && (await used(a.id)) === 100, "the 101st registration is blocked");
    ok((await reg(client(), b, "b1")).status === 200 && (await reg(client(), c, "c0")).status === 200 && (await used(b.id)) === 2 && (await used(c.id)) === 1, "links B and C still work and keep their own counts");
    ok((await client()("/auth/parent", { body: { email: "linka50@example.com", password: "link-pass-1" } })).status === 200, "accounts made through a full link still log in");
  }

  await owner("/admin/logout", { method: "POST", body: {} });
  r = await owner("/admin/stats");
  ok(r.status === 401, "owner logout ends access");
  const brute = client();
  for (let i = 0; i < 5; i++) await brute("/admin/login", { body: { email: ADMIN_EMAIL, password: "wrong-" + i } });
  r = await brute("/admin/login", { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  ok(r.status === 429, "owner login locks after 5 wrong passwords");
}

step("Forgotten parent password (reset link by email)");
{
  const OUTBOX = process.env.MOCK_OUTBOX;
  const mails = () => (OUTBOX && fs.existsSync(OUTBOX) ? fs.readFileSync(OUTBOX, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const tokenIn = (m) => (m.text.match(/\/parent\/reset\?token=([A-Za-z0-9_-]+)/) || [])[1];
  const fr = client(), frOld = client(), asker = client();
  r = await fr("/auth/signup", { body: { name: "Ibu Reset", email: "familyr@example.com", password: "old-password-1" } });
  ok(r.status === 200, "a parent signs up (for the reset test)");
  await frOld("/auth/parent", { body: { email: "familyr@example.com", password: "old-password-1" } });
  ok((await frOld("/parent/overview")).status === 200, "the parent is logged in on another device");
  r = await asker("/auth/forgot/status");
  if (!OUTBOX) {
    ok(r.data.emailReady === false, "without RESEND_API_KEY / EMAIL_FROM the site says email is not set up");
    r = await asker("/auth/forgot", { body: { email: "familyr@example.com" } });
    ok(r.status === 503 && r.data.code === "email_not_configured", "asking for a reset says plainly that email is not set up (never pretends an email was sent)");
  } else {
    ok(r.data.emailReady === true, "email is set up (stand-in email server)");
    const n0 = mails().length;
    r = await asker("/auth/forgot", { body: { email: "nobody-here@example.com" } });
    ok(r.status === 200 && mails().length === n0, "unknown email: same answer, and no email is sent (no hint whether an account exists)");
    r = await asker("/auth/forgot", { body: { email: "DEMO@eduquest.invalid" } });
    ok(r.status === 200 && mails().length === n0, "the demo family cannot get a reset link");
    r = await asker("/auth/forgot", { body: { email: "FamilyR@Example.com" } });
    const m1 = mails()[n0];
    ok(r.status === 200 && m1 && m1.to[0] === "familyr@example.com" && /Reset/.test(m1.subject), "a reset email is sent to the parent's address");
    const t1 = m1 && tokenIn(m1);
    ok(!!t1 && m1.text.includes(BASE + "/parent/reset?token=" + t1) && m1.html.includes(t1), "the email has a link to the reset page with a long one-time secret");
    ok(!JSON.stringify(db().resetTokens || []).includes(t1), "only a hash of the secret is stored");
    r = await asker("/auth/reset/check", { body: { token: t1 } });
    ok(r.status === 200 && r.data.email === "familyr@example.com", "the link opens the reset page for that account");
    r = await asker("/auth/reset", { body: { token: t1, password: "short", confirm: "short" } });
    ok(r.status === 400, "a new password must be at least 8 characters");
    r = await asker("/auth/reset", { body: { token: t1, password: "new-password-2", confirm: "new-password-3" } });
    ok(r.status === 400, "the two new passwords must match");
    r = await asker("/auth/reset", { body: { token: t1, password: "new-password-2", confirm: "new-password-2" } });
    ok(r.status === 200, "the parent sets a new password");
    ok((await frOld("/parent/overview")).status === 401, "logins made before the reset end (on every device)");
    ok((await asker("/auth/parent", { body: { email: "familyr@example.com", password: "old-password-1" } })).status === 401, "the old password no longer works");
    ok((await asker("/auth/parent", { body: { email: "familyr@example.com", password: "new-password-2" } })).status === 200 && (await asker("/parent/overview")).status === 200, "the new password works");
    ok((await client()("/auth/reset", { body: { token: t1, password: "again-password-4", confirm: "again-password-4" } })).status === 400, "a reset link works only once");
    ok((await client()("/auth/reset/check", { body: { token: "a".repeat(43) } })).status === 400, "a made-up link is refused");
    await asker("/auth/forgot", { body: { email: "familyr@example.com" } });
    await asker("/auth/forgot", { body: { email: "familyr@example.com" } });
    const [m2, m3] = mails().slice(-2);
    ok((await client()("/auth/reset/check", { body: { token: tokenIn(m2) } })).status === 400 && (await client()("/auth/reset/check", { body: { token: tokenIn(m3) } })).status === 200, "a newer reset link replaces the older one");
    const n1 = mails().length;
    r = await asker("/auth/forgot", { body: { email: "familyr@example.com" } });
    ok(r.status === 200 && mails().length === n1, "at most 3 reset emails per address per hour (the inbox cannot be flooded)");
  }
}

step("PIN brute-force lockout");
const bad = client();
for (let i = 0; i < 5; i++) await bad("/auth/student", { body: { username: "adam", pin: "0000" } });
r = await bad("/auth/student", { body: { username: "adam", pin: "5678" } });
ok(r.status === 429, "account locked after 5 wrong PINs (even correct PIN refused while locked)");

console.log(`\n${fail ? "❌" : "✅"} ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
