// Validates every content/questions/*.psv line and reports counts per subject per year.
import fs from "node:fs";
import path from "node:path";
const dir = path.join(process.cwd(), "content/questions");
const counts = {}; let errors = 0; const seen = new Set();
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".psv"))) {
  const sub = f.replace(".psv", "");
  fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.startsWith("#")) return;
    const p = line.split("|").map((s) => s.trim());
    const err = (m) => { errors++; console.log(`${f}:${i + 1} ${m}`); };
    if (p.length !== 9) return err(`expected 9 columns, got ${p.length}`);
    const [y, , , d, t, q, o, a] = p;
    if (!(+y >= 1 && +y <= 6)) err("bad year");
    if (![1, 2, 3].includes(+d)) err("bad difficulty");
    const opts = o ? o.split(";").map((s) => s.trim()) : [];
    if (t === "mcq" && !opts.includes(a)) err(`answer not in options: ${a}`);
    if (t === "mcq" && new Set(opts).size !== opts.length) err("duplicate options");
    if (t === "tf" && !["true", "false"].includes(a)) err("tf answer must be true/false");
    if (t === "fill" && !a) err("fill needs answer");
    if (t === "match" && (opts.length < 2 || opts.some((x) => !x.includes("=")))) err("match needs left=right pairs");
    if (!["mcq", "tf", "fill", "match"].includes(t)) err("bad type");
    const key = sub + y + q + p[1];
    if (seen.has(key)) err("duplicate question"); seen.add(key);
    counts[sub] ??= {}; counts[sub][y] = (counts[sub][y] || 0) + 1;
  });
}
console.table(counts);
const low = Object.entries(counts).flatMap(([s, ys]) => [1, 2, 3, 4, 5, 6].filter((y) => (ys[y] || 0) < 10).map((y) => `${s} Y${y}`));
if (low.length) { console.log("Below 10 questions:", low.join(", ")); errors++; }
console.log(errors ? `❌ ${errors} problem(s)` : "✅ All content valid");
process.exit(errors ? 1 : 0);
