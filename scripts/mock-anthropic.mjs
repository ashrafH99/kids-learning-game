// A stand-in for the Anthropic Messages API, for the E2E test only (no real AI is called).
// Start it, then start the app with ANTHROPIC_BASE_URL=http://localhost:4545 and any
// ANTHROPIC_API_KEY. It checks the request the app sends (model, adaptive thinking, JSON
// schema output) and streams back fixed questions: one good picture question, one whose
// picture does NOT match its answer (the app must flag it), and one good ordering question.
// A "REPLACE" (regenerate) request gets one new good question.
import http from "node:http";
const PORT = Number(process.env.MOCK_PORT || 4545);
const good = (n) => ({ topic: "Nombor Bulat", subtopic: "Membilang", difficulty: 1, type: "mcq", question: `Mock AI: berapakah bilangan bintang dalam kotak ${n}?`, options: ["5", "6", "7", "8"], answer: "6", explanation: "Kira satu demi satu: 6 bintang.", kbat: false, std: "Matematik Tahun 1 · Membilang objek hingga 10", extra_json: JSON.stringify({ visual: { k: "count", items: [{ e: "⭐", n: 6 }] }, check: "count", format: "count_select" }) });
const mismatch = { topic: "Nombor Bulat", subtopic: "Membilang", difficulty: 1, type: "mcq", question: "Mock AI: berapakah bilangan epal?", options: ["3", "4", "5", "6"], answer: "4", explanation: "Ada 4 biji epal.", kbat: false, std: "Matematik Tahun 1 · Membilang", extra_json: JSON.stringify({ visual: { k: "count", items: [{ e: "🍎", n: 5 }] }, check: "count" }) };
const order = { topic: "Nombor Bulat", subtopic: "Susun nombor", difficulty: 2, type: "order", question: "Mock AI: susun nombor dari yang terkecil.", options: ["3", "8", "12", "20"], answer: "", explanation: "3 < 8 < 12 < 20", kbat: false, std: "Matematik Tahun 1 · Menyusun nombor", extra_json: JSON.stringify({ join: ", ", format: "number_order" }) };
let regen = 0;

http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const fail = (status, msg) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: msg } })); };
    if (req.method !== "POST" || !req.url.startsWith("/v1/messages")) return fail(404, "not found");
    if (!req.headers["x-api-key"] && !/^Bearer \S+/.test(req.headers.authorization || "")) return fail(401, "missing key");
    const b = JSON.parse(body || "{}");
    if (!b.model || b.thinking?.type !== "adaptive" || b.output_config?.format?.type !== "json_schema" || !b.stream) return fail(400, "unexpected request shape");
    const prompt = b.messages?.[0]?.content || "";
    const questions = /REPLACE/.test(prompt) ? [good("baharu " + ++regen)] : [good(1), mismatch, order];
    const text = JSON.stringify({ questions });
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    ev("message_start", { message: { id: "msg_mock", type: "message", role: "assistant", model: b.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 0 } } });
    ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    for (let i = 0; i < text.length; i += 200) ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: text.slice(i, i + 200) } });
    ev("content_block_stop", { index: 0 });
    ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 100 } });
    ev("message_stop", {});
    res.end();
  });
}).listen(PORT, () => console.log(`mock Anthropic API on :${PORT}`));
