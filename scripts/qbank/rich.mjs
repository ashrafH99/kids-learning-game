// VISUAL + INTERACTIVE questions for every subject (KSSR-style), added to each bank by
// generate.mjs after the subject's own generator. Pictures are specs drawn by the app
// (src/components/Visual.tsx); every count, total, reading or fraction in a picture is
// computed together with the answer, and the validator re-checks it ("check").
// Learning standards are described in words (std), never as invented DSKP codes, and
// nothing here is labelled as an official UASA question.
import { int, pick, shuffle, distinct, run, rm, fmt } from "./lib.mjs";
import { PJ } from "./bm.mjs";
import { EVENTS, STATES, PM as PM_LIST, TOKOH } from "./sj.mjs";
import { CHAINS, SENSE, STATE, PLANT_PARTS } from "./sn.mjs";
import { KITAB, SIFAT_RASUL, ASMA } from "./pi.mjs";
import { far } from "./pm.mjs";
import { examGens } from "./exam.mjs";

// ---------------------------------------------------------------- shared data
// [emoji, Malay, English]
const OBJ = [["🍎", "epal", "apples"], ["🍌", "pisang", "bananas"], ["🥭", "mangga", "mangoes"], ["⚽", "bola", "balls"], ["🚗", "kereta mainan", "toy cars"], ["🐟", "ikan", "fish"], ["🌸", "bunga", "flowers"], ["⭐", "bintang", "stars"], ["🧁", "kek cawan", "cupcakes"], ["✏️", "pensel", "pencils"], ["🎈", "belon", "balloons"], ["🐥", "anak ayam", "chicks"], ["🍬", "gula-gula", "sweets"], ["📘", "buku", "books"], ["🥚", "telur", "eggs"], ["🍓", "strawberi", "strawberries"]];
const NAMES = ["Ali", "Aina", "Mei Ling", "Ravi", "Siti", "Daniel", "Nurul", "Kumar", "Hafiz", "Priya", "Wei Jie", "Aisyah", "Amir", "Sofia"];
// Picture vocabulary: [emoji, Malay, English, group]
const PIC = [
  ["🐱", "kucing", "cat", "animal"], ["🐶", "anjing", "dog", "animal"], ["🐟", "ikan", "fish", "animal"], ["🐄", "lembu", "cow", "animal"], ["🐐", "kambing", "goat", "animal"], ["🦆", "itik", "duck", "animal"], ["🐘", "gajah", "elephant", "animal"], ["🐯", "harimau", "tiger", "animal"], ["🐒", "monyet", "monkey", "animal"], ["🐍", "ular", "snake", "animal"], ["🦋", "rama-rama", "butterfly", "animal"], ["🐸", "katak", "frog", "animal"], ["🐰", "arnab", "rabbit", "animal"], ["🐴", "kuda", "horse", "animal"], ["🦁", "singa", "lion", "animal"], ["🐊", "buaya", "crocodile", "animal"], ["🐜", "semut", "ant", "animal"], ["🐝", "lebah", "bee", "animal"], ["🐌", "siput", "snail", "animal"], ["🦀", "ketam", "crab", "animal"],
  ["🍎", "epal", "apple", "food"], ["🍌", "pisang", "banana", "food"], ["🥭", "mangga", "mango", "food"], ["🍉", "tembikai", "watermelon", "food"], ["🍇", "anggur", "grapes", "food"], ["🍍", "nanas", "pineapple", "food"], ["🥥", "kelapa", "coconut", "food"], ["🍞", "roti", "bread", "food"], ["🥚", "telur", "egg", "food"], ["🍚", "nasi", "rice", "food"], ["🥛", "susu", "milk", "food"],
  ["✏️", "pensel", "pencil", "thing"], ["📕", "buku", "book", "thing"], ["🎒", "beg", "bag", "thing"], ["✂️", "gunting", "scissors", "thing"], ["📏", "pembaris", "ruler", "thing"], ["⏰", "jam", "clock", "thing"], ["☂️", "payung", "umbrella", "thing"], ["👟", "kasut", "shoes", "thing"], ["🧢", "topi", "cap", "thing"], ["🔑", "kunci", "key", "thing"], ["📱", "telefon", "phone", "thing"],
  ["🚗", "kereta", "car", "transport"], ["🚌", "bas", "bus", "transport"], ["🚲", "basikal", "bicycle", "transport"], ["✈️", "kapal terbang", "aeroplane", "transport"], ["🚢", "kapal", "ship", "transport"], ["🚂", "kereta api", "train", "transport"], ["🏍️", "motosikal", "motorcycle", "transport"], ["🚁", "helikopter", "helicopter", "transport"],
  ["☀️", "matahari", "sun", "nature"], ["🌙", "bulan", "moon", "nature"], ["🌳", "pokok", "tree", "nature"], ["🌸", "bunga", "flower", "nature"], ["🌧️", "hujan", "rain", "nature"], ["☁️", "awan", "cloud", "nature"], ["🌈", "pelangi", "rainbow", "nature"], ["🏠", "rumah", "house", "nature"],
  ["👁️", "mata", "eye", "body"], ["👂", "telinga", "ear", "body"], ["👃", "hidung", "nose", "body"], ["✋", "tangan", "hand", "body"], ["🦶", "kaki", "foot", "body"],
];
const Y = (year) => `Tahun ${year}`;
const std = (s) => s;

/** n distinct numbers close to `ans` (never ans, never below lo). */
function near(r, ans, n = 3, lo = 0, spread = 3, step = 1) {
  const c = [];
  for (let d = 1; d <= spread * 4; d++) c.push(ans + d * step, ans - d * step);
  return distinct(r, c.filter((x) => x >= lo && x !== ans).slice(0, spread * 4), n).map(Number);
}
const asc = (a) => [...a].sort((x, y) => x - y);
const clockText = (h, m) => `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`;
const sesi = (h) => (h < 12 ? "pagi" : h < 14 ? "tengah hari" : h < 19 ? "petang" : "malam");

// ======================================================================= MATHS
function maths(year, B, r) {
  const g = [];
  const T = { num: "Nombor Bulat", add: "Tambah", sub: "Tolak", mul: "Darab", div: "Bahagi", mix: "Operasi Bergabung", frac: "Pecahan", decm: "Perpuluhan", pct: "Peratus", money: "Wang", time: "Masa dan Waktu", len: "Ukuran Panjang", mass: "Jisim", vol: "Isi Padu Cecair", shape: "Ruang", data: "Pengurusan Data", pat: "Pola Nombor", ratio: "Nisbah dan Kadaran" };
  const S = (t) => `Matematik ${Y(year)} · ${t}`;

  // ---------- Nombor Bulat ----------
  if (year === 1) {
    g.push(() => { // count and select
      const [e, nm] = pick(r, OBJ), n = int(r, 3, 20);
      B.mcq(T.num, "Membilang objek", 1, `Berapakah bilangan ${nm} dalam gambar?`, n, near(r, n, 3, 1), `Bilang satu demi satu: ada ${n} ${nm}.`, { visual: { k: "count", items: [{ e, n }], frame: n <= 10 }, check: "count", format: "count_select", std: std(S("Nombor hingga 100: membilang objek")) });
    });
    g.push(() => {
      const [e, nm] = pick(r, OBJ), n = int(r, 5, 20);
      B.fill(T.num, "Membilang objek", 1, `Bilang ${nm} dalam gambar. Tulis nombornya.`, n, `Ada ${n} ${nm}.`, { visual: { k: "count", items: [{ e, n }] }, check: "count", format: "count_select", std: std(S("Nombor hingga 100: membilang objek")) });
    });
    g.push(() => { // compare two groups
      const [a, b] = distinct(r, OBJ, 2), na = int(r, 2, 10); let nb = int(r, 2, 10); if (nb === na) nb = na + 1;
      const more = r() < 0.5, ans = (more ? na > nb : na < nb) ? a[1] : b[1];
      B.mcq(T.num, "Membanding kuantiti", 1, `Yang manakah ${more ? "lebih banyak" : "lebih sedikit"}?`, ans, [ans === a[1] ? b[1] : a[1], "Sama banyak"], `Ada ${na} ${a[1]} dan ${nb} ${b[1]}. ${ans[0].toUpperCase() + ans.slice(1)} ${more ? "lebih banyak" : "lebih sedikit"}.`, { visual: { k: "count", items: [{ e: a[0], n: na }, { e: b[0], n: nb }] }, format: "image_mcq", std: std(S("Nombor hingga 100: membanding kuantiti")) });
    });
    g.push(() => { // place value tens & ones
      const t = int(r, 1, 9), o = int(r, 0, 9), n = t * 10 + o;
      B.mcq(T.num, "Nilai tempat", 2, `Blok di bawah menunjukkan ${t} puluh dan ${o} sa. Apakah nombornya?`, n, distinct(r, [o * 10 + t, n + 10, n - 1 > 0 ? n - 1 : n + 2, t + o], 3, [n]), `${t} puluh = ${t * 10}, tambah ${o} sa = ${n}.`, { visual: { k: "place", h: 0, t, o }, check: "place", std: std(S("Nilai tempat puluh dan sa")) });
    });
  }
  if (year >= 1 && year <= 2) {
    g.push(() => { // number line tap
      const [min, max, step] = year === 1 ? pick(r, [[0, 10, 1], [10, 20, 1], [0, 20, 2]]) : pick(r, [[0, 100, 10], [20, 40, 2], [50, 70, 2], [0, 50, 5]]);
      const v = min + int(r, 1, (max - min) / step - 1) * step;
      B.numberline(T.num, "Garis nombor", 1, `Ketik nombor ${v} pada garis nombor.`, v, { min, max, step, label: year === 1 ? (max - min > 10 ? 2 * step : step) : (max - min) / step > 10 ? step * 5 : step }, `${v} terletak ${(v - min) / step} langkah dari ${min}.`, { format: "number_line", std: std(S("Kedudukan nombor pada garis nombor")) });
    });
  }
  g.push(() => { // order numbers
    const lo = [0, 1, 10, 100, 1000, 10000, 100000][year], hi = [0, 100, 1000, 10000, 100000, 1000000, 9999999][year];
    const k = year <= 2 ? 4 : 5, ascending = r() < 0.5;
    const ns = new Set(); while (ns.size < k) ns.add(int(r, lo, hi));
    let arr = asc([...ns]); if (!ascending) arr = arr.reverse();
    B.order(T.num, "Menyusun nombor", year <= 2 ? 1 : 2, `Susun nombor mengikut tertib ${ascending ? "menaik (kecil ke besar)" : "menurun (besar ke kecil)"}.`, arr.map(fmt), `Tertib ${ascending ? "menaik" : "menurun"}: ${arr.map(fmt).join(", ")}.`, { format: "number_order", join: ", ", std: std(S("Menyusun nombor mengikut tertib")) });
  });
  if (year >= 2 && year <= 3) {
    g.push(() => {
      const th = year === 3 ? int(r, 1, 5) : 0, h = int(r, year === 2 ? 1 : 0, 9), t = int(r, 0, 9), o = int(r, 0, 9), n = th * 1000 + h * 100 + t * 10 + o;
      B.fill(T.num, "Nilai tempat", 2, `Apakah nombor yang ditunjukkan oleh blok asas sepuluh ini?`, n, `${th ? `${th} ribu + ` : ""}${h} ratus + ${t} puluh + ${o} sa = ${fmt(n)}.`, { visual: { k: "place", th: th || undefined, h, t, o }, check: "place", std: std(S("Nilai tempat dan nilai digit")) });
    });
  }
  if (year >= 3) {
    g.push(() => { // rounding on a number line
      const unit = year === 3 ? 10 : year === 4 ? 100 : 1000, base = int(r, 1, 9) * unit * (year >= 5 ? 10 : 1), n = base + int(r, 1, unit - 1);
      const lo = Math.floor(n / unit) * unit, ans = Math.round(n / unit) * unit;
      if (n - lo === unit / 2) return;
      B.mcq(T.num, "Membundar", 2, `Bundarkan ${fmt(n)} kepada ${unit === 10 ? "puluh" : unit === 100 ? "ratus" : "ribu"} yang terdekat. Gunakan garis nombor.`, fmt(ans), distinct(r, [fmt(ans === lo ? lo + unit : lo), fmt(lo - unit), fmt(n), fmt(ans + unit)], 3, [fmt(ans)]), `${fmt(n)} lebih dekat kepada ${fmt(ans)} berbanding ${fmt(ans === lo ? lo + unit : lo)}.`, { visual: { k: "line", min: lo, max: lo + unit, step: unit / 10, label: unit / 2, marks: [n] }, std: std(S("Membundarkan nombor")) });
    });
    g.push(() => { // spot the mistake in expanded form
      const digits = [int(r, 1, 9), int(r, 0, 9), int(r, 1, 9), int(r, 1, 9)], n = digits[0] * 1000 + digits[1] * 100 + digits[2] * 10 + digits[3];
      const parts = [`${fmt(digits[0] * 1000)}`, `${digits[1] * 100}`, `${digits[2] * 10}`, `${digits[3]}`];
      const w = int(r, 1, 3), wrong = [...parts]; wrong[w] = String(Number(parts[w]) * (w === 3 ? 10 : 10)); if (wrong[w] === parts[w]) return;
      B.spot(T.num, "Cerakinan nombor", 3, `Aina cerakinkan ${fmt(n)} seperti di bawah. Ketik nombor yang salah.`, [fmt(n), "=", wrong[0], "+", wrong[1], "+", wrong[2], "+", wrong[3]], 2 + w * 2, `${fmt(n)} = ${parts.join(" + ")}. Digit ${["", "ratus", "puluh", "sa"][w]} sepatutnya bernilai ${parts[w]}.`, { format: "spot_mistake", kbat: true, std: std(S("Mencerakin nombor mengikut nilai tempat")) });
    });
  }

  // ---------- Tambah / Tolak ----------
  if (year === 1) {
    g.push(() => {
      const [e, nm] = pick(r, OBJ), a = int(r, 1, 9), b = int(r, 1, 9);
      B.mcq(T.add, "Tambah dengan gambar", 1, `${a} ${nm} tambah ${b} ${nm}. Berapakah semuanya?`, a + b, near(r, a + b, 3, 1), `${a} + ${b} = ${a + b}.`, { visual: { k: "add", a, b, e, op: "+" }, check: "add", format: "count_select", std: std(S("Tambah dalam lingkungan 100: gambar")) });
    });
    g.push(() => {
      const [e, nm] = pick(r, OBJ), n1 = pick(r, NAMES), a = int(r, 2, 10), b = int(r, 1, 8);
      B.fill(T.add, "Cerita tambah", 1, `${n1} ada ${a} ${nm}. Ibu memberi ${b} ${nm} lagi. Berapakah jumlah ${nm} ${n1} sekarang?`, a + b, `${a} + ${b} = ${a + b}.`, { visual: { k: "add", a, b, e, op: "+" }, check: "add", std: std(S("Penyelesaian masalah tambah harian")) });
    });
    g.push(() => {
      const [e, nm] = pick(r, OBJ), a = int(r, 4, 12), b = int(r, 1, a - 1);
      B.mcq(T.sub, "Tolak dengan gambar", 1, `Ada ${a} ${nm}. ${b} ${nm} dipangkah (diambil). Berapakah yang tinggal?`, a - b, near(r, a - b, 3, 0), `${a} − ${b} = ${a - b}.`, { visual: { k: "add", a, b, e, op: "-" }, check: "add", format: "count_select", std: std(S("Tolak dalam lingkungan 100: gambar")) });
    });
    g.push(() => {
      const [e, nm] = pick(r, OBJ), n1 = pick(r, NAMES), a = int(r, 5, 15), b = int(r, 1, a - 2);
      B.fill(T.sub, "Cerita tolak", 1, `${n1} ada ${a} ${nm}. ${n1} memberi ${b} ${nm} kepada kawan. Berapakah ${nm} yang tinggal?`, a - b, `${a} − ${b} = ${a - b}.`, { visual: { k: "add", a, b, e, op: "-" }, check: "add", std: std(S("Penyelesaian masalah tolak harian")) });
    });
  }
  if (year <= 2) {
    g.push(() => { // jumps on a number line
      const start = int(r, 0, year === 1 ? 10 : 50), k = int(r, 2, year === 1 ? 6 : 9), add = r() < 0.6;
      const end = add ? start + k : start - k; if (end < 0) return;
      const min = Math.floor(Math.min(start, end) / 10) * 10, max = min + 20;
      if (Math.max(start, end) > max) return;
      B.numberline(add ? T.add : T.sub, "Lompatan garis nombor", 2, `Mula di ${start}. Lompat ${k} langkah ke ${add ? "kanan (tambah)" : "kiri (tolak)"}. Ketik tempat kamu berhenti.`, end, { min, max, step: 1, label: 2 }, `${start} ${add ? "+" : "−"} ${k} = ${end}.`, { format: "number_line", std: std(S(add ? "Tambah menggunakan garis nombor" : "Tolak menggunakan garis nombor")) });
    });
  }
  if (year >= 2) {
    g.push(() => { // check someone's answer (identify the mistake)
      const big = [0, 0, 999, 9999, 99999, 999999, 999999][year], a = int(r, Math.floor(big / 5), Math.floor(big / 2)), b = int(r, Math.floor(big / 10), Math.floor(big / 3));
      const add = r() < 0.5, right = add ? a + b : a - b, ok = r() < 0.5, shown = ok ? right : right + pick(r, [10, -10, 100, -100, 1]);
      if (shown <= 0) return;
      const n1 = pick(r, NAMES);
      B.tf(add ? T.add : T.sub, "Semak jawapan", 2, `${n1} menulis: ${fmt(a)} ${add ? "+" : "−"} ${fmt(b)} = ${fmt(shown)}. Jawapan ${n1} betul.`, ok, ok ? `Betul: ${fmt(a)} ${add ? "+" : "−"} ${fmt(b)} = ${fmt(right)}.` : `Salah. ${fmt(a)} ${add ? "+" : "−"} ${fmt(b)} = ${fmt(right)}, bukan ${fmt(shown)}.`, { kbat: true, std: std(S(add ? "Tambah: menyemak jawapan" : "Tolak: menyemak jawapan")) });
    });
    g.push(() => { // missing digit / missing number — KBAT
      const max = [0, 0, 100, 1000, 10000, 100000, 1000000][year], a = int(r, max / 10, max / 2), b = int(r, max / 10, max / 2), add = r() < 0.5;
      const q = add ? `${fmt(a)} + ? = ${fmt(a + b)}` : `${fmt(a + b)} − ? = ${fmt(a)}`;
      B.mcq(add ? T.add : T.sub, "Nombor yang tidak diketahui", 3, `Apakah nombor yang hilang? ${q}`, fmt(b), near(r, b, 3, 1, 3, year >= 4 ? 10 : 1).map(fmt), `${fmt(a + b)} − ${fmt(a)} = ${fmt(b)}.`, { kbat: true, format: "missing_number", visual: { k: "seq", items: add ? [fmt(a), "+", "?", "=", fmt(a + b)] : [fmt(a + b), "−", "?", "=", fmt(a)] }, std: std(S("Mencari nombor yang tidak diketahui")) });
    });
  }

  // ---------- Darab / Bahagi ----------
  if (year >= 2) {
    g.push(() => {
      const [e, nm] = pick(r, OBJ), gg = int(r, 2, year === 2 ? 5 : 6), n = int(r, 2, year === 2 ? 5 : 9);
      if (gg * n > 40) return;
      B.mcq(T.mul, "Darab dengan kumpulan", 1, `Ada ${gg} pinggan. Setiap pinggan ada ${n} ${nm}. Berapakah jumlah ${nm}?`, gg * n, near(r, gg * n, 3, 1, 3, 1).concat([]).slice(0, 3), `${gg} kumpulan ${n} = ${gg} × ${n} = ${gg * n}.`, { visual: { k: "groups", g: gg, n, e }, check: "groups", format: "count_select", std: std(S("Darab sebagai tambah berulang")) });
    });
    g.push(() => {
      const [e, nm] = pick(r, OBJ), gg = int(r, 2, year === 2 ? 4 : 6), each = int(r, 2, year === 2 ? 5 : 8), total = gg * each;
      if (total > 40) return;
      const who = pick(r, ["orang murid", "orang kawan", "buah bakul", "buah pinggan"]);
      B.mcq(T.div, "Bahagi dengan berkongsi", 1, `${total} ${nm} dikongsi sama banyak kepada ${gg} ${who}. Berapakah yang setiap satu dapat?`, each, near(r, each, 3, 1), `${total} ÷ ${gg} = ${each}.`, { visual: { k: "share", total, g: gg, e }, check: "share", std: std(S("Bahagi sebagai perkongsian sama banyak")) });
    });
    g.push(() => { // match questions to answers
      const top = year === 2 ? 5 : year === 3 ? 10 : 12, used = new Set(), pairs = [];
      while (pairs.length < 4) {
        const a = int(r, 2, top), b = int(r, 2, 10), div = year >= 3 && r() < 0.5;
        const qx = div ? `${a * b} ÷ ${a}` : `${a} × ${b}`, ans = div ? b : a * b;
        if (used.has(ans) || pairs.some((p) => p[0] === qx)) continue;
        used.add(ans); pairs.push([qx, String(ans)]);
      }
      B.match(T.mul, "Padankan soalan dengan jawapan", 2, "Padankan setiap soalan dengan jawapannya.", pairs, pairs.map(([q, a]) => `${q} = ${a}`).join(", "), { format: "match_qa", std: std(S("Fakta asas darab dan bahagi")) });
    });
  }
  if (year >= 4) {
    g.push(() => { // KBAT: division with remainder in context
      const cap = pick(r, [40, 44, 30, 25, 12, 8]), kids = int(r, cap * 2 + 1, cap * 6 - 1); if (kids % cap === 0) return;
      const what = cap >= 25 ? ["bas", "murid", "tempat duduk"] : ["kotak", "biji kek", "ruang"], need = Math.ceil(kids / cap);
      B.mcq(T.div, "Penyelesaian masalah (KBAT)", 3, `Sebuah ${what[0]} boleh memuatkan ${cap} ${what[1]}. Berapakah ${what[0]} yang diperlukan untuk ${kids} ${what[1]}?`, need, [need - 1, need + 1, need + 2].filter((x) => x > 0), `${kids} ÷ ${cap} = ${Math.floor(kids / cap)} baki ${kids % cap}. Baki ${kids % cap} ${what[1]} juga perlukan ${what[0]}, jadi ${need}.`, { kbat: true, std: std(S("Penyelesaian masalah bahagi yang melibatkan baki")) });
    });
  }

  // ---------- Pecahan ----------
  if (year <= 2) {
    g.push(() => {
      const [parts, shaded] = year === 1 ? pick(r, [[2, 1], [4, 1], [4, 2], [4, 3], [2, 2]]) : pick(r, [[3, 1], [3, 2], [4, 1], [4, 3], [5, 2], [6, 1], [6, 5], [8, 3], [10, 7], [5, 4], [8, 5]]);
      const shape = pick(r, ["circle", "rect", "bar"]), ans = `${shaded}/${parts}`;
      const w = distinct(r, [`${parts - shaded || 1}/${parts}`, `${shaded}/${parts + 1}`, `${parts}/${shaded}`, `1/${parts}`, `${shaded + 1}/${parts}`].filter((x) => x !== ans && !/\/0$/.test(x)), 3, [ans]);
      B.mcq(T.frac, "Pecahan bergambar", 1, "Apakah pecahan bagi bahagian yang berlorek?", ans, w, `Ada ${parts} bahagian sama besar dan ${shaded} berlorek: ${ans}.`, { visual: { k: "fraction", shape, parts, shaded }, check: "fraction", std: std(S("Mengenal pecahan wajar")) });
    });
  }
  if (year >= 2) {
    g.push(() => { // image MCQ: pick the picture of a fraction
      const parts = pick(r, year === 2 ? [2, 3, 4] : [4, 5, 6, 8, 10]), shaded = int(r, 1, parts - 1), ans = `${shaded}/${parts}`;
      const others = distinct(r, [[parts, parts - shaded], [parts, Math.min(parts - 1, shaded + 1)], [parts + 1, shaded], [parts, Math.max(1, shaded - 1)]].filter(([p, s]) => s !== shaded || p !== parts).map(([p, s]) => `${s}/${p}`), 3, [ans]);
      if (others.length < 3) return;
      const vis = (t) => { const [s, p] = t.split("/").map(Number); return { k: "fraction", shape: "bar", parts: p, shaded: s }; };
      const labels = ["Gambar A", "Gambar B", "Gambar C", "Gambar D"], opts = shuffle(r, [ans, ...others]);
      const right = labels[opts.indexOf(ans)];
      B.mcq(T.frac, "Pilih gambar pecahan", 2, `Gambar manakah menunjukkan ${ans} berlorek?`, right, labels.filter((l) => l !== right), `${ans} bermaksud ${shaded} daripada ${parts} bahagian sama besar berlorek.`, { opt: (o) => vis(opts[labels.indexOf(o)]), format: "image_mcq", std: std(S("Mewakilkan pecahan dengan gambar")) });
    });
  }
  if (year >= 3) {
    g.push(() => { // equivalent fractions matching
      const base = distinct(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5]], 4);
      const pairs = base.map(([a, b]) => { const k = int(r, 2, year >= 5 ? 5 : 3); return [`${a}/${b}`, `${a * k}/${b * k}`]; });
      if (new Set(pairs.map((p) => p[1])).size < 4) return;
      B.match(T.frac, "Padankan pecahan setara", 2, "Padankan setiap pecahan dengan pecahan yang setara dengannya.", pairs, pairs.map(([a, b]) => `${a} = ${b}`).join(", "), { matchVis: pairs.map(([a]) => { const [n, d] = a.split("/").map(Number); return { k: "fraction", shape: "bar", parts: d, shaded: n }; }), format: "fraction_match", std: std(S("Pecahan setara")) });
    });
    g.push(() => { // fraction of a set
      const [e, nm] = pick(r, OBJ), den = pick(r, [2, 3, 4, 5, 6]), k = int(r, 2, year >= 5 ? 4 : 3), n = den * k, num = int(r, 1, den - 1), marked = num * k;
      if (n > 24) return;
      B.mcq(T.frac, "Pecahan daripada set", 2, `Berapakah ${num}/${den} daripada ${n} ${nm}? (Lihat yang dibulatkan.)`, marked, near(r, marked, 3, 1), `${n} ÷ ${den} = ${k}, ${k} × ${num} = ${marked}.`, { visual: { k: "fracset", e, n, marked }, std: std(S("Pecahan daripada suatu kuantiti")) });
    });
  }

  // ---------- Perpuluhan / Peratus ----------
  if (year >= 3) {
    g.push(() => {
      const shaded = int(r, 3, 97), dec = (shaded / 100).toFixed(2), pct = year >= 4 && r() < 0.5;
      if (pct) B.fill(T.pct, "Peratus bergambar", 2, "Berapa peratuskah petak berlorek? (Tulis nombor sahaja.)", [shaded, `${shaded}%`], `${shaded} daripada 100 petak = ${shaded}%.`, { visual: { k: "hgrid", shaded }, check: "hgrid", std: std(S("Mewakilkan peratus dengan grid seratus")) });
      else B.mcq(T.decm, "Perpuluhan bergambar", 2, "Grid ini ada 100 petak. Tulis bahagian berlorek sebagai perpuluhan.", dec, distinct(r, [(shaded / 10).toFixed(1), (shaded / 1000).toFixed(3), ((100 - shaded) / 100).toFixed(2), ((shaded + 10) / 100).toFixed(2)], 3, [dec]), `${shaded} daripada 100 = ${shaded}/100 = ${dec}.`, { visual: { k: "hgrid", shaded }, std: std(S("Perpuluhan dan grid seratus")) });
    });
    g.push(() => {
      const whole = year >= 5 ? int(r, 0, 3) : 0, t = int(r, 1, 9), v = +(whole + t / 10).toFixed(1);
      B.numberline(T.decm, "Perpuluhan pada garis nombor", 2, `Ketik ${v.toFixed(1)} pada garis nombor.`, v, { min: whole, max: whole + 1, step: 0.1, label: 0.5 }, `${v.toFixed(1)} ialah ${t} persepuluh selepas ${whole}.`, { format: "number_line", std: std(S("Kedudukan perpuluhan pada garis nombor")) });
    });
    g.push(() => {
      const ns = new Set(); while (ns.size < 4) ns.add((int(r, 1, 99) / (year >= 5 ? 100 : 10) + (year >= 5 ? int(r, 0, 2) : 0)).toFixed(year >= 5 ? 2 : 1));
      const arr = [...ns].sort((a, b) => a - b);
      B.order(T.decm, "Menyusun perpuluhan", 2, "Susun perpuluhan mengikut tertib menaik.", arr, `Tertib menaik: ${arr.join(", ")}.`, { format: "number_order", join: ", ", std: std(S("Membanding dan menyusun perpuluhan")) });
    });
  }

  // ---------- Wang ----------
  g.push(() => {
    const pool = year === 1 ? [5, 10, 20, 50, 100, 500, 1000] : year === 2 ? [10, 20, 50, 100, 500, 1000, 5000] : [10, 20, 50, 100, 500, 1000, 5000, 10000];
    const limit = [0, 1000, 10000, 100000, 100000, 100000, 100000][year], k = int(r, 2, year === 1 ? 4 : 6);
    const items = Array.from({ length: k }, () => pick(r, pool)); const sum = items.reduce((a, b) => a + b, 0);
    if (sum > limit) return;
    const step = sum % 100 ? 10 : 100;
    B.mcq(T.money, "Jumlah wang bergambar", 1, "Berapakah jumlah wang dalam gambar?", rm(sum), distinct(r, [sum + step, sum - step, sum + 5 * step, sum + 50, sum - 50].filter((x) => x > 0 && x !== sum), 3).map(rm), `Tambah semua wang kertas dan syiling: ${rm(sum)}.`, { visual: { k: "money", items }, check: "money", format: "count_select", std: std(S("Wang: mengenal pasti nilai dan menjumlah")) });
  });
  g.push(() => { // image MCQ: which money is enough
    const price = (year === 1 ? int(r, 2, 9) * 100 : int(r, 3, 40) * 50) + (year === 1 ? 0 : 0);
    const make = (target) => { const out = []; let left = target; for (const v of [5000, 1000, 500, 100, 50, 20, 10]) while (left >= v && out.length < 6) { out.push(v); left -= v; } return left === 0 ? out : null; };
    const enough = make(Math.ceil((price + int(r, 0, 3) * 100) / 100) * 100), short = make(Math.max(50, price - pick(r, [50, 100, 200])));
    const short2 = make(Math.max(10, price - pick(r, [10, 20, 300]))), short3 = make(Math.max(20, Math.floor(price / 2 / 10) * 10));
    if (!enough || !short || !short2 || !short3) return;
    const sets = [enough, short, short2, short3].map((s) => s.reduce((a, b) => a + b, 0));
    if (new Set(sets).size < 4 || sets.slice(1).some((x) => x >= price)) return;
    const [it] = pick(r, [["sebuah buku cerita"], ["sebatang pen"], ["sebiji bola"], ["sekotak pensel warna"], ["sebuah bekas air"]]);
    const labels = ["A", "B", "C", "D"], order = shuffle(r, [0, 1, 2, 3]), right = labels[order.indexOf(0)];
    const sets4 = [enough, short, short2, short3];
    B.mcq(T.money, "Wang yang mencukupi", 2, `Harga ${it} ialah ${rm(price)}. Pilih wang yang cukup untuk membelinya.`, right, labels.filter((l) => l !== right), `Hanya ${right} berjumlah sekurang-kurangnya ${rm(price)} (${rm(sets[0])}).`, { opt: (o) => ({ k: "money", items: sets4[order[labels.indexOf(o)]] }), format: "image_mcq", kbat: year >= 3, std: std(S("Wang: membuat keputusan pembelian")) });
  });
  if (year >= 3) {
    g.push(() => { // KBAT: price list table
      const items = distinct(r, [["Buku latihan", 350], ["Pensel", 120], ["Pemadam", 80], ["Pembaris", 150], ["Botol air", 890], ["Beg kecil", 1590], ["Pen", 250], ["Kotak pensel", 650]], 4);
      const n1 = pick(r, NAMES), a = items[0], b = items[1], qa = int(r, 2, 4), have = Math.ceil((a[1] * qa + b[1]) / 1000) * 1000 + (r() < 0.5 ? 1000 : 0);
      const cost = a[1] * qa + b[1], change = have - cost;
      B.mcq(T.money, "Senarai harga (KBAT)", 3, `${n1} membeli ${qa} ${a[0].toLowerCase()} dan 1 ${b[0].toLowerCase()}. Dia membayar dengan ${rm(have)}. Berapakah baki wangnya?`, rm(change), distinct(r, [change + 100, change - 50, cost, change + 10, change + a[1]].filter((x) => x > 0 && x !== change), 3).map(rm), `Jumlah harga: ${qa} × ${rm(a[1])} + ${rm(b[1])} = ${rm(cost)}. Baki: ${rm(have)} − ${rm(cost)} = ${rm(change)}.`, { visual: { k: "table", head: ["Barang", "Harga"], rows: items.map(([x, p]) => [x, rm(p)]) }, kbat: true, std: std(S("Penyelesaian masalah wang melibatkan beberapa operasi")) });
    });
  }

  // ---------- Masa dan Waktu ----------
  g.push(() => {
    const h = int(r, 1, 12), m = year === 1 ? pick(r, [0, 30]) : year === 2 ? int(r, 0, 11) * 5 : int(r, 0, 59);
    const ans = clockText(h, m), wrong = distinct(r, [clockText(m === 0 ? 12 : Math.max(1, Math.round(m / 5)), h * 5 % 60), clockText(h % 12 + 1, m), clockText(h, (m + 30) % 60), clockText((h + 10) % 12 + 1, m), clockText(h, (m + 5) % 60)], 3, [ans]);
    B.mcq(T.time, "Membaca jam", year === 1 ? 1 : 2, "Pukul berapakah yang ditunjukkan oleh jam ini?", ans, wrong, `Jarum pendek menunjukkan jam ${h}, jarum panjang menunjukkan ${m} minit: ${ans}.`, { visual: { k: "clock", h, m }, check: "clock", std: std(S("Membaca waktu pada jam analog")) });
  });
  if (year >= 4) {
    g.push(() => {
      const H = int(r, 13, 23), m = int(r, 0, 11) * 5, ans = `${clockText(H, m)} ${sesi(H)}`;
      B.mcq(T.time, "Sistem 24 jam", 2, `Jam digital menunjukkan waktu dalam sistem 24 jam. Apakah waktunya dalam sistem 12 jam?`, ans, distinct(r, [`${clockText(H, m)} pagi`, `${H}:${String(m).padStart(2, "0")} ${sesi(H)}`, `${clockText(H - 1, m)} ${sesi(H - 1)}`, `${clockText(H + 1, m)} ${sesi(H + 1)}`], 3, [ans]), `${String(H).padStart(2, "0")}${String(m).padStart(2, "0")} = ${ans}.`, { visual: { k: "clock", h: H, m, digital: true }, check: "clock", std: std(S("Sistem 12 jam dan 24 jam")) });
    });
    g.push(() => { // KBAT timetable
      const start = int(r, 7, 9) * 60 + int(r, 0, 3) * 15, acts = distinct(r, ["Matematik", "Sains", "Rehat", "Bahasa Melayu", "English", "Pendidikan Jasmani", "Sejarah"], 4);
      let t = start; const rows = acts.map((a) => { const d = pick(r, [30, 45, 60]); const row = [a, `${clockText(Math.floor(t / 60), t % 60)}`, `${clockText(Math.floor((t + d) / 60), (t + d) % 60)}`, d]; t += d; return row; });
      const i = int(r, 0, 3), [act, , , d] = rows[i];
      B.mcq(T.time, "Jadual waktu (KBAT)", 3, `Berdasarkan jadual, berapa lamakah masa untuk ${act}?`, `${d} minit`, distinct(r, ["15 minit", "30 minit", "45 minit", "60 minit", "90 minit"], 3, [`${d} minit`]), `${act} bermula ${rows[i][1]} dan tamat ${rows[i][2]}: ${d} minit.`, { visual: { k: "table", head: ["Aktiviti", "Mula", "Tamat"], rows: rows.map((x) => [x[0], x[1], x[2]]) }, kbat: true, std: std(S("Tempoh masa daripada jadual")) });
    });
  }
  g.push(() => { // order daily events
    const day = [["bangun tidur", 6], ["mandi dan bersiap", 6.5], ["bersarapan", 7], ["pergi ke sekolah", 7.25], ["rehat", 10], ["pulang dari sekolah", 13], ["makan tengah hari", 13.5], ["membuat kerja rumah", 15], ["makan malam", 19.5], ["tidur", 21.5]];
    const pickd = asc(distinct(r, day.map((_, i) => i), year <= 2 ? 4 : 5)).map((i) => day[i][0]);
    B.order(T.time, "Urutan peristiwa", 1, "Susun aktiviti harian ini mengikut urutan waktu.", pickd, `Urutan: ${pickd.join(" → ")}.`, { format: "drag_order", join: " → ", std: std(S("Urutan peristiwa dalam sehari")) });
  });

  // ---------- Ukuran: panjang, jisim, isi padu ----------
  if (year >= 2) {
    g.push(() => {
      const half = year >= 3 && r() < 0.5, start = year >= 4 && r() < 0.5 ? int(r, 1, 3) : 0, len = int(r, 3, 11) + (half ? 0.5 : 0);
      const mm = year >= 3 && r() < 0.4, ans = mm ? `${len * 10} mm` : `${len} cm`;
      const w = mm ? [`${len * 10 + 5} mm`, `${(len + start) * 10} mm`, `${len * 10 - 5} mm`, `${len} mm`] : [`${len + 1} cm`, `${len + start || len - 1} cm`, `${len - 0.5} cm`, `${len + 0.5} cm`];
      B.mcq(T.len, "Mengukur dengan pembaris", start ? 3 : 2, `Berapakah panjang pensel ini${mm ? " dalam milimeter" : ""}?${start ? " (Perhatikan pensel tidak bermula pada 0.)" : ""}`, ans, distinct(r, w.filter((x) => x !== ans), 3), start ? `Pensel bermula pada ${start} cm dan berakhir pada ${start + len} cm: ${start + len} − ${start} = ${len} cm${mm ? ` = ${len * 10} mm` : ""}.` : `Pensel bermula pada 0 dan berakhir pada ${len} cm${mm ? ` = ${len * 10} mm` : ""}.`, { visual: { k: "ruler", len, start: start || undefined, max: Math.max(12, Math.ceil(start + len) + 1), unit: mm ? "mm" : undefined }, check: "ruler", kbat: !!start, std: std(S("Mengukur panjang menggunakan pembaris")) });
    });
    g.push(() => {
      const kg = year <= 2 || r() < 0.5, max = kg ? pick(r, year >= 4 ? [5, 10] : [5, 10]) : 1000, step = kg ? (year >= 4 ? 0.5 : 1) : year === 3 ? 100 : 50;
      const value = +(int(r, 1, max / step - 1) * step).toFixed(1);
      const ans = `${value} ${kg ? "kg" : "g"}`, [e] = pick(r, [["🍉"], ["🍍"], ["🥥"], ["🎃"], ["🧺"], ["📦"]]);
      B.mcq(T.mass, "Membaca skala timbang", 2, "Berapakah jisim barang pada penimbang ini?", ans, distinct(r, [value + step, value - step, value + 2 * step, value / 2].filter((x) => x > 0 && x !== value).map((x) => `${+x.toFixed(1)} ${kg ? "kg" : "g"}`), 3), `Jarum menunjuk ${value} ${kg ? "kg" : "g"}.`, { visual: { k: "scale", value, max, unit: kg ? "kg" : "g", e, minor: step }, check: "scale", std: std(S("Membaca skala jisim")) });
    });
    g.push(() => {
      const l = year === 2 || r() < 0.4, max = l ? pick(r, [5, 10]) : pick(r, [500, 1000]), step = l ? (year >= 4 ? 0.5 : 1) : max / 10;
      const value = +(int(r, 1, max / step - 1) * step).toFixed(1), unit = l ? "ℓ" : "ml";
      B.mcq(T.vol, "Membaca bikar", 2, "Berapakah isi padu air dalam bekas ini?", `${value} ${unit}`, distinct(r, [value + step, value - step, value + 2 * step, max - value].filter((x) => x > 0 && x !== value).map((x) => `${+x.toFixed(1)} ${unit}`), 3), `Paras air berada pada ${value} ${unit}.`, { visual: { k: "jug", value, max, unit: l ? "l" : "ml", minor: step }, check: "jug", std: std(S("Membaca skala isi padu cecair")) });
    });
  } else {
    g.push(() => { // Y1: compare lengths with pictures (image MCQ)
      const lens = distinct(r, [3, 4, 5, 6, 7, 8, 9, 10], 3), long = r() < 0.5, ans = long ? Math.max(...lens) : Math.min(...lens);
      const labels = ["A", "B", "C"], right = labels[lens.indexOf(ans)];
      B.mcq(T.len, "Membanding panjang", 1, `Pensel manakah paling ${long ? "panjang" : "pendek"}?`, right, labels.filter((x) => x !== right), `Pensel ${right} paling ${long ? "panjang" : "pendek"}.`, { opt: (o) => ({ k: "ruler", len: lens[labels.indexOf(o)], max: 10 }), format: "image_mcq", std: std(S("Membanding panjang objek")) });
    });
  }

  // ---------- Ruang ----------
  g.push(() => {
    const flat = year <= 3 ? ["segi empat sama", "segi empat tepat", "segi tiga", "bulatan"] : ["segi empat sama", "segi empat tepat", "segi tiga", "bulatan", "pentagon", "heksagon", "oktagon", "trapezium", "lelayang", "semi bulatan"];
    const solid = ["kubus", "kuboid", "silinder", "kon", "sfera", "piramid", ...(year >= 4 ? ["prisma", "hemisfera"] : [])];
    const three = r() < 0.5, set = three ? solid : flat, list = distinct(r, set, 4), target = pick(r, list);
    const right = "ABCD"[list.indexOf(target)];
    B.mcq(T.shape, three ? "Mengenal bentuk 3D" : "Mengenal bentuk 2D", 1, `Bentuk manakah ${target}?`, right, ["A", "B", "C", "D"].filter((x) => x !== right), `Bentuk ${right} ialah ${target}.`, { visual: { k: "shapes", list }, format: "image_mcq", std: std(S(three ? "Bentuk tiga dimensi" : "Bentuk dua dimensi")) });
  });
  g.push(() => {
    const all = [["segi tiga", 3, "sisi"], ["segi empat sama", 4, "sisi"], ["pentagon", 5, "sisi"], ["heksagon", 6, "sisi"], ["oktagon", 8, "sisi"], ["kubus", 6, "permukaan"], ["kuboid", 6, "permukaan"], ["piramid", 5, "permukaan"], ["kubus", 8, "bucu"], ["kubus", 12, "tepi"], ["kon", 1, "bucu"], ["silinder", 3, "permukaan"]];
    const [s, n, what] = pick(r, all.filter((x) => year >= 3 || x[2] === "sisi" || x[0] === "kubus"));
    B.mcq(T.shape, "Sifat bentuk", 2, `Berapakah bilangan ${what} bagi bentuk ini?`, n, near(r, n, 3, 0), `${s[0].toUpperCase() + s.slice(1)} mempunyai ${n} ${what}.`, { visual: { k: "shape", shape: s }, format: "image_mcq", std: std(S("Ciri-ciri bentuk")) });
  });
  if (year >= 3) {
    g.push(() => { // area / perimeter on a grid
      const w = int(r, 2, 6), h = int(r, 2, 5), cut = year >= 5 && r() < 0.5;
      const cells = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(cut && x === w - 1 && y === 0)) cells.push([x + 1, y + 1]);
      const area = cells.length, perim = 2 * (w + h);
      if (r() < 0.6 || cut) B.mcq(T.shape, "Luas pada grid", 2, "Setiap petak ialah 1 cm². Berapakah luas kawasan berlorek?", `${area} cm²`, near(r, area, 3, 1).map((x) => `${x} cm²`), `Bilang petak berlorek: ${area} petak = ${area} cm².`, { visual: { k: "grid", w: w + 2, h: h + 2, cells }, check: "grid-area", std: std(S("Luas dengan membilang petak")) });
      else B.mcq(T.shape, "Perimeter pada grid", 2, "Setiap sisi petak ialah 1 cm. Berapakah perimeter segi empat tepat berlorek?", `${perim} cm`, distinct(r, [area, perim + 2, perim - 2, w + h].filter((x) => x !== perim).map((x) => `${x} cm`), 3), `Perimeter = ${w} + ${h} + ${w} + ${h} = ${perim} cm.`, { visual: { k: "grid", w: w + 2, h: h + 2, cells }, std: std(S("Perimeter bentuk")) });
    });
  }
  if (year >= 4) {
    g.push(() => {
      const l = int(r, 2, 5), w = int(r, 1, 4), h = int(r, 1, 4), v = l * w * h;
      B.mcq(T.shape, "Isi padu kubus unit", 2, "Pepejal ini dibina daripada kubus 1 cm³. Berapakah isi padunya?", `${v} cm³`, near(r, v, 3, 1, 3, w).map((x) => `${x} cm³`), `${l} × ${w} × ${h} = ${v} cm³.`, { visual: { k: "cubes", l, w, h }, check: "cubes", std: std(S("Isi padu pepejal")) });
    });
  }
  if (year >= 5) {
    g.push(() => {
      const size = 8, pts = distinct(r, Array.from({ length: 64 }, (_, i) => [i % 8 + 1, Math.floor(i / 8) + 1]).filter(([x, y]) => x <= size && y <= size), 3);
      const labels = ["P", "Q", "R"], i = int(r, 0, 2), [x, y] = pts[i], ans = `(${x}, ${y})`;
      B.mcq(T.shape, "Koordinat", 2, `Apakah koordinat titik ${labels[i]}?`, ans, distinct(r, [`(${y}, ${x})`, `(${x + 1}, ${y})`, `(${x}, ${y - 1})`, ...pts.filter((_, k) => k !== i).map(([a, b]) => `(${a}, ${b})`)].filter((s) => s !== ans), 3), `Bergerak ${x} unit ke kanan, kemudian ${y} unit ke atas: ${ans}.`, { visual: { k: "coord", size, points: pts.map(([px, py], k) => ({ x: px, y: py, label: labels[k] })) }, std: std(S("Koordinat dalam sukuan pertama")) });
    });
  }

  // ---------- Pengurusan Data ----------
  if (year >= 2) {
    g.push(() => {
      const fr = distinct(r, [["Epal", "🍎"], ["Pisang", "🍌"], ["Mangga", "🥭"], ["Tembikai", "🍉"], ["Anggur", "🍇"]], 4), per = year === 2 ? 1 : pick(r, [2, 5, 10]);
      const vals = fr.map(() => int(r, 1, year === 2 ? 8 : 8) * per);
      const [e] = pick(r, [["🙂"], ["⭐"], ["👤"]]);
      const i = int(r, 0, 3), j = (i + int(r, 1, 3)) % 4, ask = int(r, 0, 2);
      const title = "Buah kegemaran murid";
      if (ask === 0) B.mcq(T.data, "Piktograf", 1, `Berapakah murid yang memilih ${fr[i][0].toLowerCase()}?`, vals[i], near(r, vals[i], 3, 0, 3, per), `${vals[i] / per} simbol × ${per} = ${vals[i]} murid.`, { visual: { k: "picto", labels: fr.map((f) => f[0]), values: vals, e, per, title }, std: std(S("Mentafsir piktograf")) });
      else if (ask === 1) { if (vals[i] === vals[j]) return; B.mcq(T.data, "Piktograf", 2, `Berapakah beza bilangan murid yang memilih ${fr[i][0].toLowerCase()} dan ${fr[j][0].toLowerCase()}?`, Math.abs(vals[i] - vals[j]), near(r, Math.abs(vals[i] - vals[j]), 3, 0, 3, per), `${Math.max(vals[i], vals[j])} − ${Math.min(vals[i], vals[j])} = ${Math.abs(vals[i] - vals[j])}.`, { visual: { k: "picto", labels: fr.map((f) => f[0]), values: vals, e, per, title }, kbat: true, std: std(S("Mentafsir piktograf")) }); }
      else { const top = Math.max(...vals); if (vals.filter((v) => v === top).length > 1) return; const ans = fr[vals.indexOf(top)][0]; B.mcq(T.data, "Piktograf", 1, "Buah manakah paling digemari?", ans, fr.map((f) => f[0]).filter((x) => x !== ans), `${ans} mempunyai paling banyak simbol (${top}).`, { visual: { k: "picto", labels: fr.map((f) => f[0]), values: vals, e, per, title }, std: std(S("Mentafsir piktograf")) }); }
    });
  }
  if (year >= 3) {
    g.push(() => {
      const days = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat"], unit = year >= 5 ? pick(r, [10, 20, 50]) : pick(r, [1, 2, 5]);
      const vals = days.map(() => int(r, 2, 9) * unit), ask = int(r, 0, 3), what = pick(r, [["buku dipinjam", "buku"], ["botol dikitar semula", "botol"], ["murid datang awal", "murid"]]);
      const v = { k: "bars", labels: days, values: vals, title: `Bilangan ${what[0]}` };
      const total = vals.reduce((a, b) => a + b, 0);
      if (ask === 0) { const i = int(r, 0, 4); B.mcq(T.data, "Carta palang", 1, `Berapakah ${what[0]} pada hari ${days[i]}?`, vals[i], near(r, vals[i], 3, 0, 3, unit), `Palang ${days[i]} mencapai ${vals[i]}.`, { visual: v, std: std(S("Mentafsir carta palang")) }); }
      else if (ask === 1) B.mcq(T.data, "Carta palang (KBAT)", 3, `Berapakah jumlah ${what[0]} dari Isnin hingga Jumaat?`, total, near(r, total, 3, 0, 3, unit), `${vals.join(" + ")} = ${total}.`, { visual: v, kbat: true, std: std(S("Menyelesaikan masalah daripada carta palang")) });
      else if (ask === 2 && year >= 5) { if (total % 5) return; B.mcq(T.data, "Purata daripada carta (KBAT)", 3, `Berapakah purata ${what[0]} sehari?`, total / 5, near(r, total / 5, 3, 0, 3, unit), `Jumlah ${total} ÷ 5 hari = ${total / 5}.`, { visual: v, kbat: true, std: std(S("Purata daripada data")) }); }
      else { const top = Math.max(...vals); if (vals.filter((x) => x === top).length > 1) return; const ans = days[vals.indexOf(top)]; B.mcq(T.data, "Carta palang", 1, `Hari manakah paling banyak ${what[0]}?`, ans, distinct(r, days.filter((d) => d !== ans), 3), `Palang ${ans} paling tinggi (${top}).`, { visual: v, std: std(S("Mentafsir carta palang")) }); }
    });
  }

  // ---------- Pola Nombor ----------
  g.push(() => {
    if (year === 1 && r() < 0.5) { // visual pattern
      const unit = distinct(r, ["🔺", "🔵", "🟩", "⭐", "🟨", "❤️"], int(r, 2, 3)), len = 7, seq = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
      const ans = seq[len - 1];
      B.mcq(T.pat, "Pola gambar", 1, "Apakah gambar seterusnya dalam pola ini?", ans, distinct(r, ["🔺", "🔵", "🟩", "⭐", "🟨", "❤️"], 3, [ans]), `Pola berulang: ${unit.join(" ")}.`, { visual: { k: "seq", items: [...seq.slice(0, len - 1), "?"] }, format: "visual_pattern", std: std(S("Pola berulang")) });
      return;
    }
    const step = pick(r, year === 1 ? [1, 2, 5, 10] : year === 2 ? [2, 5, 10, 100] : year === 3 ? [25, 50, 100, 1000] : [250, 500, 1000, 5000]), down = year >= 2 && r() < 0.3;
    const start = int(r, 1, 9) * step + (down ? step * 6 : 0), seq = Array.from({ length: 6 }, (_, i) => start + (down ? -1 : 1) * i * step);
    const hole = int(r, 2, 5), ans = seq[hole];
    B.mcq(T.pat, "Nombor yang hilang", 1, `Apakah nombor yang hilang dalam pola ini?`, fmt(ans), near(r, ans, 3, 0, 2, step).map(fmt).concat(fmt(ans + 1)).filter((x, i, a) => a.indexOf(x) === i && x !== fmt(ans)).slice(0, 3), `Pola ${down ? "menurun" : "menaik"} ${fmt(step)}: ${seq.map(fmt).join(", ")}.`, { visual: { k: "seq", items: seq.map((x, i) => (i === hole ? "?" : fmt(x))) }, format: "missing_number", std: std(S("Pola nombor")) });
  });

  // ---------- Operasi bergabung / Nisbah ----------
  if (year >= 4) {
    g.push(() => {
      const a = int(r, 2, 20), b = int(r, 2, 9), c = int(r, 2, 9), right = a + b * c, n1 = pick(r, NAMES);
      if (r() < 0.5) B.spot(T.mix, "Kesan kesilapan", 3, `${n1} menyelesaikan ${a} + ${b} × ${c}. Ketik langkah yang salah.`, [`${a} + ${b} × ${c}`, "=", `${a + b} × ${c}`, "=", `${(a + b) * c}`], 2, `Darab dahulu: ${b} × ${c} = ${b * c}, kemudian ${a} + ${b * c} = ${right}.`, { format: "spot_mistake", kbat: true, std: std(S("Operasi bergabung: tertib operasi")) });
      else { const off = pick(r, [10, -10, 1, -1]); B.spot(T.mix, "Kesan kesilapan", 3, `${n1} menyelesaikan ${a} + ${b} × ${c}. Ketik langkah yang salah.`, [`${a} + ${b} × ${c}`, "=", `${a} + ${b * c}`, "=", `${right + off}`], 4, `Langkah pertama betul (${b} × ${c} = ${b * c}), tetapi ${a} + ${b * c} = ${right}, bukan ${right + off}.`, { format: "spot_mistake", kbat: true, std: std(S("Operasi bergabung: tertib operasi")) }); }
    });
  }
  if (year >= 6) {
    g.push(() => {
      const [a, b] = distinct(r, OBJ, 2), na = int(r, 1, 6), nb = int(r, 1, 6); if (na === nb) return;
      const gcd = (x, y) => (y ? gcd(y, x % y) : x), k = gcd(na, nb), ans = `${na / k} : ${nb / k}`;
      B.mcq(T.ratio, "Nisbah bergambar", 2, `Apakah nisbah ${a[1]} kepada ${b[1]} dalam bentuk termudah?`, ans, distinct(r, [`${nb / k} : ${na / k}`, `${na} : ${na + nb}`, `${na + 1} : ${nb}`, `${na} : ${nb + 1}`].filter((x) => x !== ans), 3), `${na} ${a[1]} : ${nb} ${b[1]} = ${ans}.`, { visual: { k: "count", items: [{ e: a[0], n: na }, { e: b[0], n: nb }] }, std: std(S("Nisbah dua kuantiti")) });
    });
  }
  run(B, g.map((f) => [1, f]), 160);
}

// ============================================================ BAHASA MELAYU
const BM_STORY = [
  // [tajuk, (n, k) => passage, questions: [soalan, jawapan, salah[], penjelasan, kbat?]]
  (r) => {
    const n = pick(r, NAMES), place = pick(r, ["Zoo Negara", "Taman Tasik Perdana", "pantai Teluk Cempedak", "Muzium Negara", "kebun datuk"]), who = pick(r, ["ayah", "ibu", "datuk", "kakak"]), day = pick(r, ["Sabtu", "Ahad"]), ride = pick(r, ["kereta", "bas", "kereta api", "teksi"]), saw = pick(r, ["gajah", "zirafah", "rama-rama", "penyu", "pokok durian"]), feel = pick(r, ["gembira", "seronok"]);
    return { title: `Hari ${day} yang Menyeronokkan`, text: `Pada hari ${day}, ${n} pergi ke ${place} bersama ${who}. Mereka menaiki ${ride}. Di sana, ${n} melihat ${saw}. ${n} berasa sangat ${feel}. Sebelum pulang, mereka makan nasi lemak bersama-sama.`, qs: [
      [`Bilakah ${n} pergi ke ${place}?`, `Hari ${day}`, [`Hari ${day === "Sabtu" ? "Ahad" : "Sabtu"}`, "Hari Isnin", "Hari Jumaat"], `Ayat pertama menyebut "Pada hari ${day}".`],
      [`${n} pergi bersama siapa?`, who, distinct(r, ["ayah", "ibu", "datuk", "kakak", "guru"], 3, [who]), `${n} pergi bersama ${who}.`],
      [`Apakah kenderaan yang mereka naiki?`, ride, distinct(r, ["kereta", "bas", "kereta api", "teksi", "basikal"], 3, [ride]), `Mereka menaiki ${ride}.`],
      [`Bagaimanakah perasaan ${n}?`, feel, ["sedih", "takut", "marah"], `Petikan menyatakan ${n} berasa sangat ${feel}.`],
    ] };
  },
  (r) => {
    const n = pick(r, NAMES), pet = pick(r, [["kucing", "Comel", "ikan"], ["arnab", "Tompok", "lobak merah"], ["kucing", "Oyen", "makanan kucing"]]), place = pick(r, ["bawah meja", "dalam kotak", "belakang pasu bunga"]);
    return { title: `${pet[1]} Hilang`, text: `${n} mempunyai seekor ${pet[0]} bernama ${pet[1]}. Pada suatu pagi, ${pet[1]} tidak kelihatan. ${n} mencari ${pet[1]} di sekeliling rumah. Akhirnya, ${n} menjumpai ${pet[1]} sedang tidur di ${place}. ${n} memberi ${pet[1]} ${pet[2]} kerana ${pet[1]} tentu lapar.`, qs: [
      [`Apakah nama ${pet[0]} ${n}?`, pet[1], distinct(r, ["Comel", "Tompok", "Oyen", "Belang", "Si Putih"], 3, [pet[1]]), `${pet[0][0].toUpperCase() + pet[0].slice(1)} itu bernama ${pet[1]}.`],
      [`Di manakah ${n} menjumpai ${pet[1]}?`, `di ${place}`, distinct(r, ["di bawah meja", "di dalam kotak", "di belakang pasu bunga", "di atas pokok", "di dalam kereta"].filter((x) => x !== `di ${place}`), 3), `${pet[1]} sedang tidur di ${place}.`],
      [`Mengapakah ${n} memberi ${pet[1]} ${pet[2]}?`, `Kerana ${pet[1]} tentu lapar`, ["Kerana hari jadi", "Kerana disuruh ibu", "Kerana mahu bermain"], `Ayat terakhir: "kerana ${pet[1]} tentu lapar".`, true],
      [`Pada pendapat kamu, apakah sifat ${n}?`, "penyayang", ["pemalas", "pemarah", "penakut"], `${n} mencari dan memberi makan haiwan peliharaannya: dia penyayang.`, true],
    ] };
  },
  (r) => {
    const n = pick(r, NAMES), [act, tool] = pick(r, [["gotong-royong membersihkan kelas", "penyapu"], ["menanam pokok bunga di taman sekolah", "cangkul kecil"], ["mengutip sampah di tepi pantai", "sarung tangan"]]), mins = pick(r, [30, 45, 60]), time = pick(r, ["8:00 pagi", "7:30 pagi", "9:00 pagi"]);
    return { title: "Gotong-royong", text: `Murid Tahun ${pick(r, [3, 4, 5])} Bestari mengadakan aktiviti ${act}. Aktiviti bermula pada pukul ${time} dan berlangsung selama ${mins} minit. ${n} membawa ${tool} dari rumah. Guru kelas memuji murid-murid kerana bekerjasama. Selepas itu, kawasan menjadi bersih dan cantik.`, qs: [
      [`Apakah aktiviti yang diadakan?`, act, distinct(r, ["gotong-royong membersihkan kelas", "menanam pokok bunga di taman sekolah", "mengutip sampah di tepi pantai", "pertandingan bola sepak"], 3, [act]), `Petikan menyatakan aktiviti ${act}.`],
      [`Berapa lamakah aktiviti itu berlangsung?`, `${mins} minit`, distinct(r, ["30 minit", "45 minit", "60 minit", "15 minit"], 3, [`${mins} minit`]), `Aktiviti berlangsung selama ${mins} minit.`],
      [`Mengapakah guru memuji murid-murid?`, "Kerana mereka bekerjasama", ["Kerana mereka pulang awal", "Kerana mereka mendapat hadiah", "Kerana mereka bermain"], `Guru memuji kerana murid bekerjasama.`],
      [`Apakah pengajaran daripada petikan ini?`, "Kita mesti bekerjasama untuk menjaga kebersihan", ["Kita mesti bermain setiap hari", "Kita tidak perlu menolong orang", "Kita mesti pulang awal"], `Murid bekerjasama dan kawasan menjadi bersih.`, true],
    ] };
  },
];
const BM_SENT = [
  ["Ali", "membaca", "buku", "di perpustakaan."], ["Ibu", "memasak", "nasi lemak", "di dapur."], ["Adik", "bermain", "bola", "di padang."], ["Ayah", "mencuci", "kereta", "di halaman rumah."],
  ["Kami", "menanam", "pokok bunga", "di taman."], ["Siti", "menyiram", "pokok", "setiap pagi."], ["Murid-murid", "menyanyikan", "lagu Negaraku", "dengan bersemangat."], ["Kakak", "menjahit", "baju kurung", "untuk adik."],
  ["Datuk", "memancing", "ikan", "di sungai."], ["Pak cik", "menjual", "sayur-sayuran", "di pasar."], ["Guru", "mengajar", "Matematik", "di dalam kelas."], ["Mei Ling", "melukis", "gambar pemandangan", "dengan cantik."],
];
const BM_SALAH = [ // [ayat betul, index perkataan salah, perkataan salah, penjelasan]
  ["Saya pergi ke sekolah dengan basikal.", 3, "sekola", "Ejaan yang betul ialah \"sekolah\"."], ["Ibu membeli sayur di pasar.", 2, "sayor", "Ejaan yang betul ialah \"sayur\"."], ["Adik minum susu setiap pagi.", 2, "susuh", "Ejaan yang betul ialah \"susu\"."],
  ["Kami bermain di padang selepas sekolah.", 1, "bermian", "Ejaan yang betul ialah \"bermain\"."], ["Ayah membaca surat khabar di ruang tamu.", 1, "membca", "Ejaan yang betul ialah \"membaca\"."], ["Kucing itu tidur di atas kerusi.", 0, "Kucin", "Ejaan yang betul ialah \"Kucing\"."],
  ["Saya suka makan buah rambutan.", 4, "rambotan", "Ejaan yang betul ialah \"rambutan\"."], ["Murid-murid berbaris di tapak perhimpunan.", 1, "berbaris", null], ["Hujan turun dengan lebat semalam.", 3, "lebah", "Perkataan yang betul ialah \"lebat\" (lebah ialah serangga)."],
  ["Kakak menyapu sampah di halaman.", 1, "menyapuh", "Ejaan yang betul ialah \"menyapu\"."], ["Pak cik itu seorang nelayan.", 4, "nelayang", "Ejaan yang betul ialah \"nelayan\"."], ["Datuk menanam pokok pisang.", 1, "menanan", "Ejaan yang betul ialah \"menanam\"."],
].filter((x) => x[3]);

function bmBuild(year, B, r) {
  const g = [];
  const S = (t) => `Bahasa Melayu ${Y(year)} · ${t}`;
  // Pemahaman (passage + questions)
  g.push(() => {
    const story = pick(r, BM_STORY.slice(0, year <= 2 ? 2 : 3))(r), q = pick(r, story.qs.slice(0, year <= 2 ? 3 : 4));
    const [soalan, jawapan, salah, why, kbat] = q;
    if (new Set([jawapan, ...salah]).size < 4) return;
    B.mcq("Pemahaman", "Petikan", kbat ? 3 : 2, soalan, jawapan, salah.slice(0, 3), why, { passage: { title: story.title, text: story.text }, kbat: !!kbat, format: "passage", std: std(S("Kemahiran membaca: memahami petikan")) });
  });
  // Susun ayat
  g.push(() => {
    const s = pick(r, BM_SENT), words = s.flatMap((w) => (year <= 2 ? [w] : w.split(" ")));
    if (words.length > (year <= 2 ? 5 : 9)) return;
    B.order("Tatabahasa", "Susun perkataan menjadi ayat", year <= 2 ? 1 : 2, "Susun perkataan berikut menjadi ayat yang betul.", words, `Ayat yang betul: ${words.join(" ")}`, { join: " ", format: "sentence_order", std: std(S("Membina ayat yang gramatis")) });
  });
  // Kesan kesilapan ejaan
  g.push(() => {
    const [ayat, i, salah, why] = pick(r, BM_SALAH), w = ayat.split(" "), shown = [...w];
    const punct = /[.!?]$/.test(shown[i]) ? shown[i].slice(-1) : "";
    shown[i] = salah + (punct && !salah.endsWith(punct) ? punct : "");
    B.spot("Suku Kata", "Kesan kesilapan ejaan", 2, "Ketik perkataan yang salah ejaannya.", shown, i, why, { format: "spot_mistake", std: std(S("Mengeja perkataan dengan betul")) });
  });
  // Kesan kesilapan penjodoh bilangan
  g.push(() => {
    const keys = Object.keys(PJ).filter((k) => k !== "seorang" && (year >= 3 || ["seekor", "sebuah", "sebatang", "sehelai", "sebiji"].includes(k)));
    const right = pick(r, keys), noun = pick(r, PJ[right]), wrongPj = pick(r, keys.filter((k) => k !== right && !PJ[k].includes(noun)));
    const n1 = pick(r, NAMES), sentence = [n1, "melihat", wrongPj, `${noun}.`];
    if (!wrongPj) return;
    B.spot("Tatabahasa", "Kesan kesilapan penjodoh bilangan", 2, "Ketik perkataan yang salah dalam ayat ini.", sentence, 2, `Penjodoh bilangan yang betul untuk "${noun}" ialah "${right}".`, { format: "spot_mistake", std: std(S("Penjodoh bilangan")) });
  });
  // Gambar dan perkataan (Tahun 1–3)
  if (year <= 3) {
    g.push(() => {
      const p = pick(r, PIC), same = PIC.filter((x) => x[3] === p[3] && x[1] !== p[1]).map((x) => x[1]);
      B.mcq("Kosa Kata", "Gambar dan perkataan", 1, "Apakah nama gambar ini?", p[1], distinct(r, same, 3), `Gambar ini ialah ${p[1]}.`, { visual: { k: "pic", e: p[0] }, format: "image_mcq", std: std(S("Mengenal perkataan berdasarkan gambar")) });
    });
    g.push(() => {
      const four = distinct(r, PIC, 4);
      if (new Set(four.map((x) => x[1])).size < 4) return;
      B.match("Kosa Kata", "Padankan gambar dengan perkataan", 1, "Padankan setiap gambar dengan perkataan yang betul.", four.map((x) => [x[0], x[1]]), four.map((x) => `${x[0]} ${x[1]}`).join(", "), { format: "match_pictures", std: std(S("Mengenal perkataan berdasarkan gambar")) });
    });
  }
  run(B, g.map((f) => [1, f]), 150);
}

// ================================================================== ENGLISH
const EN_STORY = [
  (r) => {
    const n = pick(r, NAMES), place = pick(r, ["the zoo", "the beach", "the museum", "the night market", "the park"]), who = pick(r, ["Grandpa", "Grandma", "Uncle Raj", "Aunt Mei"]), day = pick(r, ["Saturday", "Sunday"]), saw = pick(r, ["an elephant", "a turtle", "a big kite", "a colourful bird"]), feel = pick(r, ["happy", "excited"]);
    return { title: `A Fun ${day}`, text: `On ${day}, ${n} went to ${place} with ${who}. They went there by bus. At ${place}, ${n} saw ${saw}. ${n} felt very ${feel}. Before going home, they bought some ice cream.`, qs: [
      [`When did ${n} go to ${place}?`, `On ${day}`, [`On ${day === "Saturday" ? "Sunday" : "Saturday"}`, "On Monday", "On Friday"], `The first sentence says "On ${day}".`],
      [`Who went with ${n}?`, who, distinct(r, ["Grandpa", "Grandma", "Uncle Raj", "Aunt Mei", "Teacher Lim"], 3, [who]), `${n} went with ${who}.`],
      [`How did they go to ${place}?`, "By bus", ["By car", "By train", "On foot"], `"They went there by bus."`],
      [`How did ${n} feel?`, feel[0].toUpperCase() + feel.slice(1), ["Sad", "Angry", "Scared"], `The text says ${n} felt very ${feel}.`],
    ] };
  },
  (r) => {
    const n = pick(r, NAMES), [plant, days] = pick(r, [["a bean plant", 7], ["a sunflower", 10], ["a chilli plant", 14]]), cm = pick(r, [5, 8, 12]);
    return { title: "My Little Garden", text: `${n} planted ${plant} in a pot. Every morning, ${n} watered it and put the pot near the window so it could get sunlight. After ${days} days, the plant was ${cm} centimetres tall. ${n} was proud because the plant grew well. ${n} wrote about it in a diary.`, qs: [
      [`What did ${n} plant?`, plant[0].toUpperCase() + plant.slice(1), distinct(r, ["A bean plant", "A sunflower", "A chilli plant", "A mango tree"].filter((x) => x.toLowerCase() !== plant), 3), `${n} planted ${plant}.`],
      [`Why did ${n} put the pot near the window?`, "So it could get sunlight", ["So it could get rain", "So it would be safe from cats", "So friends could see it"], `"…so it could get sunlight."`, true],
      [`How tall was the plant after ${days} days?`, `${cm} centimetres`, distinct(r, ["5 centimetres", "8 centimetres", "12 centimetres", "20 centimetres"].filter((x) => x !== `${cm} centimetres`), 3), `It was ${cm} centimetres tall.`],
      [`What can we learn from ${n}?`, "Caring for plants every day helps them grow", ["Plants do not need water", "We should forget our plants", "Plants grow without sunlight"], `${n} watered the plant and gave it sunlight every day, so it grew well.`, true],
    ] };
  },
];
const EN_SENT = [["I", "go", "to school", "by bus."], ["My mother", "cooks", "fried rice", "in the kitchen."], ["The children", "are playing", "football", "in the field."], ["We", "visited", "our grandparents", "last Sunday."], ["She", "reads", "a story book", "every night."], ["The cat", "is sleeping", "under", "the table."], ["My father", "washes", "the car", "on Saturday."], ["They", "planted", "flowers", "in the garden."], ["Ravi", "drinks", "a glass of milk", "every morning."], ["Our teacher", "tells", "us", "a funny story."]];
const EN_WRONG = [ // [sentence words, wrong index, wrong word, why]
  ["She", "goes", "to", "school", "every", "day."], ["They", "were", "happy", "yesterday."], ["I", "have", "two", "cats."], ["He", "played", "football", "last", "Sunday."], ["There", "are", "three", "apples", "on", "the", "table."], ["My", "brother", "is", "taller", "than", "me."], ["We", "ate", "nasi", "lemak", "yesterday."], ["The", "birds", "are", "singing", "in", "the", "tree."],
];
const EN_FIX = [[1, "go", "\"She\" takes \"goes\"."], [1, "was", "\"They\" takes \"were\"."], [3, "cat", "Two cats — plural takes -s."], [1, "play", "\"Last Sunday\" is the past: \"played\"."], [1, "is", "\"Three apples\" is plural: \"are\"."], [3, "tall", "Comparing two people needs \"taller\"."], [1, "eat", "\"Yesterday\" is in the past: \"ate\"."], [2, "is", "\"The birds\" is plural: \"are\"."]];

// Year 1–2 picture stories, written the way school English papers do them: a picture, five or six short sentences,
// then questions whose answers are all in the text. Every option is a correct English phrase or sentence.
// [title, picture, text, [[question, answer, [wrong ×3], why, kbat?], …]]
const EN_PIC_STORY = [
  ["Comot the Cat", "🐱", "This is Comot. Comot is a cat. She is hungry. She goes to the kitchen. Mother gives her some fish. Comot is very happy.", [
    ["What is the cat's name?", "Comot", ["Kitty", "Coco", "Mother"], "The first sentence says: \"This is Comot.\""],
    ["How does Comot feel at first?", "She is hungry.", ["She is sleepy.", "She is angry.", "She is cold."], "The text says: \"She is hungry.\""],
    ["Who gives Comot some fish?", "Mother", ["Father", "Grandma", "A friend"], "\"Mother gives her some fish.\""],
    ["How does Comot feel at the end?", "She is very happy.", ["She is very sad.", "She is very hungry.", "She is very scared."], "The last sentence says: \"Comot is very happy.\""],
  ]],
  ["Kiki the Frog", "🐸", "Kiki is a green frog. She lives near a pond. Every morning, she jumps on a big leaf. She catches flies with her long tongue. Kiki sings at night.", [
    ["What colour is Kiki?", "Green", ["Brown", "Yellow", "Red"], "\"Kiki is a green frog.\""],
    ["Where does Kiki live?", "Near a pond", ["In a tree", "In a house", "Under a car"], "\"She lives near a pond.\""],
    ["How does Kiki catch flies?", "With her long tongue", ["With her hands", "With a net", "With her feet"], "\"She catches flies with her long tongue.\""],
    ["When does Kiki sing?", "At night", ["In the morning", "At noon", "After school"], "The last sentence says: \"Kiki sings at night.\""],
  ]],
  ["Lina's Kite", "🪁", "Lina has a red kite. On Sunday, she goes to the field with her father. It is very windy. The kite flies high in the sky. Lina laughs and claps her hands.", [
    ["What colour is Lina's kite?", "Red", ["Blue", "Yellow", "Green"], "\"Lina has a red kite.\""],
    ["Who goes to the field with Lina?", "Her father", ["Her mother", "Her brother", "Her teacher"], "\"She goes to the field with her father.\""],
    ["What is the weather like?", "It is very windy.", ["It is raining.", "It is very hot.", "It is dark."], "\"It is very windy.\" The wind helps the kite fly."],
    ["How does Lina feel?", "She is happy.", ["She is sad.", "She is angry.", "She is scared."], "Lina laughs and claps her hands, so she is happy.", true],
  ]],
  ["Mimi the Rabbit", "🐰", "Mimi is a white rabbit. She has long ears and a short tail. She lives in a garden. Mimi likes to eat carrots. She hops very fast.", [
    ["What colour is Mimi?", "White", ["Black", "Brown", "Grey"], "\"Mimi is a white rabbit.\""],
    ["What are Mimi's ears like?", "They are long.", ["They are short.", "They are small.", "They are round."], "\"She has long ears and a short tail.\""],
    ["Where does Mimi live?", "In a garden", ["In a pond", "In a cave", "In a nest"], "\"She lives in a garden.\""],
    ["What does Mimi like to eat?", "Carrots", ["Fish", "Bones", "Bread"], "\"Mimi likes to eat carrots.\""],
  ]],
  ["A Rainy Day", "☔", "It is raining today. Adam and his sister walk to school. Adam wears his raincoat. His sister holds a yellow umbrella. They do not get wet.", [
    ["What is the weather like today?", "It is raining.", ["It is sunny.", "It is very hot.", "It is windy."], "The first sentence says: \"It is raining today.\""],
    ["Who walks to school with Adam?", "His sister", ["His father", "His friend", "His teacher"], "\"Adam and his sister walk to school.\""],
    ["What colour is the umbrella?", "Yellow", ["Red", "Blue", "Black"], "\"His sister holds a yellow umbrella.\""],
    ["Why do they not get wet?", "They use a raincoat and an umbrella.", ["They stay at home.", "The rain stops.", "They run very fast."], "Adam wears a raincoat and his sister holds an umbrella, so they stay dry.", true],
  ]],
  ["Sara's Birthday", "🎂", "Today is Sara's birthday. She is seven years old. Her mother bakes a chocolate cake. Her friends come to her house. They sing \"Happy Birthday\" to Sara.", [
    ["How old is Sara?", "Seven years old", ["Six years old", "Eight years old", "Five years old"], "\"She is seven years old.\""],
    ["What cake does Sara's mother bake?", "A chocolate cake", ["A banana cake", "A cheese cake", "A pandan cake"], "\"Her mother bakes a chocolate cake.\""],
    ["Who comes to Sara's house?", "Her friends", ["Her teacher", "The doctor", "The postman"], "\"Her friends come to her house.\""],
    ["What song do her friends sing?", "\"Happy Birthday\"", ["\"Negaraku\"", "\"Rasa Sayang\"", "\"Old MacDonald\""], "\"They sing 'Happy Birthday' to Sara.\""],
  ]],
  ["Mother Duck", "🦆", "Mother Duck has five ducklings. They walk to the pond in a line. The ducklings swim behind their mother. One duckling is small and slow. Mother Duck waits for him.", [
    ["How many ducklings does Mother Duck have?", "Five", ["Three", "Four", "Six"], "\"Mother Duck has five ducklings.\""],
    ["Where do the ducks go?", "To the pond", ["To the farm", "To the market", "To the school"], "\"They walk to the pond in a line.\""],
    ["Which duckling is slow?", "The small duckling", ["The big duckling", "The first duckling", "Mother Duck"], "\"One duckling is small and slow.\""],
    ["What does Mother Duck do for the slow duckling?", "She waits for him.", ["She flies away.", "She goes to sleep.", "She swims away fast."], "The last sentence says: \"Mother Duck waits for him.\" She is kind and caring.", true],
  ]],
  ["My School Bag", "🎒", "This is my school bag. It is blue and big. In my bag, I have two books, a pencil box and a water bottle. I carry my bag to school every day.", [
    ["What colour is the school bag?", "Blue", ["Red", "Pink", "Black"], "\"It is blue and big.\""],
    ["How many books are in the bag?", "Two", ["One", "Three", "Four"], "\"I have two books, a pencil box and a water bottle.\""],
    ["Which thing is NOT in the bag?", "A ball", ["A pencil box", "A water bottle", "A book"], "The bag has books, a pencil box and a water bottle. There is no ball.", true],
    ["When does the writer carry the bag to school?", "Every day", ["On Sunday", "Once a week", "Every night"], "\"I carry my bag to school every day.\""],
  ]],
  ["Pak Mat's Farm", "🐄", "Pak Mat is a farmer. He has three cows and ten chickens. Every morning, he gives the cows some grass. The chickens lay eggs. Pak Mat sells the eggs at the market.", [
    ["Who is Pak Mat?", "A farmer", ["A teacher", "A doctor", "A driver"], "\"Pak Mat is a farmer.\""],
    ["How many cows does Pak Mat have?", "Three", ["Two", "Five", "Ten"], "\"He has three cows and ten chickens.\""],
    ["What does Pak Mat give the cows?", "Grass", ["Rice", "Fish", "Bread"], "\"He gives the cows some grass.\""],
    ["Where does Pak Mat sell the eggs?", "At the market", ["At the school", "At the beach", "At the hospital"], "\"Pak Mat sells the eggs at the market.\""],
  ]],
  ["Goldie", "🐠", "Ben has a pet fish. Her name is Goldie. Goldie is orange. She lives in a small tank. Ben feeds her every morning before school.", [
    ["What pet does Ben have?", "A fish", ["A cat", "A bird", "A rabbit"], "\"Ben has a pet fish.\""],
    ["What colour is Goldie?", "Orange", ["Black", "Green", "Blue"], "\"Goldie is orange.\""],
    ["Where does Goldie live?", "In a small tank", ["In a river", "In the sea", "In a cage"], "\"She lives in a small tank.\""],
    ["When does Ben feed Goldie?", "Every morning before school", ["Every night", "After lunch", "On Sundays only"], "\"Ben feeds her every morning before school.\""],
  ]],
  ["Raju's New Bicycle", "🚲", "Raju gets a new bicycle from his grandfather. It is red and it has a silver bell. Raju rides his bicycle in the park. He wears a helmet to keep safe. \"Thank you, Grandpa!\" says Raju.", [
    ["Who gives Raju the bicycle?", "His grandfather", ["His father", "His uncle", "His teacher"], "\"Raju gets a new bicycle from his grandfather.\""],
    ["What colour is the bicycle?", "Red", ["Blue", "Green", "Black"], "\"It is red and it has a silver bell.\""],
    ["Where does Raju ride his bicycle?", "In the park", ["In the kitchen", "At the beach", "In the classroom"], "\"Raju rides his bicycle in the park.\""],
    ["Why does Raju wear a helmet?", "To keep safe", ["To look nice", "Because it is hot", "To keep dry"], "\"He wears a helmet to keep safe.\" A helmet protects his head.", true],
  ]],
  ["At the Beach", "🏖️", "On Saturday, Mei Ling and her family go to the beach. The sand is soft and the sea is blue. Mei Ling builds a sandcastle. Her brother looks for shells. They eat sandwiches under a tree.", [
    ["When does Mei Ling go to the beach?", "On Saturday", ["On Sunday", "On Monday", "On Friday"], "\"On Saturday, Mei Ling and her family go to the beach.\""],
    ["What does Mei Ling build?", "A sandcastle", ["A kite", "A boat", "A house"], "\"Mei Ling builds a sandcastle.\""],
    ["What does her brother look for?", "Shells", ["Fish", "Crabs", "Stones"], "\"Her brother looks for shells.\""],
    ["Where do they eat their sandwiches?", "Under a tree", ["In the car", "In the sea", "At home"], "\"They eat sandwiches under a tree.\""],
  ]],
];
// Singular of the counting pictures' plural names (for the "three pencil" wrong answer).
const ONE = { apples: "apple", bananas: "banana", mangoes: "mango", balls: "ball", "toy cars": "toy car", flowers: "flower", stars: "star", cupcakes: "cupcake", pencils: "pencil", balloons: "balloon", chicks: "chick", sweets: "sweet", books: "book", eggs: "egg", strawberries: "strawberry" };
const NUM_EN = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

function enBuild(year, B, r) {
  const g = [];
  const S = (t) => `English Year ${year} · ${t}`;
  g.push(() => {
    const story = pick(r, EN_STORY)(r), [q, a, w, why, kbat] = pick(r, story.qs.slice(0, year <= 2 ? 3 : 4));
    if (new Set([a, ...w]).size < 4) return;
    B.mcq("Reading", "Reading comprehension", kbat ? 3 : 2, q, a, w.slice(0, 3), why, { passage: { title: story.title, text: story.text }, kbat: !!kbat, format: "passage", std: std(S("Reading: understand a short text")) });
  });
  if (year <= 2) {
    // Picture story: a picture, a few short sentences, one question at a time.
    g.push(() => {
      const [title, e, text, qs] = pick(r, EN_PIC_STORY), [q, a, w, why, kbat] = pick(r, qs);
      if (B.seen.has(`#story|${title}|${q}`)) return; B.seen.add(`#story|${title}|${q}`);
      B.mcq("Reading", "Picture story", kbat ? 2 : 1, q, a, w, why, { passage: { title, text }, visual: { k: "pic", e }, kbat: !!kbat, format: "passage", std: std(S("Reading: understand a short picture story")) });
    });
    // Look at the picture: "Siti has ___." → "three pencils" (counting, number words and plural -s together).
    g.push(() => {
      const [e, , many] = pick(r, OBJ.filter((o) => ONE[o[2]])), n = int(r, 2, 10), who = pick(r, NAMES);
      if (B.seen.has(`#count|${e}|${n}`)) return; B.seen.add(`#count|${e}|${n}`); // same picture and number never twice, even with another name
      const ans = `${NUM_EN[n]} ${many}`, wrong = [`${NUM_EN[n]} ${ONE[many]}`, `${NUM_EN[n === 10 ? 9 : n + 1]} ${many}`, `${NUM_EN[n - 1 >= 2 ? n - 1 : n + 2]} ${many}`];
      B.mcq("Numbers", "Count and write", 1, `Look at the picture. ${who} has ___.`, ans, wrong, `Count the pictures: ${NUM_EN[n]}. More than one ${ONE[many]}, so we say "${ans}".`, { visual: { k: "count", items: [{ e, n }] }, format: "image_mcq", std: std(S("Numbers and plurals: count and name things")) });
    });
  }
  g.push(() => {
    const s = pick(r, EN_SENT), words = s.flatMap((w) => (year <= 2 ? [w] : w.split(" ")));
    if (words.length > (year <= 2 ? 5 : 9)) return;
    B.order("Grammar", "Build the sentence", year <= 2 ? 1 : 2, "Put the words in the correct order to make a sentence.", words, `The sentence is: ${words.join(" ")}`, { join: " ", format: "sentence_order", std: std(S("Writing: construct simple sentences")) });
  });
  g.push(() => {
    const i = int(r, 0, EN_WRONG.length - 1), words = [...EN_WRONG[i]], [k, bad, why] = EN_FIX[i];
    const shown = [...words]; shown[k] = bad + (/[.!?]$/.test(words[k]) ? words[k].slice(-1) : "");
    B.spot("Grammar", "Find the mistake", year <= 2 ? 2 : 2, "Tap the word that is wrong.", shown, k, `${why} Correct: ${words.join(" ")}`, { format: "spot_mistake", std: std(S("Language awareness: correct grammar")) });
  });
  g.push(() => { // picture vocabulary (no translation)
    const p = pick(r, PIC), same = PIC.filter((x) => x[3] === p[3] && x[2] !== p[2]).map((x) => x[2]);
    B.mcq("Vocabulary", "Picture words", 1, "Look at the picture. What is it?", p[2], distinct(r, same, 3), `This is ${/^[aeiou]/.test(p[2]) ? "an" : "a"} ${p[2]}.`, { visual: { k: "pic", e: p[0] }, format: "image_mcq", std: std(S("Vocabulary: recognise words from pictures")) });
  });
  g.push(() => { // which picture shows…
    const four = distinct(r, PIC.filter((x) => x[3] !== "body"), 4), target = four[0], order = shuffle(r, four), labels = ["A", "B", "C", "D"], right = labels[order.indexOf(target)];
    B.mcq("Vocabulary", "Choose the picture", 1, `Which picture shows ${/^[aeiou]/.test(target[2]) ? "an" : "a"} ${target[2]}?`, right, labels.filter((l) => l !== right), `Picture ${right} shows ${/^[aeiou]/.test(target[2]) ? "an" : "a"} ${target[2]}.`, { opt: (o) => ({ k: "pic", e: order[labels.indexOf(o)][0] }), format: "image_mcq", std: std(S("Vocabulary: recognise words from pictures")) });
  });
  g.push(() => {
    const four = distinct(r, PIC, 4);
    B.match("Vocabulary", "Match pictures to words", 1, "Match each picture to the correct word.", four.map((x) => [x[0], x[2]]), four.map((x) => `${x[0]} ${x[2]}`).join(", "), { format: "match_pictures", std: std(S("Vocabulary: recognise words from pictures")) });
  });
  run(B, g.map((f) => [1, f]), 150);
}

// ================================================================== SCIENCE
const ANIMALS = [["🐱", "kucing", "mamalia", "melahirkan anak"], ["🐄", "lembu", "mamalia", "melahirkan anak"], ["🐐", "kambing", "mamalia", "melahirkan anak"], ["🐰", "arnab", "mamalia", "melahirkan anak"], ["🐯", "harimau", "mamalia", "melahirkan anak"], ["🐘", "gajah", "mamalia", "melahirkan anak"], ["🐒", "monyet", "mamalia", "melahirkan anak"], ["🐔", "ayam", "burung", "bertelur"], ["🦆", "itik", "burung", "bertelur"], ["🐍", "ular", "reptilia", "bertelur"], ["🐊", "buaya", "reptilia", "bertelur"], ["🐢", "penyu", "reptilia", "bertelur"], ["🐸", "katak", "amfibia", "bertelur"], ["🐟", "ikan", "ikan", "bertelur"], ["🦋", "rama-rama", "serangga", "bertelur"], ["🐜", "semut", "serangga", "bertelur"]];
const LIVING = [["🐱", "kucing"], ["🌳", "pokok"], ["🐟", "ikan"], ["🌸", "bunga"], ["🐦", "burung"], ["🐄", "lembu"], ["🐛", "ulat"]];
const NONLIVING = [["🚗", "kereta"], ["✏️", "pensel"], ["⚽", "bola"], ["📕", "buku"], ["🎒", "beg"], ["⏰", "jam"], ["🎈", "belon"], ["🧸", "anak patung"]];
const CYCLES = [["katak", ["telur", "berudu", "katak muda", "katak dewasa"]], ["rama-rama", ["telur", "larva (ulat)", "pupa", "rama-rama dewasa"]], ["ayam", ["telur", "anak ayam", "ayam muda", "ayam dewasa"]], ["nyamuk", ["telur", "jejentik", "pupa", "nyamuk dewasa"]]];
const DIAG = {
  plant: { parts: ["akar", "batang", "daun", "bunga"], sub: "Tumbuhan", minY: 1, std: "Bahagian tumbuhan" },
  insect: { parts: ["kepala", "toraks", "abdomen", "sesungut"], sub: "Haiwan", minY: 2, std: "Bahagian badan serangga" },
  fish: { parts: ["insang", "sirip", "ekor", "sisik"], sub: "Haiwan", minY: 2, std: "Bahagian badan ikan" },
  circuit: { parts: ["bateri", "mentol", "suis", "wayar"], sub: "Elektrik", minY: 4, std: "Komponen litar elektrik" },
  watercycle: { parts: ["penyejatan", "kondensasi (awan)", "kerpasan (hujan)", "air laut"], sub: "Bumi", minY: 5, std: "Kitaran air" },
  tooth: { parts: ["enamel", "dentin", "pulpa", "gusi"], sub: "Manusia", minY: 4, std: "Struktur gigi" },
};

function snBuild(year, B, r) {
  const g = [];
  const S = (t) => `Sains ${Y(year)} · ${t}`;
  g.push(() => { // label the diagram
    const names = Object.keys(DIAG).filter((k) => DIAG[k].minY <= year), name = pick(r, names), d = DIAG[name];
    const labels = ["A", "B", "C", "D"], pairs = labels.map((l, i) => [l, d.parts[i]]), which = distinct(r, [0, 1, 2, 3], year <= 2 ? 3 : 4);
    B.match(d.sub, "Label rajah", 2, "Padankan setiap label pada rajah dengan nama bahagiannya.", which.map((i) => pairs[i]), pairs.map(([l, p]) => `${l}: ${p}`).join(", "), { visual: { k: "diagram", name, ...(name === "circuit" ? { on: true } : {}) }, format: "label_diagram", std: std(S(d.std)) });
  });
  g.push(() => { // what is part X?
    const names = Object.keys(DIAG).filter((k) => DIAG[k].minY <= year), name = pick(r, names), d = DIAG[name], i = int(r, 0, 3);
    B.mcq(d.sub, "Label rajah", 1, `Apakah bahagian yang berlabel ${"ABCD"[i]}?`, d.parts[i], d.parts.filter((_, k) => k !== i), `${"ABCD"[i]} ialah ${d.parts[i]}.`, { visual: { k: "diagram", name, ...(name === "circuit" ? { on: true } : {}) }, format: "label_diagram", std: std(S(d.std)) });
  });
  g.push(() => { // visual true/false about an animal
    const a = pick(r, ANIMALS), form = int(r, 0, 1);
    if (form === 0) { const say = r() < 0.5 ? a[3] : a[3] === "bertelur" ? "melahirkan anak" : "bertelur"; B.tf("Haiwan", "Pembiakan haiwan", 1, `Haiwan dalam gambar ini ${say}.`, say === a[3], `${a[1][0].toUpperCase() + a[1].slice(1)} ${a[3]}.`, { visual: { k: "pic", e: a[0] }, format: "visual_tf", std: std(S("Cara haiwan membiak")) }); }
    else { const grp = r() < 0.5 ? a[2] : pick(r, ["mamalia", "burung", "reptilia", "amfibia", "ikan", "serangga"].filter((x) => x !== a[2])); B.tf("Haiwan", "Kumpulan haiwan", 2, `Haiwan dalam gambar ini tergolong dalam kumpulan ${grp}.`, grp === a[2], `${a[1][0].toUpperCase() + a[1].slice(1)} ialah ${a[2]}.`, { visual: { k: "pic", e: a[0] }, format: "visual_tf", std: std(S("Mengelaskan haiwan")) }); }
  });
  if (year <= 3) {
    g.push(() => { // living thing image MCQ
      const live = pick(r, LIVING), dead = distinct(r, NONLIVING, 3), opts = [live[1], ...dead.map((d) => d[1])], emo = Object.fromEntries([live, ...dead].map(([e, n]) => [n, e]));
      B.mcq("Haiwan", "Benda hidup dan bukan hidup", 1, "Yang manakah benda hidup?", live[1], dead.map((d) => d[1]), `${live[1][0].toUpperCase() + live[1].slice(1)} ialah benda hidup: ia bernafas, membesar dan memerlukan makanan.`, { opt: (o) => ({ k: "pic", e: emo[o] }), format: "image_mcq", std: std(S("Benda hidup dan benda bukan hidup")) });
    });
  }
  if (year >= 2) {
    g.push(() => { // order a life cycle
      const [who, stages] = pick(r, CYCLES);
      B.order("Haiwan", "Kitaran hidup", 2, `Susun peringkat kitaran hidup ${who} mengikut urutan yang betul.`, stages, `Kitaran hidup ${who}: ${stages.join(" → ")}.`, { join: " → ", format: "drag_order", std: std(S("Kitaran hidup haiwan")) });
    });
  }
  if (year >= 4) {
    g.push(() => { // circuit open/closed (picture does not show the answer)
      const on = r() < 0.5;
      B.tf("Elektrik", "Litar lengkap", 2, "Mentol dalam litar ini akan menyala.", on, on ? "Suis tertutup, jadi litar lengkap dan arus elektrik mengalir." : "Suis terbuka, jadi litar tidak lengkap dan arus elektrik tidak mengalir.", { visual: { k: "diagram", name: "circuit", on, labels: ["A", "B", "C", "D"] }, format: "visual_tf", kbat: true, std: std(S("Litar elektrik lengkap")) });
    });
    g.push(() => { // KBAT: predict from a results chart
      const start = int(r, 2, 6), inc = int(r, 1, 3), days = ["Hari 1", "Hari 2", "Hari 3", "Hari 4"], vals = days.map((_, i) => start + i * inc), next = start + 4 * inc;
      B.mcq("Kemahiran Saintifik", "Meramal daripada data (KBAT)", 3, "Carta menunjukkan ketinggian anak pokok (cm). Ramalkan ketinggiannya pada Hari 5 jika pola berterusan.", `${next} cm`, near(r, next, 3, 1).map((x) => `${x} cm`), `Ketinggian bertambah ${inc} cm setiap hari: ${vals[3]} + ${inc} = ${next} cm.`, { visual: { k: "bars", labels: days, values: vals, unit: "cm", title: "Ketinggian anak pokok" }, kbat: true, std: std(S("Kemahiran proses sains: meramal")) });
    });
  }
  g.push(() => { // match sense organs (pictures) to what they do
    const emo = { mata: "👁️", telinga: "👂", hidung: "👃", lidah: "👅", kulit: "✋" }, four = distinct(r, SENSE, year <= 2 ? 3 : 4);
    B.match("Manusia", "Deria", 1, "Padankan setiap organ deria dengan fungsinya.", four.map(([o, v]) => [o, v]), four.map(([o, v]) => `${o}: ${v}`).join(", "), { matchVis: four.map(([o]) => ({ k: "pic", e: emo[o] })), format: "match_pictures", std: std(S("Organ deria dan fungsinya")) });
  });
  g.push(() => { // match plant parts to functions
    const four = distinct(r, PLANT_PARTS, year <= 2 ? 3 : 4);
    B.match("Tumbuhan", "Bahagian tumbuhan", 2, "Padankan setiap bahagian tumbuhan dengan fungsinya.", four, four.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Bahagian tumbuhan dan fungsinya")) });
  });
  if (year >= 3) {
    g.push(() => { // classify states of matter
      const one = (s) => pick(r, STATE.filter((x) => x[1] === s)), three = [one("pepejal"), one("cecair"), one("gas")];
      B.match("Jirim", "Keadaan jirim", 2, "Padankan setiap bahan dengan keadaan jirimnya.", three, three.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Tiga keadaan jirim")) });
    });
    g.push(() => { // spot the odd one out in a state group
      const st = pick(r, ["pepejal", "cecair", "gas"]), same = distinct(r, STATE.filter((x) => x[1] === st), 3), odd = pick(r, STATE.filter((x) => x[1] !== st)), list = shuffle(r, [...same.map((x) => x[0]), odd[0]]);
      B.spot("Jirim", "Keadaan jirim", 2, `Ketik bahan yang BUKAN ${st}.`, list, list.indexOf(odd[0]), `${odd[0][0].toUpperCase() + odd[0].slice(1)} ialah ${odd[1]}, bukan ${st}.`, { format: "spot_mistake", std: std(S("Mengelaskan bahan mengikut keadaan jirim")) });
    });
  }
  if (year >= 5) {
    g.push(() => { // order a food chain
      const ch = pick(r, CHAINS);
      B.order("Interaksi Hidupan", "Rantai makanan", 2, "Bina rantai makanan dengan menyusun hidupan ini, bermula dengan pengeluar.", ch, `Rantai makanan: ${ch.join(" → ")}.`, { join: " → ", format: "drag_order", std: std(S("Rantai makanan")) });
    });
    g.push(() => { // KBAT: what happens if a link is removed
      const ch = pick(r, CHAINS.filter((c) => c.length === 4)), i = int(r, 1, 2);
      B.mcq("Interaksi Hidupan", "Rantai makanan (KBAT)", 3, `Dalam rantai makanan ${ch.join(" → ")}, apakah yang berlaku kepada bilangan ${ch[i - 1]} jika semua ${ch[i]} mati?`, "Bertambah", ["Berkurang", "Tidak berubah", "Menjadi sifar"], `${ch[i][0].toUpperCase() + ch[i].slice(1)} memakan ${ch[i - 1]}. Jika ${ch[i]} mati, ${ch[i - 1]} tidak dimakan lagi, jadi bilangannya bertambah.`, { kbat: true, std: std(S("Kesan perubahan dalam rantai makanan")) });
    });
  }
  run(B, g.map((f) => [1, f]), 120);
}

// ================================================================== SEJARAH
function sjBuild(year, B, r) {
  const g = [];
  const S = (t) => `Sejarah ${Y(year)} · ${t}`;
  if (year >= 4) {
    g.push(() => {
      const evs = distinct(r, EVENTS.filter((e, i, a) => a.findIndex((x) => x[1] === e[1]) === i), year === 4 ? 3 : 4).sort((a, b) => a[1] - b[1]);
      B.order("Kemerdekaan", "Susun peristiwa mengikut kronologi", 3, "Susun peristiwa sejarah ini mengikut urutan masa (paling awal dahulu).", evs.map((e) => e[0]), evs.map((e) => `${e[0]} (${e[1]})`).join(" → "), { join: " → ", format: "drag_order", kbat: true, std: std(S("Kronologi peristiwa sejarah negara")) });
    });
    g.push(() => {
      const evs = distinct(r, EVENTS.filter((e, i, a) => a.findIndex((x) => x[1] === e[1]) === i), 4);
      B.match("Kemerdekaan", "Padankan peristiwa dengan tahun", 2, "Padankan setiap peristiwa dengan tahun ia berlaku.", evs.map((e) => [e[0], e[1]]), evs.map((e) => `${e[0]}: ${e[1]}`).join(", "), { format: "match_qa", std: std(S("Peristiwa penting dan tahunnya")) });
    });
  }
  if (year >= 4) {
    g.push(() => { // match states to capitals
      const four = distinct(r, STATES, 4);
      B.match("Lambang Negara", "Negeri dan ibu negeri", 1, "Padankan setiap negeri dengan ibu negerinya.", four.map((s) => [s[0], s[1]]), four.map((s) => `${s[0]}: ${s[1]}`).join(", "), { format: "match_qa", std: std(S("Negeri-negeri di Malaysia")) });
    });
  }
  if (year >= 5) {
    g.push(() => { // match freedom fighters to states
      const seen = new Set(), four = distinct(r, TOKOH, 8).filter((t) => !seen.has(t[1]) && seen.add(t[1])).slice(0, 4);
      if (four.length >= 3) B.match("Tokoh Pejuang", "Tokoh dan negeri", 2, "Padankan setiap tokoh pejuang dengan negeri tempat beliau menentang penjajah.", four, four.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Tokoh pejuang tanah air")) });
    });
  }
  if (year >= 6) {
    g.push(() => { // order the first prime ministers
      const i = int(r, 0, 1), four = PM_LIST.slice(i, i + 4);
      B.order("Kemerdekaan", "Perdana Menteri", 2, "Susun Perdana Menteri Malaysia ini mengikut urutan mereka memegang jawatan.", four, four.join(" → "), { join: " → ", format: "drag_order", kbat: true, std: std(S("Perdana Menteri Malaysia")) });
    });
  }
  const PASS = [
    { title: "Hari Kemerdekaan", text: "Pada 31 Ogos 1957, Persekutuan Tanah Melayu mencapai kemerdekaan. Pengisytiharan kemerdekaan dibuat oleh Tunku Abdul Rahman Putra Al-Haj di Stadium Merdeka, Kuala Lumpur. Beliau melaungkan perkataan \"Merdeka!\" sebanyak tujuh kali. Tunku Abdul Rahman dikenali sebagai Bapa Kemerdekaan.", min: 1, qs: [["Bilakah Persekutuan Tanah Melayu mencapai kemerdekaan?", "31 Ogos 1957", ["16 September 1963", "31 Ogos 1963", "1 Januari 1957"]], ["Di manakah kemerdekaan diisytiharkan?", "Stadium Merdeka", ["Dataran Merdeka", "Bangunan Parlimen", "Istana Negara"]], ["Berapa kalikah perkataan \"Merdeka!\" dilaungkan?", "Tujuh kali", ["Tiga kali", "Lima kali", "Sepuluh kali"]], ["Mengapakah Tunku Abdul Rahman digelar Bapa Kemerdekaan?", "Kerana beliau memimpin negara ke arah kemerdekaan", ["Kerana beliau membina Stadium Merdeka", "Kerana beliau lahir pada tahun 1957", "Kerana beliau seorang sultan"], true]] },
    { title: "Pembentukan Malaysia", text: "Malaysia dibentuk pada 16 September 1963. Malaysia terdiri daripada Persekutuan Tanah Melayu, Sabah, Sarawak dan Singapura. Pada tahun 1965, Singapura keluar daripada Malaysia. Setiap tahun, rakyat menyambut Hari Malaysia pada 16 September.", min: 1, qs: [["Bilakah Malaysia dibentuk?", "16 September 1963", ["31 Ogos 1957", "16 September 1965", "31 Ogos 1963"]], ["Negeri manakah keluar daripada Malaysia pada tahun 1965?", "Singapura", ["Sabah", "Sarawak", "Brunei"]], ["Hari Malaysia disambut pada", "16 September", ["31 Ogos", "1 Mei", "1 Januari"]]] },
    { title: "Parameswara dan Melaka", text: "Kesultanan Melayu Melaka diasaskan oleh Parameswara sekitar tahun 1400. Menurut cerita, Parameswara sedang berehat di bawah sebatang pokok ketika seekor pelanduk menendang anjing perburuannya. Beliau menamakan tempat itu Melaka sempena nama pokok tempat beliau berteduh. Melaka kemudian menjadi pelabuhan yang terkenal kerana kedudukannya yang strategik di Selat Melaka.", min: 4, qs: [["Siapakah pengasas Kesultanan Melayu Melaka?", "Parameswara", ["Hang Tuah", "Tun Perak", "Sultan Mansur Shah"]], ["Nama Melaka diambil sempena nama", "pokok Melaka", ["sungai Melaka", "seekor pelanduk", "sebuah kapal"]], ["Mengapakah Melaka menjadi pelabuhan yang terkenal?", "Kedudukannya strategik di Selat Melaka", ["Ia mempunyai banyak gunung", "Ia jauh dari laut", "Ia mempunyai salji"], true]] },
  ].filter((p) => p.min <= year);
  g.push(() => {
    const p = pick(r, PASS), [q, a, w, kbat] = pick(r, p.qs);
    B.mcq(year >= 4 ? "Kemerdekaan" : "Kenali Malaysia (Pengayaan)", "Petikan sejarah", kbat ? 3 : 2, q, a, w, `Rujuk petikan "${p.title}".`, { passage: { title: p.title, text: p.text }, format: "passage", kbat: !!kbat, std: std(S("Memahami sumber sejarah")) });
  });
  run(B, g.map((f) => [1, f]), 80);
}

// ======================================================= PENDIDIKAN ISLAM
const PI_ORDER = [
  // Hadith narrations list puasa and zakat in either order, so both orders are accepted.
  ["Rukun Islam", ["Mengucap dua kalimah syahadah", "Mendirikan solat", "Berpuasa pada bulan Ramadan", "Menunaikan zakat", "Menunaikan haji bagi yang mampu"], "Ibadah", 1, [["Mengucap dua kalimah syahadah", "Mendirikan solat", "Menunaikan zakat", "Berpuasa pada bulan Ramadan", "Menunaikan haji bagi yang mampu"]]],
  ["Rukun Iman", ["Beriman kepada Allah", "Beriman kepada malaikat", "Beriman kepada kitab-kitab", "Beriman kepada rasul-rasul", "Beriman kepada hari akhirat", "Beriman kepada qada' dan qadar"], "Akidah", 1],
  ["fardu wuduk", ["Niat", "Membasuh muka", "Membasuh kedua-dua tangan hingga siku", "Menyapu sebahagian kepala", "Membasuh kedua-dua kaki hingga buku lali"], "Ibadah", 2],
  ["solat fardu mengikut waktu dalam sehari (bermula waktu Subuh)", ["Subuh", "Zohor", "Asar", "Maghrib", "Isyak"], "Ibadah", 1],
  ["Khulafa' al-Rasyidin", ["Abu Bakar As-Siddiq", "Umar Al-Khattab", "Uthman bin Affan", "Ali bin Abi Talib"], "Sirah", 4],
  ["peristiwa dalam sirah Nabi Muhammad s.a.w.", ["Lahir pada Tahun Gajah", "Menerima wahyu pertama di Gua Hira'", "Berhijrah ke Madinah", "Pembukaan Kota Mekah"], "Sirah", 3],
];
const PI_MATCH = [["Jibril", "menyampaikan wahyu"], ["Mikail", "menurunkan hujan"], ["Israfil", "meniup sangkakala"], ["Izrail", "mencabut nyawa"], ["Raqib", "mencatat amalan baik"], ["Atid", "mencatat amalan buruk"]];
const BULAN = ["Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jamadilawal", "Jamadilakhir", "Rejab", "Syaaban", "Ramadan", "Syawal", "Zulkaedah", "Zulhijah"];
const PI_CASE = [
  ["Aiman ternampak dompet jatuh di kantin sekolah.", "Menyerahkan dompet itu kepada guru", ["Menyimpan dompet itu", "Membiarkan dompet itu", "Membeli makanan dengan wang itu"], "Amanah ialah sifat terpuji: barang orang lain mesti dipulangkan."],
  ["Kawan Sara sedang bersedih kerana kucingnya sakit.", "Menenangkan kawan dan mendoakan kucingnya sembuh", ["Mentertawakan kawannya", "Tidak mempedulikannya", "Menceritakannya kepada semua orang"], "Islam mengajar kita berbelas kasihan dan menolong sesama insan."],
  ["Azan Zohor berkumandang ketika Amir sedang bermain permainan video.", "Berhenti bermain dan bersiap untuk solat", ["Terus bermain hingga habis", "Bermain sambil menunggu waktu Asar", "Tidur dahulu"], "Kita mendahulukan solat apabila tiba waktunya."],
  ["Ibu Hana penat selepas pulang dari kerja.", "Membantu ibu mengemas rumah", ["Meminta ibu memasak segera", "Menonton televisyen dengan kuat", "Bermain di luar hingga malam"], "Berbuat baik kepada ibu bapa ialah tuntutan dalam Islam."],
];

function piBuild(year, B, r) {
  const g = [];
  const S = (t) => `Pendidikan Islam ${Y(year)} · ${t}`;
  g.push(() => {
    const [what, items, topic, , alts = []] = pick(r, PI_ORDER.filter((x) => x[3] <= year));
    const take = items.length > 5 && year <= 2 ? items.slice(0, 4) : items;
    B.order(topic, "Susun mengikut tertib", 2, `Susun ${what} mengikut tertib yang betul.`, take, `Tertib yang betul: ${take.join(" → ")}.`, { join: " → ", format: "drag_order", std: std(S(`Tertib ${what}`)) }, take === items ? alts : []);
  });
  g.push(() => {
    const i = int(r, 0, 8), four = BULAN.slice(i, i + 4);
    B.order("Sirah", "Bulan-bulan Islam", 2, "Susun bulan-bulan Islam ini mengikut tertib.", four, `Tertib bulan Islam: ${four.join(" → ")}.`, { join: " → ", format: "drag_order", std: std(S("Bulan-bulan dalam kalendar Islam")) });
  });
  g.push(() => {
    const four = distinct(r, PI_MATCH, 4);
    B.match("Akidah", "Padankan malaikat dengan tugasnya", 2, "Padankan setiap malaikat dengan tugasnya.", four, four.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Beriman kepada malaikat")) });
  });
  if (year >= 2) {
    g.push(() => {
      const [sit, a, w, why] = pick(r, PI_CASE);
      B.mcq("Akhlak", "Situasi (KBAT)", 3, `${sit} Apakah tindakan yang paling sesuai?`, a, w, why, { kbat: true, std: std(S("Mengamalkan akhlak terpuji dalam kehidupan")) });
    });
  }
  if (year >= 2) {
    g.push(() => {
      B.match("Akidah", "Kitab", 2, "Padankan setiap kitab dengan rasul yang menerimanya.", KITAB, KITAB.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Beriman kepada kitab")) });
    });
  }
  if (year >= 3) {
    g.push(() => {
      const four = distinct(r, ASMA, 4);
      B.match("Akidah", "Asmaul Husna", 2, "Padankan setiap Asmaul Husna dengan maksudnya.", four, four.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Asmaul Husna")) });
    });
  }
  if (year >= 4) {
    g.push(() => {
      B.match("Akidah", "Sifat wajib bagi rasul", 2, "Padankan setiap sifat wajib bagi rasul dengan maksudnya.", SIFAT_RASUL, SIFAT_RASUL.map(([a, b]) => `${a}: ${b}`).join(", "), { format: "match_qa", std: std(S("Sifat wajib bagi rasul")) });
    });
  }
  run(B, g.map((f) => [1, f]), 60);
}

// ======================================================= PENDIDIKAN MORAL
const PM_CASE = [
  ["Semasa rehat, Kumar melihat seorang murid baharu duduk bersendirian.", "Mengajak murid itu makan bersama", ["Membiarkannya kerana tidak kenal", "Mengejeknya", "Menyuruhnya pergi"], "baik hati", "Menegur dan mengajak rakan baharu menunjukkan nilai baik hati."],
  ["Mei Ling terpecahkan pasu bunga di kelas.", "Memberitahu guru dengan jujur", ["Menyembunyikan serpihan pasu", "Menyalahkan kawan", "Pura-pura tidak tahu"], "kejujuran", "Mengaku kesilapan menunjukkan nilai kejujuran."],
  ["Seorang warga emas mahu melintas jalan yang sibuk.", "Membantu warga emas itu melintas dengan selamat", ["Berlari melintas dahulu", "Melihat sahaja", "Membunyikan hon"], "baik hati", "Membantu warga emas menunjukkan nilai baik hati."],
  ["Kelas Daniel kotor selepas sambutan hari jadi.", "Bergotong-royong membersihkan kelas", ["Pulang tanpa mengemas", "Menunggu tukang sapu", "Membuang sampah ke luar tingkap"], "kerjasama", "Bekerjasama membersihkan kelas menunjukkan nilai kerjasama."],
  ["Priya mendapat markah rendah dalam ujian.", "Berusaha belajar lebih gigih", ["Berputus asa", "Menyalahkan guru", "Meniru jawapan kawan"], "kerajinan", "Terus berusaha menunjukkan nilai kerajinan."],
];
const PM_ACTS = [ // [good actions..., one bad action, value]
  [["Menolong ibu menyapu lantai", "Menyiram pokok bunga", "Mengemas katil sendiri"], "Membiarkan pinggan kotor di atas meja", "bertanggungjawab"],
  [["Memberi salam kepada guru", "Bercakap dengan sopan", "Mendengar ketika orang lain bercakap"], "Menyampuk ketika guru bercakap", "hormat"],
  [["Membuang sampah ke dalam tong", "Menutup paip selepas digunakan", "Menjimatkan elektrik"], "Memetik bunga di taman awam", "menyayangi alam sekitar"],
  [["Memulangkan buku yang dipinjam", "Berkata benar", "Memulangkan baki wang yang berlebihan"], "Mengambil pemadam kawan tanpa izin", "jujur"],
];

function pmBuild(year, B, r) {
  const g = [];
  const S = (t) => `Pendidikan Moral ${Y(year)} · ${t}`;
  g.push(() => {
    const [sit, a, w, , why] = pick(r, PM_CASE);
    B.mcq("Perlakuan Moral", "Situasi (KBAT)", 3, `${sit} Apakah tindakan yang paling baik?`, a, w, why, { kbat: true, std: std(S("Mengaplikasikan nilai dalam situasi harian")) });
  });
  g.push(() => {
    const [sit, , , value] = pick(r, PM_CASE), opts = distinct(r, far(value), 3, [value]);
    B.mcq("Nilai Murni", "Kenal pasti nilai", 2, `${sit} Nilai apakah yang perlu ditunjukkan?`, value, opts, `Nilai yang sesuai ialah ${value}.`, { std: std(S("Mengenal pasti nilai murni")) });
  });
  g.push(() => { // spot the wrong action
    const [good, bad, value] = pick(r, PM_ACTS), list = shuffle(r, [...good, bad]), i = list.indexOf(bad);
    B.spot("Diri Sendiri", "Kenal pasti perlakuan yang tidak baik", 2, `Ketik perlakuan yang TIDAK menunjukkan nilai ${value}.`, list, i, `"${bad}" tidak menunjukkan nilai ${value}.`, { format: "spot_mistake", std: std(S(`Nilai ${value}`)) });
  });
  g.push(() => {
    const steps = ["Berhenti di tepi jalan", "Pandang ke kanan", "Pandang ke kiri", "Pandang ke kanan sekali lagi", "Melintas apabila jalan selamat"];
    B.order("Diri Sendiri", "Langkah keselamatan", 1, "Susun langkah melintas jalan dengan selamat.", steps, steps.join(" → "), { join: " → ", format: "drag_order", std: std(S("Menjaga keselamatan diri")) });
  });
  run(B, g.map((f) => [1, f]), 50);
}

export function build(subject, year, B, r) {
  ({ mt: maths, bm: bmBuild, en: enBuild, sn: snBuild, sj: sjBuild, pi: piBuild, pm: pmBuild })[subject]?.(year, B, r);
  run(B, examGens(subject, year, B, r).map((f) => [1, f]), 80); // school-test style: picture stories, boxes, counting
}
