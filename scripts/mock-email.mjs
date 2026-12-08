// A stand-in for Resend's email API, for the E2E test only (no real email is sent).
// Start it, then start the app with RESEND_BASE_URL=http://localhost:4546, any RESEND_API_KEY and an
// EMAIL_FROM. Every email the app sends is appended as one JSON line to MOCK_OUTBOX, so the test can
// read the reset link. A request without "Bearer <key>" or without from/to/subject is refused.
import http from "node:http";
import fs from "node:fs";
const PORT = Number(process.env.MOCK_EMAIL_PORT || 4546), OUT = process.env.MOCK_OUTBOX;
if (!OUT) { console.error("Set MOCK_OUTBOX to a file path"); process.exit(1); }
http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const send = (s, d) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(d)); };
    if (req.method !== "POST" || req.url !== "/emails") return send(404, { message: "not found" });
    if (!/^Bearer \S+/.test(req.headers.authorization || "")) return send(401, { message: "missing key" });
    const b = JSON.parse(body || "{}");
    if (!b.from || !Array.isArray(b.to) || !b.to.length || !b.subject || !b.html) return send(422, { message: "bad email" });
    fs.appendFileSync(OUT, JSON.stringify(b) + "\n");
    send(200, { id: "mock_" + Date.now() });
  });
}).listen(PORT, () => console.log(`mock email on ${PORT}`));
