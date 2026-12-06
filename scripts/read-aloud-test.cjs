// Read Aloud (text-to-speech) browser test. Uses a stand-in speech engine that records what is
// spoken, so it runs headless. Start the app on an EMPTY data dir first, then:
//   BASE=http://localhost:3000 node scripts/read-aloud-test.cjs [screenshot-dir]
const { chromium, devices } = require("playwright");
const S = process.argv[2] || require("os").tmpdir(), B = process.env.BASE || "http://localhost:3000";
const mock = (voiceSet) => {
  const VOICES = { full: [["Google Bahasa Melayu", "ms-MY"], ["Google UK English Female", "en-GB"], ["Google US English", "en-US"], ["Google Bahasa Indonesia", "id-ID"]], noMalay: [["Google UK English Female", "en-GB"], ["Google Bahasa Indonesia", "id-ID"]] }[voiceSet];
  window.__spoken = []; window.__log = [];
  class U { constructor(t) { this.text = t; this.lang = ""; this.voice = null; this.rate = 1; } }
  window.SpeechSynthesisUtterance = U;
  let cur = null, timer = null;
  const synth = {
    paused: false, speaking: false,
    getVoices: () => VOICES.map(([name, lang]) => ({ name, lang, localService: false, default: false })),
    addEventListener() {}, removeEventListener() {},
    speak(u) { cur = u; this.speaking = true; window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name, rate: u.rate }); timer = setTimeout(() => { this.speaking = false; cur = null; u.onend && u.onend({}); }, 250); },
    cancel() { clearTimeout(timer); window.__log.push("cancel"); if (cur) { const u = cur; cur = null; this.speaking = false; u.onerror && u.onerror({ error: "interrupted" }); } },
    pause() {}, resume() {},
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
};
(async () => {
  const b = await chromium.launch(); let pass = 0, fail = 0;
  const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? "  ✅" : "  ❌", m); };
  const setup = await b.newContext();
  await setup.request.post(B + "/api/auth/setup", { data: { name: "Ibu", email: "ibu@example.com", password: "supersecret1" } });
  await setup.request.post(B + "/api/parent/students", { data: { fullName: "Aina", username: "aina", pin: "2468", year: 3, religiousSubject: "pi" } });
  async function kid(voiceSet, opts = {}) {
    const c = await b.newContext({ viewport: { width: 1000, height: 900 }, ...opts });
    if (voiceSet === "none") await c.addInitScript(() => { delete Window.prototype.speechSynthesis; delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; });
    else await c.addInitScript(mock, voiceSet);
    await c.request.post(B + "/api/auth/student", { data: { username: "aina", pin: "2468" } });
    return c;
  }
  async function session(c, body, type = "mcq") {
    let r;
    for (let i = 0; i < 30; i++) { // first question of the wanted type, so the checks are meaningful
      r = await (await c.request.post(B + "/api/session/start", { data: body })).json();
      const full = await (await c.request.get(B + "/api/session/" + r.id)).json();
      if (!type || full.session.questions[0].type === type) break;
    }
    const p = await c.newPage(); await p.goto(B + "/play/session/" + r.id); await p.getByTestId("read-aloud").waitFor(); return p; }
  const spoken = (p) => p.evaluate(() => window.__spoken);
  const reset = (p) => p.evaluate(() => { window.__spoken = []; });

  console.log("BM practice (Malay):");
  let c = await kid("full"); let p = await session(c, { mode: "practice", subject: "bm", count: 5 });
  await p.waitForTimeout(800);
  ok((await spoken(p)).length === 0, "nothing is read when the question appears (no autoplay)");
  const qText = await p.locator("h2").first().innerText();
  const opts = await p.locator("button.btn").allInnerTexts();
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(150);
  ok(await p.getByTestId("read-aloud-stop").isVisible(), "while reading: Pause and Stop buttons are shown");
  await p.waitForTimeout(2500);
  let sp = await spoken(p);
  const msRate = sp[0] && sp[0].rate;
  ok(sp.length >= 2 && sp[0].lang === "ms-MY" && sp[0].voice === "Google Bahasa Melayu", `question read with the Malay voice (${sp[0] && sp[0].voice})`);
  // A reading passage (if any) is read before the question, so look at the first few parts.
  ok(sp.slice(0, 4).some((x) => x.text.replace(/\s+/g, " ").includes(qText.replace(/[_]{2,}/g, "").trim().split(/\s+/)[0])), "the question text is read (after the passage, if there is one)");
  console.log("     read:", JSON.stringify(sp.map((x) => x.text)).slice(0, 300));
  console.log("     screen options:", JSON.stringify(opts).slice(0, 200));
  ok(await p.getByTestId("read-aloud").getAttribute("aria-label") === "Read aloud", "after reading, the button is back to 🔊 (replay)");
  await reset(p); await p.getByTestId("read-aloud").click(); await p.waitForTimeout(2500);
  ok((await spoken(p)).length === sp.length, "replay reads the same parts again");

  console.log("Pause / resume / stop:");
  await reset(p); await p.getByTestId("read-aloud").click(); await p.waitForTimeout(100);
  await p.getByTestId("read-aloud").click(); // pause
  const atPause = (await spoken(p)).length; await p.waitForTimeout(800);
  ok(await p.getByTestId("read-aloud").getAttribute("aria-label") === "Resume" && (await spoken(p)).length === atPause, "pause stops speaking and shows ▶ Resume");
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(2500);
  sp = await spoken(p);
  ok(sp.length === atPause + (sp.length - atPause) && sp[atPause] && sp[atPause].text === sp[atPause - 1].text, "resume continues from the part that was paused");
  await reset(p); await p.getByTestId("read-aloud").click(); await p.waitForTimeout(100);
  await p.getByTestId("read-aloud-stop").click(); const atStop = (await spoken(p)).length; await p.waitForTimeout(800);
  ok((await spoken(p)).length === atStop && await p.getByTestId("read-aloud").getAttribute("aria-label") === "Read aloud", "stop ends reading and resets to 🔊");

  console.log("Does not read the answer:");
  await reset(p); await p.locator("button.btn").first().click(); await p.waitForTimeout(800);
  for (let i = 0; i < 3; i++) { const ov = p.locator("div.fixed.inset-0.z-\\[70\\]"); if (await ov.count()) { await ov.first().click({ position: { x: 5, y: 5 } }); await p.waitForTimeout(400); } }
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(2500);
  sp = await spoken(p); const fb = await p.locator("text=/Correct answer|Jawapan betul/").count();
  ok(!sp.some((x) => /Correct|Jawapan betul|Betul! Hebat|great job|💡/i.test(x.text)), `feedback / correct answer is never read (feedback on screen: ${fb ? "yes" : "no"})`);
  await reset(p); await p.getByTestId("read-aloud").click(); await p.waitForTimeout(100);
  await p.getByRole("button", { name: /Next|See Results/ }).click(); await p.waitForTimeout(600);
  const afterNext = (await spoken(p)).length; await p.waitForTimeout(600);
  ok((await spoken(p)).length === afterNext && await p.getByTestId("read-aloud").getAttribute("aria-label") === "Read aloud", "moving to the next question stops reading; the new question is not read until tapped");
  await p.screenshot({ path: S + "/tts-desktop.png" });

  console.log("English practice:");
  p = await session(c, { mode: "practice", subject: "en", count: 5 });
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(2500); sp = await spoken(p);
  ok(sp[0].lang === "en-GB" && sp[0].voice === "Google UK English Female", `English question read with an English voice (${sp[0].voice})`);
  ok(sp[0].rate === 0.9 && msRate === 0.72, `Malay is read slower than English to sound natural (Malay ${msRate}, English ${sp[0].rate})`);
  console.log("     read:", JSON.stringify(sp.map((x) => [x.lang, x.text])).slice(0, 300));

  console.log("Maths true/false & symbols:");
  p = await session(c, { mode: "practice", subject: "mt", count: 10 }, null);
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(2500); sp = await spoken(p);
  ok(!sp.some((x) => /[×÷]|_{2,}/.test(x.text)), "maths symbols and blanks are spoken as words");
  console.log("     read:", JSON.stringify(sp.map((x) => x.text)).slice(0, 200));

  console.log("No Malay voice on device:");
  c = await kid("noMalay"); p = await session(c, { mode: "practice", subject: "sn", count: 5 });
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(2500); sp = await spoken(p);
  ok(sp[0].voice === "Google Bahasa Indonesia" && await p.locator("text=No Malay voice").count() === 1, "falls back to the closest (Indonesian) voice and says so");

  console.log("Browser without speech:");
  c = await kid("none"); p = await session(c, { mode: "practice", subject: "bm", count: 5 });
  await p.getByTestId("read-aloud").click(); await p.waitForTimeout(300);
  ok(await p.locator("text=can't read aloud").count() === 1, "unsupported browser: friendly message, no crash");

  for (const [name, dev] of [["phone", devices["iPhone 13"]], ["tablet", devices["iPad (gen 7)"]]]) {
    c = await kid("full", { ...dev }); p = await session(c, { mode: "practice", subject: "bm", count: 5 });
    await p.getByTestId("read-aloud").tap(); await p.waitForTimeout(150);
    const box = await p.getByTestId("read-aloud").boundingBox();
    ok(box.width >= 44 && box.height >= 44, `${name}: speaker button is a large tap target (${Math.round(box.width)}px)`);
    await p.screenshot({ path: `${S}/tts-${name}.png` });
    await p.waitForTimeout(2500); ok((await spoken(p)).length >= 2, `${name}: tapping reads the question and options`);
  }
  console.log(`\n${fail ? "❌" : "✅"} ${pass} passed, ${fail} failed`);
  process.exitCode = fail ? 1 : 0;
  await b.close();
})();
