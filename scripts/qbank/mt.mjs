// MATEMATIK — every question is computed, so every answer is exact.
// Number ranges and topics follow the KSSR Matematik scope for each year.
import { int, pick, distinct, fmt, rm, shuffle, run } from "./lib.mjs";

const SA = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan"];
function under1000(n) {
  const h = Math.floor(n / 100), rest = n % 100, out = [];
  if (h) out.push(h === 1 ? "seratus" : `${SA[h]} ratus`);
  if (rest) {
    if (rest < 10) out.push(SA[rest]);
    else if (rest === 10) out.push("sepuluh");
    else if (rest === 11) out.push("sebelas");
    else if (rest < 20) out.push(`${SA[rest - 10]} belas`);
    else out.push(`${SA[Math.floor(rest / 10)]} puluh` + (rest % 10 ? ` ${SA[rest % 10]}` : ""));
  }
  return out.join(" ");
}
export function words(n) {
  if (n === 0) return "sifar";
  const j = Math.floor(n / 1e6), r = Math.floor((n % 1e6) / 1000), s = n % 1000, out = [];
  if (j) out.push(j === 1 ? "sejuta" : `${under1000(j)} juta`);
  if (r) out.push(r === 1 ? "seribu" : `${under1000(r)} ribu`);
  if (s) out.push(under1000(s));
  return out.join(" ");
}

/** Plausible wrong numbers near the answer. */
function near(r, ans, spread, n = 3, opts = {}) {
  const cands = new Set();
  const steps = [1, 2, 10, spread, Math.max(1, Math.round(spread / 2)), 100, 5];
  for (let i = 0; cands.size < n * 4 && i < 200; i++) {
    const d = pick(r, steps) * (r() < 0.5 ? -1 : 1);
    const v = ans + d;
    if (v !== ans && (opts.allowNeg || v >= 0) && (!opts.max || v <= opts.max)) cands.add(v);
  }
  return distinct(r, [...cands], n, [ans]);
}
const dec = (x, dp = 2) => String(Number(x.toFixed(dp)));

const T = {
  num: "Nombor Bulat", add: "Tambah", sub: "Tolak", mul: "Darab", div: "Bahagi", mix: "Operasi Bergabung", frac: "Pecahan",
  decm: "Perpuluhan", pct: "Peratus", money: "Wang", time: "Masa dan Waktu", len: "Ukuran Panjang", mass: "Jisim", vol: "Isi Padu Cecair",
  shape: "Ruang", data: "Pengurusan Data", pat: "Pola Nombor", ratio: "Nisbah dan Kadaran", coord: "Koordinat",
};

const DAYS = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"];
const MONTHS = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const SHAPES2D = [["segi tiga", 3, 3], ["segi empat sama", 4, 4], ["segi empat tepat", 4, 4], ["pentagon", 5, 5], ["heksagon", 6, 6], ["oktagon", 8, 8]];
const SHAPES3D = [["kubus", 6, 12, 8], ["kuboid", 6, 12, 8], ["piramid tapak segi empat", 5, 8, 5], ["kon", 2, 1, 1], ["silinder", 3, 2, 0], ["sfera", 1, 0, 0]];
// item | penjodoh bilangan | realistic price range in sen. A price question only uses an item whose range fits the price.
const SHOP = [["buku cerita", "sebuah", 300, 3000], ["pensel", "sebatang", 20, 300], ["pemadam", "sebiji", 20, 200], ["pembaris", "sebatang", 50, 500], ["gula-gula", "sebiji", 10, 50], ["roti", "sebuku", 100, 500], ["beg sekolah", "sebuah", 2000, 15000], ["botol air", "sebuah", 300, 4000], ["kotak pensel", "sebuah", 300, 3000], ["bola", "sebiji", 500, 6000], ["baju", "sehelai", 1000, 10000], ["kasut", "sepasang", 2000, 20000], ["topi", "sebuah", 500, 5000], ["jam tangan", "sebuah", 2000, 50000], ["payung", "sebuah", 800, 5000], ["basikal", "sebuah", 15000, 100000], ["kipas", "sebuah", 5000, 30000], ["seterika", "sebuah", 4000, 20000]];
const itemFor = (r, sen) => { const ok = SHOP.filter(([, , lo, hi]) => sen >= lo && sen <= hi); return ok.length ? pick(r, ok) : ["barang", "sebuah"]; };
const NAMES = ["Ali", "Aina", "Mei Ling", "Kumar", "Siti", "Ah Kow", "Devi", "Farid", "Nurul", "Jason", "Priya", "Hakim"];

export function build(year, B, r) {
  const max = [0, 100, 1000, 10000, 100000, 1000000, 10000000][year];
  const N = (lo = 1, hi = max - 1) => int(r, lo, hi);
  const d = (base) => Math.min(3, base);

  const gens = [];
  const g = (w, fn) => gens.push([w, fn]);

  // ---------- numbers ----------
  g(3, () => { const n = N(); B.mcq(T.num, "Menulis nombor", 1, `Apakah nombor bagi "${words(n)}"?`, fmt(n), near(r, n, Math.max(10, Math.round(max / 100))).map(fmt), `"${words(n)}" ditulis ${fmt(n)}.`); });
  g(3, () => { const n = N(); B.mcq(T.num, "Menyebut nombor", 1, `Bagaimanakah nombor ${fmt(n)} disebut?`, words(n), near(r, n, Math.max(10, Math.round(max / 100))).map(words), `${fmt(n)} disebut "${words(n)}".`); });
  g(2, () => { const n = N(); B.fill(T.num, "Nombor seterusnya", 1, `Apakah nombor selepas ${fmt(n)}?`, [String(n + 1), fmt(n + 1)], `${fmt(n)} + 1 = ${fmt(n + 1)}.`); });
  g(2, () => { const n = N(2); B.fill(T.num, "Nombor sebelum", 1, `Apakah nombor sebelum ${fmt(n)}?`, [String(n - 1), fmt(n - 1)], `${fmt(n)} − 1 = ${fmt(n - 1)}.`); });
  g(3, () => {
    const set = distinct(r, Array.from({ length: 60 }, () => N()), 4);
    if (set.length < 4) return;
    const big = r() < 0.5, ans = big ? Math.max(...set) : Math.min(...set);
    B.mcq(T.num, "Membanding nombor", 1, `Nombor manakah paling ${big ? "besar" : "kecil"}? ${set.map(fmt).join(", ")}`, fmt(ans), set.filter((x) => x !== ans).map(fmt), `${fmt(ans)} ialah nombor paling ${big ? "besar" : "kecil"}.`);
  });
  g(3, () => {
    const n = N(10), digits = String(n).split(""), i = int(r, 0, digits.length - 1), v = Number(digits[i]) * 10 ** (digits.length - 1 - i);
    if (digits[i] === "0") return;
    const names = ["sa", "puluh", "ratus", "ribu", "puluh ribu", "ratus ribu", "juta"];
    B.mcq(T.num, "Nilai digit", 2, `Berapakah nilai digit ${digits[i]} dalam ${fmt(n)}?`, fmt(v), distinct(r, [0, 1, 2, 3, 4, 5, 6].filter((k) => k < digits.length + 1).map((k) => Number(digits[i]) * 10 ** k), 3, [v]).map(fmt).concat(fmt(Number(digits[i]))).filter((x, k, a) => x !== fmt(v) && a.indexOf(x) === k).slice(0, 3), `Digit ${digits[i]} berada di tempat ${names[digits.length - 1 - i]}, jadi nilainya ${fmt(v)}.`);
  });
  g(2, () => { const a = N(), b = N(); if (a === b) return; B.mcq(T.num, "Membanding nombor", 1, `Pilih simbol yang betul: ${fmt(a)} ___ ${fmt(b)}`, a > b ? ">" : "<", [a > b ? "<" : ">", "="], `${fmt(a)} ${a > b ? "lebih besar" : "lebih kecil"} daripada ${fmt(b)}.`); });
  if (year >= 2) g(2, () => {
    const place = pick(r, year >= 4 ? [10, 100, 1000] : [10, 100]), n = N(place);
    const rounded = Math.round(n / place) * place;
    B.mcq(T.num, "Membundarkan", 2, `Bundarkan ${fmt(n)} kepada ${place === 10 ? "puluh" : place === 100 ? "ratus" : "ribu"} yang terdekat.`, fmt(rounded), distinct(r, [rounded + place, rounded - place, Math.floor(n / place) * place === rounded ? rounded + place * 2 : Math.floor(n / place) * place, n].filter((x) => x >= 0), 3, [rounded]).map(fmt), `Lihat digit di sebelah kanan tempat ${place}: ${fmt(n)} ≈ ${fmt(rounded)}.`);
  });

  // ---------- patterns ----------
  g(2, () => {
    const step = pick(r, year === 1 ? [1, 2, 5, 10] : year === 2 ? [2, 5, 10, 100, 3, 4] : [5, 10, 25, 50, 100, 1000, 250, 500].filter((s) => s < max / 20));
    const start = int(r, 0, Math.floor(max / 2)), up = r() < 0.6 || start < step * 5;
    const seq = Array.from({ length: 5 }, (_, i) => start + (up ? 1 : -1) * step * i);
    if (seq.some((x) => x < 0 || x >= max)) return;
    B.fill(T.pat, "Pola nombor", 2, `Lengkapkan pola: ${seq.slice(0, 4).map(fmt).join(", ")}, ___`, [String(seq[4]), fmt(seq[4])], `Pola ${up ? "menaik" : "menurun"} ${fmt(step)}: ${fmt(seq[3])} ${up ? "+" : "−"} ${fmt(step)} = ${fmt(seq[4])}.`);
  });

  // ---------- + and − ----------
  const addMax = year === 1 ? 100 : max;
  g(4, () => { const a = int(r, 1, addMax / 2), b = int(r, 1, addMax - a - 1), s = a + b; B.mcq(T.add, "Tambah", d(year >= 3 ? 2 : 1), `${fmt(a)} + ${fmt(b)} = ?`, fmt(s), near(r, s, 10).map(fmt), `${fmt(a)} + ${fmt(b)} = ${fmt(s)}.`); });
  g(3, () => { const a = int(r, 1, addMax / 2), b = int(r, 1, addMax - a - 1), s = a + b; B.fill(T.add, "Tambah", 2, `Hitung: ${fmt(a)} + ${fmt(b)}`, [String(s), fmt(s)], `${fmt(a)} + ${fmt(b)} = ${fmt(s)}.`); });
  g(4, () => { const a = int(r, 2, addMax - 1), b = int(r, 1, a - 1), s = a - b; B.mcq(T.sub, "Tolak", d(year >= 3 ? 2 : 1), `${fmt(a)} − ${fmt(b)} = ?`, fmt(s), near(r, s, 10).map(fmt), `${fmt(a)} − ${fmt(b)} = ${fmt(s)}.`); });
  g(3, () => { const a = int(r, 2, addMax - 1), b = int(r, 1, a - 1), s = a - b; B.fill(T.sub, "Tolak", 2, `Hitung: ${fmt(a)} − ${fmt(b)}`, [String(s), fmt(s)], `${fmt(a)} − ${fmt(b)} = ${fmt(s)}.`); });
  g(2, () => { const a = int(r, 1, addMax / 2), s = int(r, a + 1, addMax - 1); B.fill(T.add, "Nombor yang tidak diketahui", 2, `${fmt(a)} + ___ = ${fmt(s)}`, [String(s - a), fmt(s - a)], `${fmt(s)} − ${fmt(a)} = ${fmt(s - a)}.`); });
  g(2, () => { const n1 = pick(r, NAMES), it = pick(r, ["guli", "setem", "kad", "biji gula-gula", "pelekat"]), a = int(r, 5, addMax / 2), b = int(r, 2, Math.min(a, addMax / 3)); B.mcq(T.sub, "Penyelesaian masalah", 2, `${n1} ada ${fmt(a)} ${it}. Dia memberikan ${fmt(b)} ${it} kepada kawannya. Berapakah ${it} yang tinggal?`, fmt(a - b), near(r, a - b, 10, 2).concat([a + b]).map(fmt).filter((x, k, arr) => arr.indexOf(x) === k && x !== fmt(a - b)).slice(0, 3), `${fmt(a)} − ${fmt(b)} = ${fmt(a - b)}.`); });
  g(2, () => { const n1 = pick(r, NAMES), it = pick(r, ["buku", "epal", "bola", "pensel", "kerusi"]), a = int(r, 3, addMax / 2), b = int(r, 2, addMax / 2 - 1); B.mcq(T.add, "Penyelesaian masalah", 2, `Ada ${fmt(a)} ${it} di dalam kotak A dan ${fmt(b)} ${it} di dalam kotak B. Berapakah jumlah ${it}?`, fmt(a + b), near(r, a + b, 10).map(fmt), `${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}.`); });

  // ---------- × and ÷ ----------
  if (year >= 2) {
    const tables = year === 2 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
    const big = year <= 3 ? 10 : year === 4 ? 999 : year === 5 ? 9999 : 99999;
    g(4, () => { const t = pick(r, tables), k = year <= 3 ? int(r, 1, 10) : int(r, 11, big), p = t * k; if (p >= max) return; B.mcq(T.mul, "Darab", d(year >= 4 ? 2 : 1), `${fmt(k)} × ${t} = ?`, fmt(p), near(r, p, t).map(fmt), `${fmt(k)} × ${t} = ${fmt(p)}.`); });
    g(3, () => { const t = pick(r, tables), k = year <= 3 ? int(r, 1, 10) : int(r, 11, big), p = t * k; if (p >= max) return; B.fill(T.div, "Bahagi", d(year >= 4 ? 2 : 1), `${fmt(p)} ÷ ${t} = ___`, [String(k), fmt(k)], `${fmt(p)} ÷ ${t} = ${fmt(k)} kerana ${fmt(k)} × ${t} = ${fmt(p)}.`); });
    g(2, () => { const t = pick(r, tables), k = year <= 3 ? int(r, 2, 10) : int(r, 11, big), p = t * k; if (p >= max) return; B.mcq(T.div, "Bahagi", 2, `${fmt(p)} ÷ ${t} = ?`, fmt(k), near(r, k, 2).map(fmt), `${fmt(p)} ÷ ${t} = ${fmt(k)}.`); });
    g(2, () => { const t = pick(r, tables), k = int(r, 2, 9), n1 = pick(r, NAMES), it = pick(r, ["kotak", "beg", "pinggan", "bakul"]), x = pick(r, ["biji guli", "buah oren", "keping biskut", "batang pensel"]); B.mcq(T.mul, "Penyelesaian masalah", 2, `${n1} ada ${k} ${it}. Setiap ${it} berisi ${t} ${x}. Berapakah jumlah ${x}?`, String(t * k), near(r, t * k, t).map(String), `${k} × ${t} = ${t * k}.`); });
    g(2, () => { const t = pick(r, tables), k = int(r, 2, 9), x = pick(r, ["biji gula-gula", "keping kad", "biji guli", "batang krayon"]); B.mcq(T.div, "Penyelesaian masalah", 2, `${t * k} ${x} dibahagikan sama banyak kepada ${t} orang murid. Berapakah ${x} yang diterima oleh setiap murid?`, String(k), near(r, k, 2).map(String), `${t * k} ÷ ${t} = ${k}.`); });
    if (year >= 3) g(2, () => { const t = pick(r, tables.filter((x) => x > 2)), q = int(r, 3, year >= 5 ? 999 : 99), rem = int(r, 1, t - 1), n = q * t + rem; if (n >= max) return; B.mcq(T.div, "Bahagi dengan baki", 3, `${fmt(n)} ÷ ${t} = ?`, `${fmt(q)} baki ${rem}`, [`${fmt(q)} baki ${(rem % (t - 1)) + 1 === rem ? rem + 1 : (rem % (t - 1)) + 1}`, `${fmt(q + 1)} baki ${rem}`, `${fmt(q - 1)} baki ${rem}`].filter((x, k, a) => a.indexOf(x) === k && x !== `${fmt(q)} baki ${rem}`), `${fmt(q)} × ${t} = ${fmt(q * t)}; ${fmt(n)} − ${fmt(q * t)} = ${rem}.`); });
    if (year >= 4) g(2, () => { const a = int(r, 11, year >= 5 ? 999 : 99), b = int(r, 11, 99), p = a * b; if (p >= max) return; B.mcq(T.mul, "Darab dua digit", 3, `${fmt(a)} × ${b} = ?`, fmt(p), near(r, p, a).map(fmt), `${fmt(a)} × ${b} = ${fmt(p)}.`); });
    if (year >= 4) g(1, () => { const k = pick(r, [10, 100, 1000]), a = int(r, 2, Math.floor((max - 1) / k)); B.fill(T.mul, "Darab dengan 10, 100, 1000", 1, `${fmt(a)} × ${fmt(k)} = ___`, [String(a * k), fmt(a * k)], `Darab ${fmt(k)}: tambah ${String(k).length - 1} sifar → ${fmt(a * k)}.`); });
  }
  // ---------- mixed operations ----------
  if (year >= 4) g(3, () => {
    const a = int(r, 10, 500), b = int(r, 2, 50), c = int(r, 2, 9);
    const forms = [[`${a} + ${b} × ${c}`, a + b * c, `Darab dahulu: ${b} × ${c} = ${b * c}; ${a} + ${b * c} = ${a + b * c}.`], [`(${a} + ${b}) × ${c}`, (a + b) * c, `Kurungan dahulu: ${a} + ${b} = ${a + b}; × ${c} = ${(a + b) * c}.`], [`${a * c} ÷ ${c} − ${b}`, a - b, `Bahagi dahulu: ${a * c} ÷ ${c} = ${a}; ${a} − ${b} = ${a - b}.`], [`${a} − ${b} + ${c}`, a - b + c, `Kiri ke kanan: ${a} − ${b} = ${a - b}; + ${c} = ${a - b + c}.`]];
    const [e, v, ex] = pick(r, forms); if (v < 0) return;
    B.mcq(T.mix, "Operasi bergabung", 3, `${e} = ?`, fmt(v), near(r, v, 10).map(fmt), ex);
  });

  // ---------- fractions ----------
  {
    const dens = year <= 2 ? [2, 4] : year === 3 ? [2, 3, 4, 5, 6, 8, 10] : [2, 3, 4, 5, 6, 8, 9, 10, 12];
    g(3, () => { const dn = pick(r, dens), nu = year === 1 ? 1 : int(r, 1, dn - 1), k = int(r, 1, year >= 4 ? 12 : 5), whole = dn * k; B.mcq(T.frac, "Pecahan daripada kuantiti", 2, `Berapakah ${nu}/${dn} daripada ${whole}?`, String(nu * k), near(r, nu * k, k).map(String), `${whole} ÷ ${dn} = ${k}; ${k} × ${nu} = ${nu * k}.`); });
    if (year >= 3) g(3, () => { const dn = pick(r, dens), nu = int(r, 1, dn - 1), m = int(r, 2, 5); B.mcq(T.frac, "Pecahan setara", 2, `Pecahan manakah setara dengan ${nu}/${dn}?`, `${nu * m}/${dn * m}`, [`${nu + m}/${dn + m}`, `${nu * m}/${dn}`, `${nu}/${dn * m}`].filter((x) => x !== `${nu * m}/${dn * m}`), `Darab pengangka dan penyebut dengan ${m}: ${nu}/${dn} = ${nu * m}/${dn * m}.`); });
    g(2, () => { const dn = pick(r, dens), a = int(r, 1, dn - 1), b = int(r, 1, dn - 1); if (a === b) return; B.mcq(T.frac, "Membanding pecahan", 2, `Pecahan manakah lebih besar: ${a}/${dn} atau ${b}/${dn}?`, `${Math.max(a, b)}/${dn}`, [`${Math.min(a, b)}/${dn}`], `Penyebut sama, jadi bandingkan pengangka: ${Math.max(a, b)} > ${Math.min(a, b)}.`); });
    if (year >= 3) g(3, () => { const dn = pick(r, dens), a = int(r, 1, dn - 2), b = int(r, 1, dn - 1 - a), op = r() < 0.5; const v = op ? a + b : Math.max(a, b) - Math.min(a, b); const x = op ? a : Math.max(a, b), y = op ? b : Math.min(a, b); if (!v) return; B.mcq(T.frac, op ? "Tambah pecahan" : "Tolak pecahan", 2, `${x}/${dn} ${op ? "+" : "−"} ${y}/${dn} = ?`, `${v}/${dn}`, distinct(r, [`${v}/${dn * 2}`, `${x + y}/${dn + dn}`, `${v + 1}/${dn}`, `${Math.max(1, v - 1)}/${dn}`, `${x * y}/${dn}`], 3, [`${v}/${dn}`]), `Penyebut sama: ${x} ${op ? "+" : "−"} ${y} = ${v}, jadi ${v}/${dn}.`); });
    if (year >= 4) g(2, () => { const dn = pick(r, [2, 3, 4, 5, 6, 8]), w = int(r, 1, 5), nu = int(r, 1, dn - 1); B.mcq(T.frac, "Nombor bercampur", 3, `Tukarkan ${w} ${nu}/${dn} kepada pecahan tak wajar.`, `${w * dn + nu}/${dn}`, distinct(r, [`${w + nu}/${dn}`, `${w * nu + dn}/${dn}`, `${w * dn}/${dn + nu}`, `${w * dn - nu}/${dn}`], 3, [`${w * dn + nu}/${dn}`]), `${w} × ${dn} + ${nu} = ${w * dn + nu}, jadi ${w * dn + nu}/${dn}.`); });
    if (year >= 5) g(2, () => { const dn = pick(r, [2, 3, 4, 5, 6, 8, 10]), nu = int(r, 1, dn - 1), k = int(r, 2, 9); const top = nu * k; const gcd = (x, y) => (y ? gcd(y, x % y) : x); const gg = gcd(top, dn); const ans = dn / gg === 1 ? String(top / gg) : `${top / gg}/${dn / gg}`; B.mcq(T.frac, "Darab pecahan", 3, `${k} × ${nu}/${dn} = ? (dalam bentuk termudah)`, ans, distinct(r, [`${top}/${dn * k}`, `${nu + k}/${dn}`, `${nu}/${dn * k}`, `${top + 1}/${dn}`], 3, [ans]), `${k} × ${nu}/${dn} = ${top}/${dn} = ${ans}.`); });
  }

  // ---------- decimals ----------
  if (year >= 3) {
    const dp = year === 3 ? 1 : year === 4 ? 2 : 3;
    g(3, () => { const den = 10 ** int(r, 1, dp), nu = int(r, 1, den - 1); if (nu % 10 === 0 && den > 10) return; const v = nu / den; B.fill(T.decm, "Pecahan perpuluhan", 2, `Tuliskan ${nu}/${den} dalam bentuk perpuluhan.`, [dec(v, 3), dec(v, 3).replace(".", ",")], `${nu}/${den} = ${dec(v, 3)}.`); });
    g(3, () => { const p = 10 ** dp, a = int(r, 1, 99 * p) / p, b = int(r, 1, 99 * p) / p, s = a + b; B.mcq(T.decm, "Tambah perpuluhan", 2, `${dec(a, dp)} + ${dec(b, dp)} = ?`, dec(s, dp), distinct(r, [dec(s + 1 / p, dp), dec(s - 1 / p, dp), dec(s + 1, dp), dec(s * 10, dp), dec(s + 10 / p, dp)], 3, [dec(s, dp)]), `Susun titik perpuluhan: ${dec(a, dp)} + ${dec(b, dp)} = ${dec(s, dp)}.`); });
    g(2, () => { const p = 10 ** dp, a = int(r, 50, 99 * p) / p, b = int(r, 1, Math.floor(a * p) - 1) / p, s = a - b; B.mcq(T.decm, "Tolak perpuluhan", 2, `${dec(a, dp)} − ${dec(b, dp)} = ?`, dec(s, dp), distinct(r, [dec(s + 1 / p, dp), dec(Math.abs(s - 1 / p), dp), dec(s + 1, dp), dec(a + b, dp)], 3, [dec(s, dp)]), `${dec(a, dp)} − ${dec(b, dp)} = ${dec(s, dp)}.`); });
    g(2, () => { const vals = distinct(r, Array.from({ length: 30 }, () => dec(int(r, 1, 10 ** dp * 9) / 10 ** dp, dp)), 4); if (vals.length < 4) return; const big = r() < 0.5, ans = vals.reduce((m, x) => (big ? (Number(x) > Number(m) ? x : m) : Number(x) < Number(m) ? x : m)); B.mcq(T.decm, "Membanding perpuluhan", 2, `Perpuluhan manakah paling ${big ? "besar" : "kecil"}? ${vals.join(", ")}`, ans, vals.filter((x) => x !== ans), `${ans} ialah yang paling ${big ? "besar" : "kecil"}.`); });
    if (year >= 4) g(2, () => { const p = 10 ** (dp - 1), a = int(r, 1, 99 * p) / p, k = int(r, 2, 9), v = a * k; B.mcq(T.decm, "Darab perpuluhan", 3, `${dec(a, dp)} × ${k} = ?`, dec(v, dp), distinct(r, [dec(v * 10, dp), dec(v / 10, dp + 1), dec(v + k, dp), dec(v + 1 / p, dp)], 3, [dec(v, dp)]), `${dec(a, dp)} × ${k} = ${dec(v, dp)}.`); });
    if (year >= 5) g(2, () => { const k = int(r, 2, 9), q = int(r, 11, 999) / 100, v = Number((q * k).toFixed(2)); B.fill(T.decm, "Bahagi perpuluhan", 3, `${dec(v)} ÷ ${k} = ___`, [dec(q), dec(q).replace(".", ",")], `${dec(v)} ÷ ${k} = ${dec(q)}.`); });
  }

  // ---------- percentages ----------
  if (year >= 3) {
    g(2, () => { const nu = int(r, 1, 99); B.fill(T.pct, "Peratus", 1, `Tuliskan ${nu}/100 sebagai peratus.`, [`${nu}%`, String(nu)], `${nu}/100 = ${nu}%.`); });
    if (year >= 4) g(3, () => { const p = pick(r, [10, 20, 25, 50, 75, 5, 30, 40, 60, 80, 15]), base = pick(r, [20, 40, 60, 80, 100, 120, 200, 400, 500, 1000, 300, 800]); const v = (p * base) / 100; if (v % 1) return; B.mcq(T.pct, "Peratus daripada kuantiti", 2, `Berapakah ${p}% daripada ${base}?`, String(v), near(r, v, 5).map(String), `${p}/100 × ${base} = ${v}.`); });
    if (year >= 4) g(2, () => { const [nu, dn] = pick(r, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [1, 25], [1, 50]]); B.mcq(T.pct, "Pecahan kepada peratus", 2, `Tukarkan ${nu}/${dn} kepada peratus.`, `${(nu * 100) / dn}%`, distinct(r, [`${nu * 10}%`, `${dn}%`, `${(nu * 100) / dn + 10}%`, `${nu}%`, `${100 - (nu * 100) / dn}%`], 3, [`${(nu * 100) / dn}%`]), `${nu}/${dn} = ${(nu * 100) / dn}/100 = ${(nu * 100) / dn}%.`); });
    if (year >= 5) g(2, () => { const price = int(r, 2, 50) * 10, p = pick(r, [10, 20, 25, 50]), off = (price * p) / 100; const [dIt, dPj] = itemFor(r, price * 100); B.mcq(T.pct, "Diskaun", 3, `Harga ${dPj} ${dIt} ialah RM${price}. Kedai memberi diskaun ${p}%. Berapakah harga selepas diskaun?`, `RM${price - off}`, distinct(r, [`RM${off}`, `RM${price - p}`, `RM${price + off}`, `RM${price - off - 10}`], 3, [`RM${price - off}`]), `Diskaun = ${p}% × RM${price} = RM${off}. Harga baharu = RM${price} − RM${off} = RM${price - off}.`); });
  }

  // ---------- money ----------
  const moneyMax = [0, 1000, 10000, 100000, 1000000, 10000000, 100000000][year]; // in sen
  g(3, () => { const a = int(r, 1, moneyMax / 200) * (year <= 2 ? 10 : 5), b = int(r, 1, moneyMax / 200) * (year <= 2 ? 10 : 5); B.mcq(T.money, "Tambah wang", 2, `${rm(a)} + ${rm(b)} = ?`, rm(a + b), distinct(r, [rm(a + b + 10), rm(a + b - 10 > 0 ? a + b - 10 : a + b + 50), rm(a + b + 100), rm(Math.abs(a - b) || 5)], 3, [rm(a + b)]), `${rm(a)} + ${rm(b)} = ${rm(a + b)}.`); });
  g(3, () => { const a = int(r, 20, moneyMax / 100) * 5, b = int(r, 1, a / 5 - 1) * 5; if (b >= a) return; B.mcq(T.money, "Tolak wang", 2, `${rm(a)} − ${rm(b)} = ?`, rm(a - b), distinct(r, [rm(a - b + 10), rm(a - b + 100), rm(a + b), rm(a - b > 10 ? a - b - 10 : a - b + 20)], 3, [rm(a - b)]), `${rm(a)} − ${rm(b)} = ${rm(a - b)}.`); });
  g(2, () => { const n1 = pick(r, NAMES), price = int(r, 1, moneyMax / 400) * 10, it = itemFor(r, price)[0], paid = Math.ceil((price + 1) / 500) * 500 + (r() < 0.5 ? 500 : 0); B.mcq(T.money, "Baki wang", 2, `${n1} membeli ${it} berharga ${rm(price)}. Dia membayar ${rm(paid)}. Berapakah baki wangnya?`, rm(paid - price), distinct(r, [rm(paid + price), rm(Math.abs(paid - price - 10) || 20), rm(paid - price + 10), rm(paid - price + 100)], 3, [rm(paid - price)]), `${rm(paid)} − ${rm(price)} = ${rm(paid - price)}.`); });
  g(1, () => { const rmv = int(r, 1, year === 1 ? 9 : 99); B.fill(T.money, "Tukaran wang", 1, `RM${rmv} = ___ sen`, [String(rmv * 100), fmt(rmv * 100)], `RM1 = 100 sen, jadi RM${rmv} = ${rmv * 100} sen.`); });
  if (year >= 2) g(2, () => { const k = int(r, 2, 9), price = int(r, 1, 30) * 50, n1 = pick(r, NAMES), [it, pj] = itemFor(r, price); B.mcq(T.money, "Darab wang", 2, `${n1} membeli ${k} ${pj.replace(/^se/, "")} ${it}. Harga ${pj} ${it} ialah ${rm(price)}. Berapakah jumlah harganya?`, rm(price * k), distinct(r, [rm(price * (k + 1)), rm(price + k * 100), rm(price * (k - 1) || 5), rm(price * k + 50)], 3, [rm(price * k)]), `${rm(price)} × ${k} = ${rm(price * k)}.`); });

  // ---------- time ----------
  g(2, () => { const i = int(r, 0, 6), k = int(r, 1, year === 1 ? 2 : 6); B.mcq(T.time, "Hari", 1, `${k === 1 ? "Hari selepas" : `${k} hari selepas`} ${DAYS[i]} ialah hari ...`, DAYS[(i + k) % 7], distinct(r, DAYS, 3, [DAYS[(i + k) % 7]]), `Kira ${k} hari dari ${DAYS[i]}: ${DAYS[(i + k) % 7]}.`); });
  g(2, () => { const i = int(r, 0, 11), k = int(r, 1, year <= 2 ? 2 : 6), before = r() < 0.4; const ans = MONTHS[(i + (before ? -k : k) + 12) % 12]; B.mcq(T.time, "Bulan", 1, `${k === 1 ? "Bulan" : `${k} bulan`} ${before ? "sebelum" : "selepas"} ${MONTHS[i]} ialah ...`, ans, distinct(r, MONTHS, 3, [ans]), `Kira ${k} bulan ${before ? "ke belakang" : "ke hadapan"} dari ${MONTHS[i]}: ${ans}.`); });
  if (year >= 2) {
    g(2, () => { const h = int(r, 1, year >= 4 ? 24 : 6), m = year >= 3 ? pick(r, [0, 15, 30, 45, 10, 20, 40, 50]) : 0; B.fill(T.time, "Tukaran unit masa", 2, `${h} jam${m ? ` ${m} minit` : ""} = ___ minit`, [String(h * 60 + m), fmt(h * 60 + m)], `1 jam = 60 minit: ${h} × 60${m ? ` + ${m}` : ""} = ${h * 60 + m} minit.`); });
    g(2, () => { const sh = int(r, 6, 11), sm = pick(r, [0, 15, 30, 45]), dh = int(r, 0, 3), dm = pick(r, year >= 3 ? [0, 15, 30, 45, 20, 40] : [0, 30]); if (!dh && !dm) return; const end = sh * 60 + sm + dh * 60 + dm, eh = Math.floor(end / 60), em = end % 60; const dur = [dh && `${dh} jam`, dm && `${dm} minit`].filter(Boolean).join(" "); const f = (H, M) => `${H > 12 ? H - 12 : H}:${String(M).padStart(2, "0")} ${H < 12 ? "pagi" : H < 14 ? "tengah hari" : "petang"}`; B.mcq(T.time, "Tempoh masa", 2, `Satu aktiviti bermula pada ${f(sh, sm)} dan mengambil masa ${dur}. Bilakah aktiviti itu tamat?`, f(eh, em), distinct(r, [f(eh + 1, em), f(eh, (em + 15) % 60), f(Math.max(1, eh - 1), em), f(eh, (em + 30) % 60)], 3, [f(eh, em)]), `${f(sh, sm)} + ${dur} = ${f(eh, em)}.`); });
  }
  if (year >= 4) g(2, () => { const H = int(r, 13, 23), M = pick(r, [0, 5, 15, 20, 30, 45, 50]); const ans = `${H - 12}:${String(M).padStart(2, "0")} ${H < 19 ? "petang" : "malam"}`; B.mcq(T.time, "Sistem 24 jam", 2, `Jam ${String(H).padStart(2, "0")}${String(M).padStart(2, "0")} dalam sistem 12 jam ialah ...`, ans, distinct(r, [`${H - 10}:${String(M).padStart(2, "0")} petang`, `${H - 12}:${String(M).padStart(2, "0")} pagi`, `${H}:${String(M).padStart(2, "0")} petang`, `${H - 11}:${String(M).padStart(2, "0")} petang`], 3, [ans]), `Tolak 12 daripada jam: ${H} − 12 = ${H - 12}.`); });
  if (year >= 5) g(1, () => { const [u, v, n] = pick(r, [["dekad", "tahun", 10], ["abad", "tahun", 100], ["alaf", "tahun", 1000], ["tahun", "bulan", 12], ["minggu", "hari", 7], ["hari", "jam", 24]]), k = int(r, 2, 9); B.fill(T.time, "Tukaran unit masa", 2, `${k} ${u} = ___ ${v}`, [String(k * n), fmt(k * n)], `1 ${u} = ${n} ${v}, jadi ${k} ${u} = ${k * n} ${v}.`); });

  // ---------- measurement ----------
  const conv = [["m", "cm", 100, T.len], ["cm", "mm", 10, T.len], ["km", "m", 1000, T.len], ["kg", "g", 1000, T.mass], ["l", "ml", 1000, T.vol]].filter((c) => year >= 3 || c[0] === "m" || c[0] === "kg" || c[0] === "l");
  if (year >= 2) {
    g(3, () => { const [big, small, n, topic] = pick(r, conv), k = int(r, 1, 20); B.fill(topic, "Tukaran unit", 2, `${k} ${big} = ___ ${small}`, [String(k * n), fmt(k * n)], `1 ${big} = ${fmt(n)} ${small}, jadi ${k} ${big} = ${fmt(k * n)} ${small}.`); });
    g(2, () => { const [big, small, n, topic] = pick(r, conv), k = int(r, 1, 9), extra = int(r, 1, n - 1); B.fill(topic, "Tukaran unit", 2, `${k} ${big} ${extra} ${small} = ___ ${small}`, [String(k * n + extra), fmt(k * n + extra)], `${k} × ${fmt(n)} + ${extra} = ${fmt(k * n + extra)} ${small}.`); });
    g(2, () => { const [big, small, n, topic] = pick(r, conv), a = int(r, 1, 30), b = int(r, 1, 30); B.mcq(topic, "Tambah ukuran", 2, `${a} ${small} + ${b} ${small} = ?`, `${a + b} ${small}`, distinct(r, [`${a + b} ${big}`, `${a + b + 10} ${small}`, `${Math.abs(a - b) || 1} ${small}`, `${a * b} ${small}`], 3, [`${a + b} ${small}`]), `${a} + ${b} = ${a + b} ${small}.`); });
  }
  if (year >= 4) g(2, () => { const [big, small, n, topic] = pick(r, conv), v = int(r, 1, 99) / 10; const s = Number((v * n).toFixed(2)); B.fill(topic, "Tukaran unit perpuluhan", 3, `${dec(v)} ${big} = ___ ${small}`, [String(s), fmt(s)], `${dec(v)} × ${fmt(n)} = ${fmt(s)} ${small}.`); });
  g(1, () => { const cmp = [["Objek manakah paling berat?", ["gajah", "kucing", "ayam", "semut"], "gajah"], ["Objek manakah paling ringan?", ["bulu ayam", "batu bata", "buku teks", "tembikai"], "bulu ayam"], ["Unit manakah sesuai untuk mengukur panjang meja?", ["cm", "kg", "l", "jam"], "cm"], ["Unit manakah sesuai untuk mengukur berat beras?", ["kg", "cm", "ml", "minit"], "kg"], ["Unit manakah sesuai untuk mengukur isi padu air dalam botol?", ["ml", "kg", "cm", "km"], "ml"], ["Unit manakah sesuai untuk mengukur jarak antara dua bandar?", ["km", "cm", "g", "ml"], "km"], ["Alat manakah digunakan untuk mengukur panjang?", ["pembaris", "penimbang", "jam", "termometer"], "pembaris"], ["Alat manakah digunakan untuk mengukur jisim?", ["penimbang", "pembaris", "bikar", "jam randik"], "penimbang"], ["Alat manakah digunakan untuk mengukur isi padu cecair?", ["silinder penyukat", "pembaris", "penimbang", "kompas"], "silinder penyukat"]]; const [q, opts, a] = pick(r, cmp); B.mcq(T.len, "Mengukur", 1, q, a, opts.filter((o) => o !== a), `Jawapannya: ${a}.`); });

  // ---------- shapes ----------
  g(2, () => { const [nm, sides, corners] = pick(r, SHAPES2D), ask = pick(r, ["sisi", "bucu"]); B.mcq(T.shape, "Bentuk dua dimensi", 1, `Berapakah bilangan ${ask} bagi ${nm}?`, String(ask === "sisi" ? sides : corners), distinct(r, ["2", "3", "4", "5", "6", "8", "0"], 3, [String(ask === "sisi" ? sides : corners)]), `${nm[0].toUpperCase() + nm.slice(1)} mempunyai ${sides} sisi dan ${corners} bucu.`); });
  g(2, () => { const [nm, faces, edges, verts] = pick(r, SHAPES3D), [ask, v] = pick(r, [["permukaan", faces], ["tepi", edges], ["bucu", verts]]); B.mcq(T.shape, "Bentuk tiga dimensi", 2, `Berapakah bilangan ${ask} bagi ${nm}?`, String(v), distinct(r, ["0", "1", "2", "3", "4", "5", "6", "8", "12"], 3, [String(v)]), `${nm[0].toUpperCase() + nm.slice(1)}: ${faces} permukaan, ${edges} tepi, ${verts} bucu.`); });
  g(1, () => { const objs = [["bola", "sfera"], ["tin susu", "silinder"], ["kotak kasut", "kuboid"], ["dadu", "kubus"], ["kon aiskrim", "kon"], ["guli", "sfera"], ["batang paip", "silinder"], ["kotak tisu", "kuboid"], ["topi hari jadi", "kon"], ["kiub gula", "kubus"]]; const [o, s] = pick(r, objs); B.mcq(T.shape, "Bentuk tiga dimensi", 1, `Bentuk ${o} paling hampir dengan ...`, s, distinct(r, ["sfera", "silinder", "kuboid", "kubus", "kon", "piramid"], 3, [s]), `${o[0].toUpperCase() + o.slice(1)} berbentuk ${s}.`); });
  if (year >= 3) g(3, () => { const l = int(r, 2, year >= 5 ? 40 : 20), w = int(r, 1, l), what = pick(r, ["perimeter", "luas"]); const v = what === "luas" ? l * w : 2 * (l + w), unit = what === "luas" ? "cm²" : "cm"; if (year === 3 && what === "luas") return; B.mcq(T.shape, what === "luas" ? "Luas" : "Perimeter", 2, `Sebuah segi empat tepat berukuran ${l} cm × ${w} cm. Berapakah ${what}nya?`, `${v} ${unit}`, distinct(r, [`${what === "luas" ? 2 * (l + w) : l * w} ${unit}`, `${l + w} ${unit}`, `${v + 2} ${unit}`, `${v * 2} ${unit}`], 3, [`${v} ${unit}`]), what === "luas" ? `Luas = panjang × lebar = ${l} × ${w} = ${v} cm².` : `Perimeter = 2 × (${l} + ${w}) = ${v} cm.`); });
  if (year >= 5) g(2, () => { const l = int(r, 2, 15), w = int(r, 2, 10), h = int(r, 2, 10), v = l * w * h; B.mcq(T.shape, "Isi padu", 3, `Sebuah kuboid berukuran ${l} cm × ${w} cm × ${h} cm. Berapakah isi padunya?`, `${v} cm³`, distinct(r, [`${l + w + h} cm³`, `${2 * (l * w + w * h + l * h)} cm³`, `${l * w} cm³`, `${v + l} cm³`], 3, [`${v} cm³`]), `Isi padu = ${l} × ${w} × ${h} = ${v} cm³.`); });
  if (year >= 4) g(1, () => { const [ang, nm] = pick(r, [[90, "sudut tegak"], [45, "sudut tirus"], [30, "sudut tirus"], [60, "sudut tirus"], [120, "sudut cakah"], [150, "sudut cakah"], [180, "sudut lurus"]]); B.mcq(T.shape, "Sudut", 2, `Sudut ${ang}° ialah ...`, nm, ["sudut tegak", "sudut tirus", "sudut cakah", "sudut lurus"].filter((x) => x !== nm), `${ang}° ${ang < 90 ? "kurang daripada 90°" : ang === 90 ? "tepat 90°" : ang === 180 ? "tepat 180°" : "antara 90° dan 180°"}: ${nm}.`); });
  if (year >= 6) g(2, () => { const b = int(r, 2, 20) * 2, h = int(r, 2, 20); B.mcq(T.shape, "Luas segi tiga", 3, `Sebuah segi tiga mempunyai tapak ${b} cm dan tinggi ${h} cm. Berapakah luasnya?`, `${(b * h) / 2} cm²`, distinct(r, [`${b * h} cm²`, `${b + h} cm²`, `${(b * h) / 2 + h} cm²`], 3, [`${(b * h) / 2} cm²`]), `Luas = ½ × ${b} × ${h} = ${(b * h) / 2} cm².`); });

  // ---------- data ----------
  if (year >= 4) g(3, () => { const n = int(r, 3, 6), vals = Array.from({ length: n }, () => int(r, 1, year >= 5 ? 99 : 30)); const sum = vals.reduce((a, b) => a + b, 0); if (sum % n) { vals[0] += n - (sum % n); } const s2 = vals.reduce((a, b) => a + b, 0), avg = s2 / n; B.mcq(T.data, "Purata", 2, `Hitung purata bagi: ${vals.join(", ")}`, String(avg), near(r, avg, 3).map(String), `Jumlah = ${s2}. Purata = ${s2} ÷ ${n} = ${avg}.`); });
  if (year >= 6) g(2, () => { const vals = Array.from({ length: 7 }, () => int(r, 1, 20)); const counts = {}; vals.forEach((v) => (counts[v] = (counts[v] || 0) + 1)); const top = Math.max(...Object.values(counts)); const modes = Object.keys(counts).filter((k) => counts[k] === top); if (modes.length !== 1 || top < 2) return; B.mcq(T.data, "Mod", 2, `Apakah mod bagi data: ${vals.join(", ")}?`, modes[0], distinct(r, vals.map(String), 3, [modes[0]]), `Mod ialah nilai yang paling kerap: ${modes[0]} (${top} kali).`); });
  if (year >= 6) g(2, () => { const vals = Array.from({ length: int(r, 4, 8) }, () => int(r, 1, 99)); const range = Math.max(...vals) - Math.min(...vals); B.fill(T.data, "Julat", 2, `Apakah julat bagi data: ${vals.join(", ")}?`, String(range), `Julat = ${Math.max(...vals)} − ${Math.min(...vals)} = ${range}.`); });
  if (year >= 2) g(1, () => { const fruits = ["epal", "oren", "pisang", "mangga", "anggur"].slice(0, 4), cnt = fruits.map(() => int(r, 1, year >= 4 ? 40 : 10)); if (new Set(cnt).size < 4) return; const most = r() < 0.5, i = cnt.indexOf(most ? Math.max(...cnt) : Math.min(...cnt)); B.mcq(T.data, "Mentafsir data", 1, `Jadual menunjukkan buah kegemaran murid: ${fruits.map((f, k) => `${f} ${cnt[k]}`).join(", ")}. Buah manakah paling ${most ? "banyak" : "sedikit"} dipilih?`, fruits[i], fruits.filter((_, k) => k !== i), `${fruits[i]} dipilih oleh ${cnt[i]} murid.`); });

  // ---------- ratio (Year 6) ----------
  if (year >= 6) {
    g(2, () => { const a = int(r, 1, 9), b = int(r, 1, 9), k = int(r, 2, 9); if (a === b) return; const gcd = (x, y) => (y ? gcd(y, x % y) : x), gg = gcd(a, b); B.mcq(T.ratio, "Nisbah termudah", 2, `Permudahkan nisbah ${a * k} : ${b * k}.`, `${a / gg} : ${b / gg}`, distinct(r, [`${b / gg} : ${a / gg}`, `${a * k} : ${b}`, `${a + 1} : ${b + 1}`, `${a * 2} : ${b}`], 3, [`${a / gg} : ${b / gg}`]), `Bahagi kedua-dua sebutan dengan ${k * gg}.`); });
    g(2, () => { const a = int(r, 1, 5), b = int(r, 1, 5), k = int(r, 2, 12), n1 = pick(r, NAMES), n2 = pick(r, NAMES.filter((x) => x !== n1)); B.mcq(T.ratio, "Nisbah dan kuantiti", 3, `Nisbah guli ${n1} kepada guli ${n2} ialah ${a} : ${b}. Jika ${n1} ada ${a * k} biji guli, berapakah guli ${n2}?`, String(b * k), near(r, b * k, k).map(String), `${a * k} ÷ ${a} = ${k}; ${k} × ${b} = ${b * k}.`); });
    g(1, () => { const k = int(r, 2, 12), price = int(r, 1, 9) * 50, n = int(r, 2, 9); B.mcq(T.ratio, "Kadaran", 2, `${n} batang pen berharga ${rm(price * n)}. Berapakah harga ${n + k} batang pen?`, rm(price * (n + k)), distinct(r, [rm(price * k), rm(price * (n + k) + 50), rm(price * n + k * 100)], 3, [rm(price * (n + k))]), `Sebatang = ${rm(price)}; ${n + k} × ${rm(price)} = ${rm(price * (n + k))}.`); });
  }

  // ---------- run the generators (weighted) ----------
  // ---------- extra Year 1–2 content so Pecahan, Ukuran Panjang and Ruang get a full share ----------
  if (year <= 2) {
    const ITEMS = ["biji guli", "buah epal", "batang pensel", "keping kad", "biji gula-gula", "ekor ikan", "biji bola"];
    const FOOD = ["sebiji kek", "sekeping piza", "sebuku roti", "sebiji tembikai", "sebatang coklat", "sehelai kertas", "sebiji pai"];
    const WORD = { "1/2": "separuh", "1/4": "satu suku", "3/4": "tiga suku", "2/4": "dua suku" };
    g(3, () => { const dn = pick(r, [2, 4]), whole = dn * int(r, 1, year === 1 ? 5 : 10), it = pick(r, ITEMS), w = dn === 2 ? "Separuh" : "Satu suku"; B.mcq(T.frac, "Separuh dan suku", 1, `${w} daripada ${whole} ${it} ialah ... ${it}.`, String(whole / dn), near(r, whole / dn, 3).map(String), `${whole} ÷ ${dn} = ${whole / dn}.`); });
    g(3, () => { const dn = pick(r, [2, 4]), nu = year === 1 ? 1 : int(r, 1, dn - 1), f = pick(r, FOOD), n1 = pick(r, NAMES); B.mcq(T.frac, "Mengenal pecahan", 1, `${f[0].toUpperCase() + f.slice(1)} dipotong kepada ${dn} bahagian yang sama besar. ${n1} makan ${nu} bahagian. Pecahan manakah yang dimakan oleh ${n1}?`, `${nu}/${dn}`, distinct(r, ["1/2", "1/4", "3/4", "2/4", `${dn}/${nu}`, "1/3"], 3, [`${nu}/${dn}`]), `${nu} daripada ${dn} bahagian sama besar = ${nu}/${dn}.`); });
    g(1, () => { const [f, w] = pick(r, Object.entries(WORD).slice(0, year === 1 ? 2 : 4)), shown = r() < 0.5 ? w : pick(r, Object.values(WORD).filter((x) => x !== w).slice(0, year === 1 ? 1 : 3)); B.tf(T.frac, "Separuh dan suku", 1, `${f} dibaca sebagai "${shown}".`, shown === w, `${f} dibaca sebagai "${w}".`); });
    const LONG = ["pensel", "pembaris", "berus gigi", "sudu", "pemadam", "buku", "straw", "kayu"], UNIT = ["klip kertas", "batang mancis", "kiub", "jengkal", "butang"];
    g(3, () => { const [a, b] = shuffle(r, LONG).slice(0, 2), u = pick(r, UNIT), x = int(r, 2, 12), y = int(r, 2, 12); if (x === y) return; const longer = r() < 0.5; const ans = (x > y) === longer ? a : b; B.mcq(T.len, "Membanding panjang", 1, `Panjang ${a} ialah ${x} ${u}. Panjang ${b} ialah ${y} ${u}. Objek manakah lebih ${longer ? "panjang" : "pendek"}?`, ans, [ans === a ? b : a], `${Math.max(x, y)} ${u} lebih panjang daripada ${Math.min(x, y)} ${u}.`); });
    g(2, () => { const [a, b] = shuffle(r, LONG).slice(0, 2), u = pick(r, UNIT), x = int(r, 3, 15), y = int(r, 2, x - 1); B.mcq(T.len, "Beza panjang", 2, `Panjang ${a} ialah ${x} ${u} dan panjang ${b} ialah ${y} ${u}. Berapakah ${u} ${a} lebih panjang daripada ${b}?`, String(x - y), near(r, x - y, 3).map(String), `${x} − ${y} = ${x - y}.`); });
    g(1, () => { const [nm, t] = pick(r, [["Pokok kelapa", "tinggi"], ["Rumput", "rendah"], ["Zirafah", "tinggi"], ["Semut", "rendah"], ["Bangunan pencakar langit", "tinggi"], ["Bangku kecil", "rendah"]]), other = t === "tinggi" ? "rendah" : "tinggi"; const sh = r() < 0.5 ? t : other; B.tf(T.len, "Tinggi dan rendah", 1, `${nm} biasanya ${sh}.`, sh === t, `${nm} biasanya ${t}.`); });
    g(2, () => { const [nm, sides, corners] = pick(r, SHAPES2D.slice(0, year === 1 ? 3 : 6)), ask = pick(r, ["sisi", "bucu"]), real = ask === "sisi" ? sides : corners, n = r() < 0.5 ? real : real + pick(r, [-1, 1, 2]); B.tf(T.shape, "Bentuk dua dimensi", 1, `${nm[0].toUpperCase() + nm.slice(1)} mempunyai ${n} ${ask}.`, n === real, `${nm[0].toUpperCase() + nm.slice(1)} mempunyai ${real} ${ask}.`); });
    g(2, () => { const [nm, faces, , verts] = pick(r, SHAPES3D), [ask, v] = pick(r, [["permukaan", faces], ["bucu", verts]]), n = r() < 0.5 ? v : v + pick(r, [1, 2]); B.tf(T.shape, "Bentuk tiga dimensi", 1, `Bentuk ${nm} mempunyai ${n} ${ask}.`, n === v, `Bentuk ${nm} mempunyai ${v} ${ask}.`); });
    g(1, () => { const [q, a, w] = pick(r, [["Bentuk tiga dimensi manakah boleh bergolek ke semua arah?", "sfera", ["kubus", "kuboid", "piramid"]], ["Bentuk tiga dimensi manakah tidak mempunyai bucu?", "sfera", ["kubus", "kon", "piramid"]], ["Bentuk dua dimensi manakah tidak mempunyai bucu?", "bulatan", ["segi tiga", "segi empat sama", "segi empat tepat"]], ["Bentuk dua dimensi manakah mempunyai sisi paling sedikit?", "segi tiga", ["segi empat sama", "pentagon", "heksagon"]], ["Bentuk tiga dimensi manakah mempunyai 6 permukaan yang sama besar?", "kubus", ["kuboid", "silinder", "kon"]], ["Bentuk tiga dimensi manakah mempunyai satu bucu dan satu permukaan rata?", "kon", ["silinder", "sfera", "kubus"]]]); B.mcq(T.shape, "Sifat bentuk", 1, q, a, w, `Jawapannya ${a}.`); });
  }
  run(B, gens);
}
