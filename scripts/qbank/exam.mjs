// School-test style questions for every subject (modelled on Year 1–6 class test papers):
//  • a picture with a short text, then questions whose answers are all in the text ("Baca petikan / cerita");
//  • a row of boxes with one box empty (days, months, prayer times, number patterns, life cycles);
//  • "Lihat gambar. Ali ada ___." counting with the right penjodoh bilangan.
// Every option, right or wrong, is a correct phrase or sentence, and no option is repeated.
import { int, pick, distinct } from "./lib.mjs";

const NAMES = ["Ali", "Aina", "Mei Ling", "Ravi", "Siti", "Daniel", "Nurul", "Kumar", "Hafiz", "Priya", "Wei Jie", "Aisyah", "Amir", "Sofia"];
const ANGKA = ["sifar", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan", "sepuluh"];
const HARI = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"];
const BULAN_M = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const BULAN_H = ["Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jamadilawal", "Jamadilakhir", "Rejab", "Syaaban", "Ramadan", "Syawal", "Zulkaedah", "Zulhijah"];
const SOLAT = ["Subuh", "Zohor", "Asar", "Maghrib", "Isyak"];

/** Each fixed question once per bank. */
const once = (B, key) => { if (B.seen.has(key)) return false; B.seen.add(key); return true; };

/** A picture story / passage: [title, picture, text, [[question, answer, wrong×3, why, kbat?, topic?]]] */
function story(B, r, list, topic, sub, std, lvl = 1) {
  const [title, e, text, qs] = pick(r, list), [q, a, w, why, kbat, tp] = pick(r, qs);
  if (!once(B, `#story|${title}|${q}`)) return;
  B.mcq(tp || topic, sub, kbat ? lvl + 1 : lvl, q, a, w, why, { passage: { title, text }, ...(e ? { visual: { k: "pic", e } } : {}), kbat: !!kbat, format: "passage", std });
}

/** A row of boxes from an ordered list with one box empty. */
function boxes(B, r, list, { topic, sub, ask, std, len = 3, wrap = true, explain }) {
  const max = wrap ? list.length - 1 : list.length - len, i = int(r, 0, max), gap = int(r, 0, len - 1);
  const row = Array.from({ length: len }, (_, k) => list[(i + k) % list.length]), ans = row[gap], shown = row.map((x, k) => (k === gap ? "?" : x));
  if (!once(B, `#row|${shown.join(",")}`)) return;
  B.mcq(topic, sub, 1, ask, ans, distinct(r, list, 3, row), explain(row), { visual: { k: "seq", items: shown }, format: "image_mcq", std });
}

// ============================================================ BAHASA MELAYU
const BM_CERITA = [
  ["Comel si Kucing", "🐱", "Ini Comel. Comel seekor kucing. Comel lapar. Dia pergi ke dapur. Ibu memberi Comel seekor ikan. Comel sangat gembira.", [
    ["Apakah nama kucing itu?", "Comel", ["Tompok", "Oyen", "Ibu"], "Ayat pertama: \"Ini Comel.\""],
    ["Bagaimanakah keadaan Comel pada mulanya?", "Comel lapar.", ["Comel mengantuk.", "Comel marah.", "Comel sakit."], "Petikan menyebut: \"Comel lapar.\""],
    ["Siapakah yang memberi Comel ikan?", "Ibu", ["Ayah", "Nenek", "Kakak"], "\"Ibu memberi Comel seekor ikan.\""],
    ["Bagaimanakah perasaan Comel pada akhir cerita?", "Sangat gembira", ["Sangat sedih", "Sangat takut", "Sangat marah"], "Ayat terakhir: \"Comel sangat gembira.\""],
  ]],
  ["Layang-layang Amin", "🪁", "Amin ada sebuah layang-layang merah. Pada hari Ahad, Amin pergi ke padang bersama ayah. Angin bertiup kencang. Layang-layang Amin terbang tinggi. Amin ketawa riang.", [
    ["Apakah warna layang-layang Amin?", "Merah", ["Biru", "Kuning", "Hijau"], "\"Amin ada sebuah layang-layang merah.\""],
    ["Bilakah Amin pergi ke padang?", "Pada hari Ahad", ["Pada hari Isnin", "Pada hari Jumaat", "Pada hari Sabtu"], "\"Pada hari Ahad, Amin pergi ke padang…\""],
    ["Siapakah yang pergi bersama Amin?", "Ayah", ["Ibu", "Abang", "Cikgu"], "\"…pergi ke padang bersama ayah.\""],
    ["Mengapakah layang-layang Amin dapat terbang tinggi?", "Kerana angin bertiup kencang", ["Kerana hari hujan", "Kerana Amin berlari ke sekolah", "Kerana layang-layang itu berat"], "Angin yang kencang membantu layang-layang terbang tinggi.", true],
  ]],
  ["Arnab Putih", "🐰", "Gebu seekor arnab putih. Telinganya panjang dan ekornya pendek. Gebu tinggal di dalam sangkar di belakang rumah. Gebu suka makan lobak merah. Setiap pagi, Siti memberi Gebu makan.", [
    ["Apakah warna Gebu?", "Putih", ["Hitam", "Coklat", "Kelabu"], "\"Gebu seekor arnab putih.\""],
    ["Bagaimanakah rupa telinga Gebu?", "Panjang", ["Pendek", "Kecil", "Bulat"], "\"Telinganya panjang dan ekornya pendek.\""],
    ["Apakah makanan kegemaran Gebu?", "Lobak merah", ["Ikan", "Tulang", "Nasi"], "\"Gebu suka makan lobak merah.\""],
    ["Siapakah yang memberi Gebu makan setiap pagi?", "Siti", ["Ibu", "Ayah", "Abang"], "\"Setiap pagi, Siti memberi Gebu makan.\""],
  ]],
  ["Hari Hujan", "☔", "Hari ini hujan turun dengan lebat. Ali dan kakaknya berjalan ke sekolah. Ali memakai baju hujan. Kakaknya membawa payung kuning. Mereka tidak basah.", [
    ["Bagaimanakah cuaca hari ini?", "Hujan lebat", ["Panas terik", "Berangin", "Cerah"], "\"Hari ini hujan turun dengan lebat.\""],
    ["Siapakah yang berjalan ke sekolah bersama Ali?", "Kakaknya", ["Ayahnya", "Kawannya", "Gurunya"], "\"Ali dan kakaknya berjalan ke sekolah.\""],
    ["Apakah warna payung kakak Ali?", "Kuning", ["Merah", "Biru", "Hitam"], "\"Kakaknya membawa payung kuning.\""],
    ["Mengapakah mereka tidak basah?", "Mereka memakai baju hujan dan membawa payung.", ["Mereka tinggal di rumah.", "Hujan sudah berhenti.", "Mereka menaiki kereta."], "Ali memakai baju hujan dan kakaknya membawa payung.", true],
  ]],
  ["Hari Jadi Mei Ling", "🎂", "Hari ini hari jadi Mei Ling. Umurnya tujuh tahun. Ibu membuat sebiji kek coklat. Kawan-kawan Mei Ling datang ke rumahnya. Mereka menyanyikan lagu Selamat Hari Jadi.", [
    ["Berapakah umur Mei Ling?", "Tujuh tahun", ["Enam tahun", "Lapan tahun", "Lima tahun"], "\"Umurnya tujuh tahun.\""],
    ["Apakah kek yang dibuat oleh ibu?", "Kek coklat", ["Kek pisang", "Kek keju", "Kek pandan"], "\"Ibu membuat sebiji kek coklat.\""],
    ["Siapakah yang datang ke rumah Mei Ling?", "Kawan-kawannya", ["Gurunya", "Doktor", "Posmen"], "\"Kawan-kawan Mei Ling datang ke rumahnya.\""],
    ["Apakah lagu yang dinyanyikan?", "Selamat Hari Jadi", ["Negaraku", "Rasa Sayang", "Bangau Oh Bangau"], "\"Mereka menyanyikan lagu Selamat Hari Jadi.\""],
  ]],
  ["Ibu Itik", "🦆", "Ibu itik ada lima ekor anak. Mereka berjalan ke kolam. Anak-anak itik berenang di belakang ibunya. Seekor anak itik kecil dan lambat. Ibu itik menunggu anak itik itu.", [
    ["Berapakah bilangan anak itik?", "Lima ekor", ["Tiga ekor", "Empat ekor", "Enam ekor"], "\"Ibu itik ada lima ekor anak.\""],
    ["Ke manakah mereka pergi?", "Ke kolam", ["Ke pasar", "Ke sekolah", "Ke kebun"], "\"Mereka berjalan ke kolam.\""],
    ["Anak itik yang manakah lambat?", "Anak itik yang kecil", ["Anak itik yang besar", "Anak itik yang pertama", "Ibu itik"], "\"Seekor anak itik kecil dan lambat.\""],
    ["Apakah sifat ibu itik?", "Penyayang", ["Pemarah", "Pemalas", "Penakut"], "Ibu itik menunggu anaknya yang lambat: dia penyayang.", true],
  ]],
  ["Kebun Pak Mat", "🐄", "Pak Mat seorang petani. Dia ada tiga ekor lembu dan sepuluh ekor ayam. Setiap pagi, Pak Mat memberi lembunya makan rumput. Ayam-ayamnya bertelur. Pak Mat menjual telur di pasar.", [
    ["Apakah pekerjaan Pak Mat?", "Petani", ["Guru", "Doktor", "Pemandu"], "\"Pak Mat seorang petani.\""],
    ["Berapakah bilangan lembu Pak Mat?", "Tiga ekor", ["Dua ekor", "Lima ekor", "Sepuluh ekor"], "\"Dia ada tiga ekor lembu…\""],
    ["Apakah makanan lembu Pak Mat?", "Rumput", ["Nasi", "Ikan", "Roti"], "\"…memberi lembunya makan rumput.\""],
    ["Di manakah Pak Mat menjual telur?", "Di pasar", ["Di sekolah", "Di pantai", "Di hospital"], "\"Pak Mat menjual telur di pasar.\""],
  ]],
  ["Basikal Baharu Ravi", "🚲", "Ravi mendapat sebuah basikal baharu daripada datuknya. Basikal itu berwarna biru. Ravi menunggang basikal di taman. Dia memakai topi keledar supaya selamat. \"Terima kasih, datuk!\" kata Ravi.", [
    ["Siapakah yang memberi Ravi basikal?", "Datuknya", ["Ayahnya", "Pak ciknya", "Gurunya"], "\"…daripada datuknya.\""],
    ["Apakah warna basikal Ravi?", "Biru", ["Merah", "Hijau", "Hitam"], "\"Basikal itu berwarna biru.\""],
    ["Di manakah Ravi menunggang basikal?", "Di taman", ["Di dapur", "Di dalam kelas", "Di pasar"], "\"Ravi menunggang basikal di taman.\""],
    ["Mengapakah Ravi memakai topi keledar?", "Supaya selamat", ["Supaya cantik", "Kerana hari panas", "Kerana hujan"], "\"Dia memakai topi keledar supaya selamat.\"", true],
  ]],
  ["Di Tepi Pantai", "🏖️", "Pada hari Sabtu, Aina sekeluarga pergi ke pantai. Pasirnya lembut dan lautnya biru. Aina membina istana pasir. Adiknya mengutip kulit kerang. Mereka makan bekal di bawah pokok.", [
    ["Bilakah Aina pergi ke pantai?", "Pada hari Sabtu", ["Pada hari Ahad", "Pada hari Isnin", "Pada hari Rabu"], "\"Pada hari Sabtu, Aina sekeluarga pergi ke pantai.\""],
    ["Apakah yang dibina oleh Aina?", "Istana pasir", ["Layang-layang", "Rumah kayu", "Sampan"], "\"Aina membina istana pasir.\""],
    ["Apakah yang dikutip oleh adik Aina?", "Kulit kerang", ["Batu", "Daun", "Sampah"], "\"Adiknya mengutip kulit kerang.\""],
    ["Di manakah mereka makan bekal?", "Di bawah pokok", ["Di dalam kereta", "Di dalam laut", "Di rumah"], "\"Mereka makan bekal di bawah pokok.\""],
  ]],
  ["Beg Sekolah Saya", "🎒", "Ini beg sekolah saya. Beg saya berwarna merah. Di dalam beg, ada dua buah buku, sebuah kotak pensel dan sebotol air. Saya membawa beg ini ke sekolah setiap hari.", [
    ["Apakah warna beg sekolah itu?", "Merah", ["Biru", "Hitam", "Ungu"], "\"Beg saya berwarna merah.\""],
    ["Berapakah bilangan buku di dalam beg?", "Dua buah", ["Sebuah", "Tiga buah", "Empat buah"], "\"…ada dua buah buku…\""],
    ["Yang manakah TIDAK ada di dalam beg?", "Bola", ["Kotak pensel", "Botol air", "Buku"], "Di dalam beg ada buku, kotak pensel dan botol air. Tiada bola.", true],
    ["Bilakah beg itu dibawa ke sekolah?", "Setiap hari", ["Pada hari Ahad", "Seminggu sekali", "Setiap malam"], "\"Saya membawa beg ini ke sekolah setiap hari.\""],
  ]],
];
// [picture, noun, penjodoh bilangan] for "Lihat gambar. Ali ada ___."
const PJ_PIC = [["🍎", "epal", "biji"], ["⚽", "bola", "biji"], ["🎈", "belon", "biji"], ["🥚", "telur", "biji"], ["🍬", "gula-gula", "biji"], ["🐟", "ikan", "ekor"], ["🐥", "anak ayam", "ekor"], ["🐱", "kucing", "ekor"], ["🐄", "lembu", "ekor"],
  ["✏️", "pensel", "batang"], ["🖍️", "krayon", "batang"], ["🌳", "pokok", "batang"], ["📘", "buku", "buah"], ["🚗", "kereta mainan", "buah"], ["🏠", "rumah", "buah"], ["🌸", "bunga", "kuntum"], ["👕", "baju", "helai"], ["🧣", "selendang", "helai"]];

function bm(year, B, r, g) {
  const S = (t) => `Bahasa Melayu Tahun ${year} · ${t}`;
  if (year <= 2) g.push(() => story(B, r, BM_CERITA, "Pemahaman", "Cerita bergambar", S("Kemahiran membaca: memahami cerita bergambar")));
  if (year <= 3) g.push(() => {
    const [e, noun, pj] = pick(r, PJ_PIC), n = int(r, 2, 10), who = pick(r, NAMES);
    if (!once(B, `#pj|${e}|${n}`)) return;
    const others = [...new Set(PJ_PIC.map((x) => x[2]))].filter((x) => x !== pj), wrongPj = pick(r, others);
    const ans = `${ANGKA[n]} ${pj} ${noun}`;
    B.mcq("Tatabahasa", "Penjodoh bilangan bergambar", 1, `Lihat gambar. ${who} ada ___.`, ans, [`${ANGKA[n]} ${wrongPj} ${noun}`, `${ANGKA[n === 10 ? 9 : n + 1]} ${pj} ${noun}`, `${ANGKA[n - 1 >= 2 ? n - 1 : n + 2]} ${pj} ${noun}`],
      `Bilang gambar: ${ANGKA[n]}. Penjodoh bilangan untuk ${noun} ialah "${pj}", jadi "${ans}".`, { visual: { k: "count", items: [{ e, n }] }, format: "image_mcq", std: S("Penjodoh bilangan") });
  });
}

// ============================================================ MATEMATIK
const MT_CERITA = [
  ["Ke Pasar Pagi", "🧺", "Ibu pergi ke pasar pagi. Ibu membeli 6 biji tomato dan 3 biji timun. Ibu juga membeli 2 ekor ikan. Ibu membayar dengan wang RM10.", [
    ["Berapakah jumlah tomato dan timun yang dibeli oleh ibu?", "9", ["8", "10", "3"], "6 + 3 = 9.", false, "Tambah"],
    ["Berapakah lebih banyak tomato daripada timun?", "3", ["2", "4", "9"], "6 − 3 = 3.", true, "Tolak"],
    ["Berapakah ekor ikan yang dibeli oleh ibu?", "2", ["3", "6", "1"], "\"Ibu juga membeli 2 ekor ikan.\"", false, "Nombor Bulat"],
  ]],
  ["Gula-gula Adik", "🍬", "Adik ada 8 biji gula-gula. Adik memberi 3 biji kepada kakak. Kemudian, ayah memberi adik 4 biji gula-gula lagi.", [
    ["Berapakah gula-gula adik selepas memberi kepada kakak?", "5", ["4", "11", "3"], "8 − 3 = 5.", false, "Tolak"],
    ["Berapakah gula-gula adik pada akhir cerita?", "9", ["5", "12", "15"], "8 − 3 = 5, kemudian 5 + 4 = 9.", true, "Tambah"],
    ["Berapakah gula-gula yang diberi oleh ayah?", "4", ["3", "8", "5"], "\"…ayah memberi adik 4 biji gula-gula lagi.\"", false, "Nombor Bulat"],
  ]],
  ["Hari Sukan", "🏃", "Pada Hari Sukan, Rumah Merah mendapat 7 pingat. Rumah Biru mendapat 5 pingat. Rumah Kuning mendapat 9 pingat.", [
    ["Rumah manakah mendapat pingat paling banyak?", "Rumah Kuning", ["Rumah Merah", "Rumah Biru", "Sama banyak"], "9 lebih banyak daripada 7 dan 5.", false, "Nombor Bulat"],
    ["Berapakah jumlah pingat Rumah Merah dan Rumah Biru?", "12", ["11", "13", "2"], "7 + 5 = 12.", false, "Tambah"],
    ["Berapakah beza pingat Rumah Kuning dan Rumah Biru?", "4", ["3", "14", "2"], "9 − 5 = 4.", true, "Tolak"],
  ]],
  ["Kedai Buku", "📚", "Siti ada RM20. Dia membeli sebuah buku cerita berharga RM8 dan sekotak pensel warna berharga RM5.", [
    ["Berapakah jumlah harga buku cerita dan pensel warna?", "RM13", ["RM12", "RM3", "RM15"], "RM8 + RM5 = RM13.", false, "Wang"],
    ["Berapakah baki wang Siti?", "RM7", ["RM13", "RM12", "RM8"], "RM8 + RM5 = RM13, RM20 − RM13 = RM7.", true, "Wang"],
    ["Berapakah harga sebuah buku cerita?", "RM8", ["RM5", "RM20", "RM13"], "\"…sebuah buku cerita berharga RM8…\"", false, "Wang"],
  ]],
  ["Kebun Bunga", "🌻", "Ali menanam 4 batang pokok bunga matahari pada setiap baris. Ada 3 baris pokok bunga matahari di kebunnya.", [
    ["Berapakah jumlah pokok bunga matahari di kebun Ali?", "12", ["7", "10", "16"], "3 baris × 4 batang = 12 batang.", false, "Darab"],
    ["Berapakah pokok bunga matahari dalam satu baris?", "4", ["3", "12", "7"], "\"…4 batang pokok bunga matahari pada setiap baris.\"", false, "Nombor Bulat"],
  ], 2],
  ["Kek Cawan", "🧁", "Ibu membuat 15 biji kek cawan. Ibu membahagikan kek cawan itu sama banyak ke dalam 3 buah kotak.", [
    ["Berapakah kek cawan dalam setiap kotak?", "5", ["3", "12", "18"], "15 ÷ 3 = 5.", false, "Bahagi"],
    ["Berapakah bilangan kotak yang digunakan oleh ibu?", "3", ["5", "15", "4"], "\"…ke dalam 3 buah kotak.\"", false, "Nombor Bulat"],
  ], 2],
];

function mt(year, B, r, g) {
  const S = (t) => `Matematik Tahun ${year} · ${t}`;
  if (year <= 3) {
    g.push(() => {
      const list = MT_CERITA.filter((c) => (c[4] || 1) <= year), [title, e, text, qs] = pick(r, list), [q, a, w, why, kbat, tp] = pick(r, qs);
      if (!once(B, `#mstory|${title}|${q}`)) return;
      B.mcq(tp, "Cerita bergambar", kbat ? 2 : 1, q, a, w, why, { passage: { title, text }, visual: { k: "pic", e }, kbat: !!kbat, format: "passage", std: S("Menyelesaikan masalah daripada cerita") });
    });
    // Number pattern in boxes: 5 boxes, one empty.
    g.push(() => {
      const steps = year === 1 ? [1, 2] : year === 2 ? [2, 5, 10] : [10, 100, 5], step = pick(r, steps), down = r() < 0.3, max = year === 1 ? 100 : 1000;
      const start = int(r, down ? 4 * step : 0, max - (down ? 0 : 4 * step)), seq = [0, 1, 2, 3, 4].map((k) => start + (down ? -k : k) * step);
      if (seq.some((x) => x < 0 || x > max)) return;
      const gap = int(r, 1, 4), ans = seq[gap], shown = seq.map((x, k) => (k === gap ? "?" : String(x)));
      if (!once(B, `#nrow|${shown.join(",")}`)) return;
      const wrong = distinct(r, [ans + 1, ans - 1, ans + step, ans - step, ans + 10].filter((x) => x >= 0 && x !== ans && !seq.includes(x)).map(String), 3);
      if (wrong.length < 3) return;
      B.mcq("Pola Nombor", "Nombor dalam kotak", 1, "Lihat kotak di bawah. Apakah nombor dalam kotak kosong?", String(ans), wrong, `Pola ${down ? "menurun" : "menaik"} ${step}-${step}: ${seq.join(", ")}.`, { visual: { k: "seq", items: shown }, format: "image_mcq", std: S("Pola nombor") });
    });
    g.push(() => boxes(B, r, HARI, { topic: "Masa dan Waktu", sub: "Hari dalam seminggu", ask: "Lihat kotak di bawah. Hari apakah dalam kotak kosong?", std: S("Hari dalam seminggu"), explain: (row) => `Susunan hari: ${row.join(", ")}.` }));
    g.push(() => boxes(B, r, BULAN_M, { topic: "Masa dan Waktu", sub: "Bulan dalam setahun", ask: "Lihat kotak di bawah. Bulan apakah dalam kotak kosong?", std: S("Bulan dalam setahun"), explain: (row) => `Susunan bulan: ${row.join(", ")}.` }));
  }
}

// ============================================================ SAINS
const SN_CERITA = [ // Year 1–3
  ["Pokok Kacang Hijau Siti", "🌱", "Siti menanam biji kacang hijau di dalam pasu. Setiap hari, Siti menyiram pasu itu dengan air. Siti meletakkan pasu itu di tempat yang mendapat cahaya matahari. Selepas seminggu, anak pokok tumbuh dan daunnya berwarna hijau.", [
    ["Apakah yang ditanam oleh Siti?", "Biji kacang hijau", ["Biji jagung", "Biji tembikai", "Biji padi"], "\"Siti menanam biji kacang hijau di dalam pasu.\"", false, "Tumbuhan"],
    ["Apakah yang diberikan oleh Siti kepada pokok itu setiap hari?", "Air", ["Susu", "Garam", "Gula"], "\"Setiap hari, Siti menyiram pasu itu dengan air.\"", false, "Tumbuhan"],
    ["Mengapakah Siti meletakkan pasu di tempat yang bercahaya?", "Tumbuhan memerlukan cahaya matahari untuk hidup", ["Supaya pasu cepat kering", "Supaya kucing tidak bermain", "Supaya pasu tidak jatuh"], "Tumbuhan memerlukan air dan cahaya matahari untuk hidup dan membesar.", true, "Tumbuhan"],
    ["Berapa lamakah masa untuk anak pokok tumbuh?", "Seminggu", ["Sehari", "Sebulan", "Setahun"], "\"Selepas seminggu, anak pokok tumbuh…\"", false, "Tumbuhan"],
  ]],
  ["Rama-rama di Taman", "🦋", "Di taman, Ravi melihat seekor rama-rama hinggap pada bunga. Rama-rama itu menghisap madu bunga. Ravi juga nampak seekor ulat di atas daun. Ibu memberitahu Ravi bahawa ulat itu akan menjadi rama-rama.", [
    ["Di manakah rama-rama itu hinggap?", "Pada bunga", ["Pada batu", "Pada kereta", "Pada pagar"], "\"…seekor rama-rama hinggap pada bunga.\"", false, "Haiwan"],
    ["Apakah makanan rama-rama dalam cerita ini?", "Madu bunga", ["Daun kering", "Nasi", "Ikan"], "\"Rama-rama itu menghisap madu bunga.\"", false, "Haiwan"],
    ["Ulat itu akan menjadi apa?", "Rama-rama", ["Lebah", "Semut", "Labah-labah"], "Ulat (larva) ialah satu peringkat dalam kitaran hidup rama-rama.", false, "Haiwan"],
    ["Di manakah Ravi nampak ulat itu?", "Di atas daun", ["Di dalam air", "Di bawah batu", "Di atas bumbung"], "\"…seekor ulat di atas daun.\"", false, "Haiwan"],
  ]],
  ["Malam yang Cerah", "🌙", "Pada waktu malam, Aina dan ayah duduk di halaman rumah. Langit gelap tetapi Aina nampak bulan dan banyak bintang. Ayah berkata matahari tidak kelihatan pada waktu malam. Esok pagi, matahari akan terbit semula di sebelah timur.", [
    ["Apakah yang Aina nampak di langit pada waktu malam?", "Bulan dan bintang", ["Matahari dan pelangi", "Awan dan pelangi", "Matahari dan bulan"], "\"…Aina nampak bulan dan banyak bintang.\"", false, "Bumi"],
    ["Bilakah matahari tidak kelihatan?", "Pada waktu malam", ["Pada waktu pagi", "Pada waktu tengah hari", "Pada waktu petang yang cerah"], "\"…matahari tidak kelihatan pada waktu malam.\"", false, "Bumi"],
    ["Di sebelah manakah matahari terbit?", "Timur", ["Barat", "Utara", "Selatan"], "Matahari terbit di sebelah timur.", false, "Bumi"],
    ["Siapakah yang duduk bersama Aina?", "Ayah", ["Ibu", "Datuk", "Kakak"], "\"…Aina dan ayah duduk di halaman rumah.\"", false, "Bumi"],
  ]],
  ["Selepas Hujan", "🌈", "Pagi itu hujan turun dengan lebat. Selepas hujan berhenti, matahari bersinar semula. Hafiz nampak pelangi yang cantik di langit. Jalan di hadapan rumahnya basah dan ada lopak air.", [
    ["Bagaimanakah cuaca pada pagi itu?", "Hujan lebat", ["Panas terik", "Berjerebu", "Bersalji"], "\"Pagi itu hujan turun dengan lebat.\"", false, "Bumi"],
    ["Apakah yang dilihat oleh Hafiz di langit?", "Pelangi", ["Bulan", "Bintang", "Kapal terbang"], "\"Hafiz nampak pelangi yang cantik di langit.\"", false, "Bumi"],
    ["Pelangi kelihatan apabila ada …", "Cahaya matahari dan titisan air", ["Angin dan debu", "Bulan dan bintang", "Awan gelap sahaja"], "Pelangi terbentuk apabila cahaya matahari melalui titisan air.", true, "Bumi"],
    ["Mengapakah jalan di hadapan rumah Hafiz basah?", "Kerana hujan turun", ["Kerana paip bocor", "Kerana banjir laut", "Kerana jalan dicuci"], "Hujan lebat membasahi jalan dan membentuk lopak air.", false, "Bumi"],
  ]],
  ["Kucing Mei Ling", "🐈", "Mei Ling ada seekor kucing bernama Tompok. Tompok ada empat kaki dan bulu yang lembut. Tompok makan ikan dan minum air. Bulan lalu, Tompok melahirkan tiga ekor anak kucing.", [
    ["Berapakah bilangan kaki Tompok?", "Empat", ["Dua", "Enam", "Lapan"], "\"Tompok ada empat kaki…\"", false, "Haiwan"],
    ["Apakah yang menutupi badan Tompok?", "Bulu", ["Sisik", "Kulit berlendir", "Cangkerang"], "\"…bulu yang lembut.\"", false, "Haiwan"],
    ["Bagaimanakah kucing membiak?", "Melahirkan anak", ["Bertelur", "Bertunas", "Membelah dua"], "Tompok melahirkan anak. Kucing ialah mamalia.", true, "Haiwan"],
    ["Apakah makanan Tompok?", "Ikan", ["Rumput", "Daun", "Biji benih"], "\"Tompok makan ikan dan minum air.\"", false, "Haiwan"],
  ]],
];
const SN_SIASAT = [ // Year 4–6: a short investigation, then process-skill questions
  ["Penyiasatan Pokok", "🪴", "Amir menyediakan dua pasu pokok yang sama. Pasu A diletakkan di tempat yang bercahaya. Pasu B diletakkan di dalam almari yang gelap. Kedua-dua pasu disiram dengan jumlah air yang sama setiap hari. Selepas seminggu, daun pokok A hijau dan segar, manakala daun pokok B menjadi kekuningan.", [
    ["Apakah yang diubah dalam penyiasatan ini?", "Cahaya", ["Jumlah air", "Jenis pokok", "Saiz pasu"], "Hanya cahaya yang berbeza antara pasu A dan pasu B (pemboleh ubah dimanipulasikan)."],
    ["Apakah yang ditetapkan dalam penyiasatan ini?", "Jumlah air", ["Cahaya", "Warna daun", "Tempat letak pasu"], "Kedua-dua pasu diberi jumlah air yang sama (pemboleh ubah dimalarkan)."],
    ["Apakah yang diperhatikan oleh Amir?", "Warna daun", ["Jumlah air", "Saiz pasu", "Bilangan pasu"], "Amir memerhati warna dan keadaan daun (pemboleh ubah bergerak balas)."],
    ["Apakah kesimpulan penyiasatan ini?", "Tumbuhan memerlukan cahaya untuk hidup dengan sihat", ["Tumbuhan tidak memerlukan air", "Tumbuhan membesar lebih baik di tempat gelap", "Saiz pasu menentukan warna daun"], "Pokok tanpa cahaya menjadi kekuningan, jadi tumbuhan memerlukan cahaya.", true],
  ]],
  ["Ais yang Mencair", "🧊", "Nurul meletakkan tiga ketul ais yang sama besar di tiga tempat. Ketul P diletakkan di bawah cahaya matahari, ketul Q di dalam bilik dan ketul R di dalam peti sejuk. Nurul mencatat masa yang diambil untuk setiap ketul ais mencair sepenuhnya. Ketul P mencair paling cepat.", [
    ["Apakah yang diubah dalam penyiasatan ini?", "Tempat letak ais", ["Saiz ketul ais", "Masa mencair", "Bilangan ketul ais"], "Ketul ais diletakkan di tempat yang berbeza (pemboleh ubah dimanipulasikan)."],
    ["Apakah yang diukur oleh Nurul?", "Masa untuk ais mencair", ["Saiz ketul ais", "Warna ais", "Berat peti sejuk"], "Nurul mencatat masa yang diambil untuk ais mencair (pemboleh ubah bergerak balas)."],
    ["Mengapakah ketul P mencair paling cepat?", "Tempat itu paling panas", ["Ketul P paling besar", "Tempat itu paling sejuk", "Ketul P paling berat"], "Ais mencair lebih cepat apabila menerima lebih banyak haba.", true],
    ["Ketul manakah dijangka mencair paling lambat?", "Ketul R", ["Ketul P", "Ketul Q", "Semua sama"], "Ketul R di dalam peti sejuk yang paling sejuk, jadi ia mencair paling lambat.", true],
  ]],
  ["Magnet dan Objek", "🧲", "Daniel mendekatkan sebatang magnet kepada beberapa objek. Magnet menarik paku besi, klip kertas dan penyepit besi. Magnet tidak menarik pemadam getah, pembaris plastik dan sudu kayu. Daniel mengumpulkan objek itu kepada dua kumpulan.", [
    ["Objek manakah ditarik oleh magnet?", "Paku besi", ["Pemadam getah", "Pembaris plastik", "Sudu kayu"], "Magnet menarik objek yang diperbuat daripada besi."],
    ["Bagaimanakah Daniel mengelaskan objek itu?", "Ditarik dan tidak ditarik oleh magnet", ["Besar dan kecil", "Berat dan ringan", "Berwarna dan tidak berwarna"], "Daniel mengumpulkan objek kepada dua kumpulan mengikut tarikan magnet."],
    ["Apakah kesimpulan penyiasatan ini?", "Magnet menarik objek besi", ["Magnet menarik semua objek", "Magnet menarik objek plastik", "Magnet menarik objek kayu"], "Hanya objek besi yang ditarik oleh magnet.", true],
    ["Objek manakah yang akan ditarik oleh magnet jika diuji?", "Skru besi", ["Gelang getah", "Kertas", "Botol kaca"], "Skru besi diperbuat daripada besi, jadi ia ditarik oleh magnet.", true],
  ]],
  ["Larutan Gula", "🥄", "Priya memasukkan satu sudu gula ke dalam dua gelas air. Gelas X berisi air panas dan gelas Y berisi air sejuk. Priya mengacau kedua-dua gelas dengan cara yang sama. Gula di dalam gelas X larut lebih cepat.", [
    ["Apakah yang diubah dalam penyiasatan ini?", "Suhu air", ["Jumlah gula", "Cara mengacau", "Saiz gelas"], "Hanya suhu air yang berbeza (pemboleh ubah dimanipulasikan)."],
    ["Apakah yang ditetapkan dalam penyiasatan ini?", "Jumlah gula", ["Suhu air", "Masa gula larut", "Jenis air"], "Kedua-dua gelas diberi satu sudu gula (pemboleh ubah dimalarkan)."],
    ["Apakah hubungan yang ditunjukkan?", "Semakin tinggi suhu air, semakin cepat gula larut", ["Semakin rendah suhu air, semakin cepat gula larut", "Suhu air tidak mempengaruhi gula", "Gula tidak larut dalam air"], "Gula larut lebih cepat dalam air panas.", true],
    ["Di dalam gelas manakah gula larut lebih cepat?", "Gelas X", ["Gelas Y", "Sama cepat", "Tidak larut"], "\"Gula di dalam gelas X larut lebih cepat.\""],
  ]],
  ["Bayang-bayang", "🔦", "Wei Jie menyuluh lampu suluh ke arah sebuah anak patung di hadapan dinding. Bayang-bayang anak patung terbentuk pada dinding. Apabila lampu suluh didekatkan kepada anak patung, bayang-bayang menjadi lebih besar. Apabila lampu suluh dijauhkan, bayang-bayang menjadi lebih kecil.", [
    ["Bagaimanakah bayang-bayang terbentuk?", "Anak patung menghalang cahaya", ["Cahaya menembusi anak patung", "Dinding memancarkan cahaya", "Anak patung mengeluarkan cahaya"], "Bayang-bayang terbentuk apabila objek legap menghalang cahaya."],
    ["Apakah yang berlaku apabila lampu suluh didekatkan kepada anak patung?", "Bayang-bayang menjadi lebih besar", ["Bayang-bayang menjadi lebih kecil", "Bayang-bayang hilang", "Bayang-bayang tidak berubah"], "\"…bayang-bayang menjadi lebih besar.\""],
    ["Apakah yang diubah dalam penyiasatan ini?", "Jarak lampu suluh dari anak patung", ["Saiz anak patung", "Warna dinding", "Jenis lampu suluh"], "Wei Jie mendekatkan dan menjauhkan lampu suluh (pemboleh ubah dimanipulasikan)."],
    ["Apakah inferens yang sesuai?", "Semakin dekat sumber cahaya dengan objek, semakin besar bayang-bayang", ["Semakin jauh sumber cahaya, semakin besar bayang-bayang", "Saiz bayang-bayang tidak berubah", "Bayang-bayang hanya terbentuk pada waktu malam"], "Lampu yang dekat menghasilkan bayang-bayang yang besar.", true],
  ]],
];
const CYCLE_BOX = [["katak", ["Telur", "Berudu", "Katak muda", "Katak dewasa"]], ["rama-rama", ["Telur", "Ulat", "Pupa", "Rama-rama"]], ["ayam", ["Telur", "Anak ayam", "Ayam muda", "Ayam dewasa"]], ["nyamuk", ["Telur", "Jentik-jentik", "Pupa", "Nyamuk dewasa"]]];

function sn(year, B, r, g) {
  const S = (t) => `Sains Tahun ${year} · ${t}`;
  if (year <= 3) g.push(() => story(B, r, SN_CERITA, "Haiwan", "Cerita bergambar", S("Memahami fenomena sains dalam kehidupan harian")));
  else g.push(() => story(B, r, SN_SIASAT, "Kemahiran Saintifik", "Petikan penyiasatan", S("Kemahiran proses sains: penyiasatan"), 2));
  if (year >= 2) g.push(() => {
    const [who, stages] = pick(r, CYCLE_BOX), gap = int(r, 0, 3), shown = stages.map((x, k) => (k === gap ? "?" : x)), ans = stages[gap];
    if (!once(B, `#cyc|${who}|${gap}`)) return;
    const wrong = distinct(r, CYCLE_BOX.filter(([w]) => w !== who).flatMap(([, s]) => s).filter((x) => !stages.includes(x)), 3);
    B.mcq("Haiwan", "Kitaran hidup dalam kotak", 1, `Lihat kotak kitaran hidup ${who}. Apakah peringkat dalam kotak kosong?`, ans, wrong, `Kitaran hidup ${who}: ${stages.join(" → ")}.`, { visual: { k: "seq", items: shown }, format: "image_mcq", std: S("Kitaran hidup haiwan") });
  });
}

// ============================================================ SEJARAH
const SJ_CERITA = [ // Year 1–3 (Kenali Malaysia)
  ["Hari Kebangsaan", "🇲🇾", "Pada 31 Ogos, Daniel dan keluarga menonton perarakan Hari Kebangsaan. Daniel memegang Jalur Gemilang. Mereka menyanyikan lagu Negaraku dengan bersemangat. Daniel bangga menjadi rakyat Malaysia.", [
    ["Bilakah Hari Kebangsaan disambut?", "31 Ogos", ["16 September", "1 Januari", "1 Mei"], "Hari Kebangsaan disambut pada 31 Ogos setiap tahun."],
    ["Apakah yang dipegang oleh Daniel?", "Jalur Gemilang", ["Belon", "Payung", "Layang-layang"], "\"Daniel memegang Jalur Gemilang.\""],
    ["Apakah lagu yang mereka nyanyikan?", "Negaraku", ["Rasa Sayang", "Selamat Hari Jadi", "Bangau Oh Bangau"], "\"Mereka menyanyikan lagu Negaraku…\""],
    ["Bagaimanakah perasaan Daniel?", "Bangga", ["Sedih", "Takut", "Marah"], "\"Daniel bangga menjadi rakyat Malaysia.\"", true],
  ]],
  ["Rumah Terbuka", "🏡", "Pada Hari Raya Aidilfitri, keluarga Aisyah mengadakan rumah terbuka. Jiran-jiran Aisyah, Mei Ling dan Kumar, datang berkunjung. Mereka menikmati ketupat dan rendang bersama-sama. Semua orang gembira.", [
    ["Apakah perayaan dalam cerita ini?", "Hari Raya Aidilfitri", ["Tahun Baharu Cina", "Deepavali", "Krismas"], "\"Pada Hari Raya Aidilfitri, keluarga Aisyah mengadakan rumah terbuka.\""],
    ["Siapakah yang datang berkunjung?", "Jiran-jiran Aisyah", ["Guru besar", "Polis", "Doktor"], "\"Jiran-jiran Aisyah, Mei Ling dan Kumar, datang berkunjung.\""],
    ["Apakah makanan yang dinikmati?", "Ketupat dan rendang", ["Kuih bulan dan limau mandarin", "Muruku dan tosai", "Roti dan mentega"], "\"Mereka menikmati ketupat dan rendang…\""],
    ["Apakah amalan baik yang ditunjukkan dalam cerita ini?", "Hidup bersatu padu walaupun berbeza kaum", ["Bergaduh dengan jiran", "Tidak mempedulikan orang lain", "Makan seorang diri"], "Rakan berbilang kaum meraikan perayaan bersama-sama: itulah perpaduan.", true],
  ]],
  ["Bunga Kebangsaan", "🌺", "Di halaman sekolah Siti, ada pokok bunga raya. Bunga raya berwarna merah dan kelopaknya lima. Guru memberitahu bahawa bunga raya ialah bunga kebangsaan Malaysia. Siti melukis bunga raya dalam buku lukisannya.", [
    ["Apakah bunga kebangsaan Malaysia?", "Bunga raya", ["Bunga ros", "Bunga orkid", "Bunga melur"], "\"…bunga raya ialah bunga kebangsaan Malaysia.\""],
    ["Berapakah bilangan kelopak bunga raya dalam cerita ini?", "Lima", ["Tiga", "Empat", "Enam"], "\"…kelopaknya lima.\""],
    ["Apakah warna bunga raya dalam cerita ini?", "Merah", ["Kuning", "Putih", "Ungu"], "\"Bunga raya berwarna merah…\""],
    ["Di manakah pokok bunga raya itu?", "Di halaman sekolah", ["Di tepi pantai", "Di dalam kelas", "Di atas bukit"], "\"Di halaman sekolah Siti, ada pokok bunga raya.\""],
  ]],
  ["Ibu Negara", "🏙️", "Ravi melawat Kuala Lumpur bersama keluarganya. Kuala Lumpur ialah ibu negara Malaysia. Ravi melihat Menara Berkembar Petronas yang sangat tinggi. Mereka juga melawat Dataran Merdeka.", [
    ["Apakah ibu negara Malaysia?", "Kuala Lumpur", ["Putrajaya", "Johor Bahru", "Kuching"], "\"Kuala Lumpur ialah ibu negara Malaysia.\""],
    ["Bangunan apakah yang dilihat oleh Ravi?", "Menara Berkembar Petronas", ["Menara Condong", "Istana Kenangan", "Masjid Kristal"], "\"Ravi melihat Menara Berkembar Petronas…\""],
    ["Siapakah yang pergi bersama Ravi?", "Keluarganya", ["Gurunya", "Rakan sekelasnya", "Jirannya"], "\"Ravi melawat Kuala Lumpur bersama keluarganya.\""],
    ["Tempat manakah lagi yang dilawati mereka?", "Dataran Merdeka", ["Gunung Kinabalu", "Pulau Langkawi", "Tasik Kenyir"], "\"Mereka juga melawat Dataran Merdeka.\""],
  ]],
];
const SJ_PETIKAN = [ // Year 4–6
  ["Jalur Gemilang", "🇲🇾", "Bendera Malaysia dinamakan Jalur Gemilang pada 31 Ogos 1997. Bendera ini mempunyai 14 jalur merah dan putih yang sama lebar. Jalur-jalur itu melambangkan taraf yang sama bagi 13 buah negeri dan Kerajaan Persekutuan. Warna kuning pada bulan dan bintang ialah warna diraja, manakala warna biru melambangkan perpaduan rakyat.", [
    ["Bilakah bendera Malaysia dinamakan Jalur Gemilang?", "31 Ogos 1997", ["31 Ogos 1957", "16 September 1963", "31 Ogos 1970"], "Petikan menyebut nama Jalur Gemilang diberi pada 31 Ogos 1997."],
    ["Berapakah bilangan jalur pada Jalur Gemilang?", "14", ["13", "11", "15"], "\"…14 jalur merah dan putih…\""],
    ["Apakah yang dilambangkan oleh warna biru?", "Perpaduan rakyat", ["Warna diraja", "Keberanian", "Kesucian"], "\"…warna biru melambangkan perpaduan rakyat.\""],
    ["Mengapakah jalur-jalur itu sama lebar?", "Kerana semua negeri dan Kerajaan Persekutuan sama taraf", ["Kerana mudah dijahit", "Kerana warna merah lebih cantik", "Kerana bendera mesti kecil"], "Jalur yang sama lebar melambangkan taraf yang sama.", true],
  ]],
  ["Rukun Negara", "📜", "Rukun Negara diisytiharkan pada 31 Ogos 1970. Rukun Negara diwujudkan untuk menyatupadukan rakyat Malaysia yang berbilang kaum. Prinsip pertama Rukun Negara ialah Kepercayaan kepada Tuhan. Prinsip terakhir ialah Kesopanan dan Kesusilaan.", [
    ["Bilakah Rukun Negara diisytiharkan?", "31 Ogos 1970", ["31 Ogos 1957", "16 September 1963", "31 Ogos 1997"], "\"Rukun Negara diisytiharkan pada 31 Ogos 1970.\""],
    ["Apakah prinsip pertama Rukun Negara?", "Kepercayaan kepada Tuhan", ["Kesetiaan kepada Raja dan Negara", "Keluhuran Perlembagaan", "Kesopanan dan Kesusilaan"], "\"Prinsip pertama Rukun Negara ialah Kepercayaan kepada Tuhan.\""],
    ["Apakah tujuan Rukun Negara diwujudkan?", "Untuk menyatupadukan rakyat", ["Untuk menambah cuti umum", "Untuk membina bangunan", "Untuk menukar bendera"], "\"…untuk menyatupadukan rakyat Malaysia yang berbilang kaum.\""],
    ["Apakah contoh amalan prinsip Kesopanan dan Kesusilaan?", "Bercakap dengan sopan kepada orang tua", ["Melanggar lampu isyarat", "Menconteng dinding sekolah", "Meninggikan suara kepada guru"], "Bersopan santun ialah amalan Kesopanan dan Kesusilaan.", true],
  ]],
  ["Lembah Lenggong", "🦴", "Lembah Lenggong terletak di Perak. Di sini, ahli arkeologi menemui rangka manusia yang dikenali sebagai Perak Man. Rangka itu berusia kira-kira 11 000 tahun. Pada tahun 2012, Lembah Lenggong diiktiraf sebagai Tapak Warisan Dunia oleh UNESCO.", [
    ["Di negeri manakah Lembah Lenggong?", "Perak", ["Sarawak", "Kedah", "Pahang"], "\"Lembah Lenggong terletak di Perak.\""],
    ["Apakah nama rangka manusia yang ditemui?", "Perak Man", ["Lenggong Man", "Niah Man", "Bujang Man"], "\"…rangka manusia yang dikenali sebagai Perak Man.\""],
    ["Berapakah usia rangka itu?", "Kira-kira 11 000 tahun", ["Kira-kira 1 100 tahun", "Kira-kira 110 tahun", "Kira-kira 40 000 tahun"], "\"Rangka itu berusia kira-kira 11 000 tahun.\""],
    ["Mengapakah tapak ini penting kepada negara?", "Ia bukti kehidupan manusia prasejarah di negara kita", ["Ia pusat membeli-belah", "Ia tempat bermain bola", "Ia lapangan terbang lama"], "Penemuan di Lembah Lenggong membuktikan manusia sudah lama tinggal di negara kita.", true],
  ]],
  ["Gua Niah", "🕳️", "Gua Niah terletak di Sarawak. Di gua ini, ditemui tengkorak manusia yang berusia kira-kira 40 000 tahun. Ahli arkeologi juga menemui alat batu dan lukisan di dinding gua. Penemuan ini menunjukkan manusia prasejarah pernah tinggal di gua itu.", [
    ["Di negeri manakah Gua Niah?", "Sarawak", ["Sabah", "Perak", "Kelantan"], "\"Gua Niah terletak di Sarawak.\""],
    ["Berapakah usia tengkorak yang ditemui di Gua Niah?", "Kira-kira 40 000 tahun", ["Kira-kira 11 000 tahun", "Kira-kira 4 000 tahun", "Kira-kira 400 tahun"], "\"…tengkorak manusia yang berusia kira-kira 40 000 tahun.\""],
    ["Apakah yang ditemui selain tengkorak?", "Alat batu dan lukisan gua", ["Duit syiling emas", "Kereta lama", "Buku cerita"], "\"…alat batu dan lukisan di dinding gua.\""],
    ["Apakah kesimpulan daripada penemuan ini?", "Manusia prasejarah pernah tinggal di gua itu", ["Gua itu dibina oleh British", "Gua itu baharu ditemui tahun lalu", "Tiada manusia pernah ke gua itu"], "Tengkorak dan alat batu menjadi bukti kehidupan prasejarah.", true],
  ]],
];

function sj(year, B, r, g) {
  const S = (t) => `Sejarah Tahun ${year} · ${t}`;
  if (year <= 3) g.push(() => story(B, r, SJ_CERITA, "Kenali Malaysia (Pengayaan)", "Cerita bergambar", S("Mengenali Malaysia melalui cerita")));
  else g.push(() => {
    const list = SJ_PETIKAN.filter((p) => (["Lembah Lenggong", "Gua Niah"].includes(p[0]) ? year === 4 : year >= 5));
    story(B, r, list, ["Lembah Lenggong", "Gua Niah"].includes(list[0][0]) ? "Zaman Prasejarah" : "Lambang Negara", "Petikan sejarah", S("Memahami sumber sejarah"), 2);
  });
}

// ============================================================ PENDIDIKAN ISLAM
const PI_CERITA = [
  ["Pagi Amin", "🌅", "Amin bangun awal pada pagi itu. Dia membaca doa bangun tidur. Kemudian, Amin mengambil wuduk dan menunaikan solat Subuh bersama ayah. Selepas solat, Amin bersalam dengan ibu dan ayah.", [
    ["Apakah yang dibaca oleh Amin selepas bangun tidur?", "Doa bangun tidur", ["Doa makan", "Doa masuk tandas", "Doa naik kenderaan"], "\"Dia membaca doa bangun tidur.\"", false, "Akhlak"],
    ["Apakah yang dilakukan oleh Amin sebelum solat?", "Mengambil wuduk", ["Bersarapan", "Menonton televisyen", "Bermain bola"], "\"…Amin mengambil wuduk dan menunaikan solat Subuh…\"", false, "Ibadah"],
    ["Solat apakah yang ditunaikan oleh Amin?", "Subuh", ["Zohor", "Asar", "Isyak"], "\"…menunaikan solat Subuh bersama ayah.\"", false, "Ibadah"],
    ["Apakah sifat terpuji Amin?", "Menghormati ibu bapa", ["Malas", "Lewat bangun", "Suka melawan"], "Amin bersalam dengan ibu dan ayah selepas solat.", true, "Akhlak"],
  ]],
  ["Adab Makan", "🍚", "Aisyah makan bersama keluarganya. Sebelum makan, dia membasuh tangan dan membaca Bismillah. Aisyah makan dengan tangan kanan. Selepas makan, Aisyah mengucapkan Alhamdulillah dan membantu ibu mengemas meja.", [
    ["Apakah yang dibaca oleh Aisyah sebelum makan?", "Bismillah", ["Alhamdulillah", "Subhanallah", "Astaghfirullah"], "\"…membaca Bismillah.\"", false, "Akhlak"],
    ["Aisyah makan dengan tangan apa?", "Tangan kanan", ["Tangan kiri", "Kedua-dua tangan", "Sudu sahaja"], "\"Aisyah makan dengan tangan kanan.\"", false, "Akhlak"],
    ["Apakah yang diucapkan oleh Aisyah selepas makan?", "Alhamdulillah", ["Bismillah", "Insya-Allah", "Assalamualaikum"], "\"Selepas makan, Aisyah mengucapkan Alhamdulillah…\"", false, "Akhlak"],
    ["Apakah amalan baik lain yang dilakukan oleh Aisyah?", "Membantu ibu mengemas meja", ["Meninggalkan pinggan kotor", "Bermain telefon semasa makan", "Membazir makanan"], "Aisyah membantu ibu selepas makan.", true, "Akhlak"],
  ]],
  ["Ke Masjid", "🕌", "Pada hari Jumaat, Hafiz pergi ke masjid bersama ayah. Mereka memakai pakaian yang bersih dan kemas. Hafiz masuk ke masjid dengan kaki kanan. Di dalam masjid, Hafiz duduk dengan senyap dan mendengar khutbah.", [
    ["Bilakah Hafiz pergi ke masjid?", "Pada hari Jumaat", ["Pada hari Isnin", "Pada hari Sabtu", "Pada hari Ahad"], "\"Pada hari Jumaat, Hafiz pergi ke masjid bersama ayah.\"", false, "Ibadah"],
    ["Hafiz masuk ke masjid dengan kaki apa?", "Kaki kanan", ["Kaki kiri", "Kedua-dua kaki", "Sambil berlari"], "\"Hafiz masuk ke masjid dengan kaki kanan.\"", false, "Akhlak"],
    ["Apakah yang didengar oleh Hafiz di dalam masjid?", "Khutbah", ["Lagu", "Cerita kartun", "Berita radio"], "\"…mendengar khutbah.\"", false, "Ibadah"],
    ["Mengapakah Hafiz duduk dengan senyap di dalam masjid?", "Untuk menghormati masjid dan orang yang beribadah", ["Kerana dia mengantuk", "Kerana dia marah", "Kerana dia takut"], "Kita menjaga adab di masjid supaya tidak mengganggu orang beribadah.", true, "Akhlak"],
  ]],
  ["Bulan Ramadan", "🌙", "Pada bulan Ramadan, umat Islam berpuasa. Nurul bangun awal untuk bersahur bersama keluarga. Pada waktu petang, Nurul membantu ibu menyediakan juadah berbuka. Apabila azan Maghrib berkumandang, mereka berbuka puasa.", [
    ["Pada bulan apakah umat Islam berpuasa?", "Ramadan", ["Syawal", "Rejab", "Muharam"], "\"Pada bulan Ramadan, umat Islam berpuasa.\"", false, "Ibadah"],
    ["Apakah nama makan pada awal pagi sebelum berpuasa?", "Sahur", ["Berbuka", "Moreh", "Kenduri"], "\"Nurul bangun awal untuk bersahur…\"", false, "Ibadah"],
    ["Bilakah mereka berbuka puasa?", "Apabila azan Maghrib berkumandang", ["Apabila azan Subuh berkumandang", "Pada waktu tengah hari", "Selepas solat Isyak"], "\"Apabila azan Maghrib berkumandang, mereka berbuka puasa.\"", false, "Ibadah"],
    ["Apakah sifat terpuji Nurul?", "Rajin membantu ibu", ["Malas bangun sahur", "Suka membazir", "Tidak mendengar kata"], "Nurul membantu ibu menyediakan juadah berbuka.", true, "Akhlak"],
  ]],
];

function pi(year, B, r, g) {
  const S = (t) => `Pendidikan Islam Tahun ${year} · ${t}`;
  if (year <= 3) g.push(() => story(B, r, PI_CERITA, "Akhlak", "Cerita bergambar", S("Mengamalkan adab dan ibadah dalam kehidupan")));
  g.push(() => boxes(B, r, SOLAT, { topic: "Ibadah", sub: "Waktu solat dalam kotak", ask: "Lihat kotak waktu solat fardu di bawah. Apakah waktu solat dalam kotak kosong?", std: S("Waktu solat fardu"), wrap: false, explain: (row) => `Tertib waktu solat fardu: ${row.join(", ")}.` }));
  if (year >= 2) g.push(() => boxes(B, r, BULAN_H, { topic: "Sirah", sub: "Bulan Islam dalam kotak", ask: "Lihat kotak bulan Islam di bawah. Apakah bulan dalam kotak kosong?", std: S("Bulan-bulan dalam kalendar Islam"), explain: (row) => `Tertib bulan Islam: ${row.join(", ")}.` }));
}

// ============================================================ PENDIDIKAN MORAL
const PM_CERITA = [
  ["Dompet di Kantin", "👛", "Semasa rehat, Kumar terjumpa sebuah dompet di bawah meja kantin. Di dalam dompet itu ada wang dan kad pengenalan seorang guru. Kumar segera menyerahkan dompet itu kepada guru bertugas. Guru itu berterima kasih kepada Kumar.", [
    ["Di manakah Kumar terjumpa dompet itu?", "Di bawah meja kantin", ["Di dalam kelas", "Di padang", "Di perpustakaan"], "\"…terjumpa sebuah dompet di bawah meja kantin.\"", false, "Sekolah"],
    ["Apakah yang dilakukan oleh Kumar?", "Menyerahkan dompet kepada guru bertugas", ["Menyimpan dompet itu", "Membeli makanan dengan wang itu", "Membuang dompet itu"], "\"Kumar segera menyerahkan dompet itu kepada guru bertugas.\"", false, "Sekolah"],
    ["Apakah nilai yang ditunjukkan oleh Kumar?", "kejujuran", ["keberanian", "kesederhanaan", "patriotisme"], "Kumar memulangkan barang yang bukan miliknya: kejujuran.", true, "Nilai Murni"],
    ["Apakah yang dilakukan oleh guru itu?", "Berterima kasih kepada Kumar", ["Memarahi Kumar", "Mendenda Kumar", "Tidak berkata apa-apa"], "\"Guru itu berterima kasih kepada Kumar.\"", false, "Sekolah"],
  ]],
  ["Membantu Ibu", "🧹", "Pada hari Sabtu, ibu Sofia demam. Sofia menyapu lantai dan menyiram pokok bunga. Dia juga membancuh air teh untuk ibu. Ibu tersenyum dan memeluk Sofia.", [
    ["Mengapakah Sofia membuat kerja rumah?", "Kerana ibunya demam", ["Kerana dia mahu hadiah", "Kerana gurunya menyuruh", "Kerana dia bosan"], "\"…ibu Sofia demam.\"", false, "Keluarga"],
    ["Apakah yang dibancuh oleh Sofia untuk ibu?", "Air teh", ["Air kopi", "Susu coklat", "Jus oren"], "\"Dia juga membancuh air teh untuk ibu.\"", false, "Keluarga"],
    ["Apakah nilai yang ditunjukkan oleh Sofia?", "kasih sayang", ["keadilan", "keberanian", "patriotisme"], "Sofia menjaga ibunya yang sakit kerana sayang kepada ibu.", true, "Nilai Murni"],
    ["Bagaimanakah perasaan ibu?", "Gembira", ["Marah", "Kecewa", "Takut"], "Ibu tersenyum dan memeluk Sofia.", false, "Keluarga"],
  ]],
  ["Gotong-royong", "🧤", "Penduduk Taman Bahagia mengadakan gotong-royong pada hari Ahad. Ayah Wei Jie membersihkan longkang. Wei Jie dan kawan-kawannya mengutip sampah di taman permainan. Selepas itu, taman menjadi bersih dan cantik.", [
    ["Bilakah gotong-royong diadakan?", "Pada hari Ahad", ["Pada hari Isnin", "Pada hari Jumaat", "Pada hari Rabu"], "\"…mengadakan gotong-royong pada hari Ahad.\"", false, "Masyarakat"],
    ["Apakah yang dilakukan oleh Wei Jie dan kawan-kawannya?", "Mengutip sampah di taman permainan", ["Bermain bola", "Membersihkan longkang", "Mengecat rumah"], "\"Wei Jie dan kawan-kawannya mengutip sampah…\"", false, "Masyarakat"],
    ["Apakah nilai yang ditunjukkan oleh penduduk?", "kerjasama", ["kejujuran", "keberanian", "kesederhanaan"], "Penduduk bekerja bersama-sama membersihkan kawasan: kerjasama.", true, "Nilai Murni"],
    ["Apakah hasil gotong-royong itu?", "Taman menjadi bersih dan cantik", ["Taman menjadi kotor", "Taman ditutup", "Taman menjadi gelap"], "\"Selepas itu, taman menjadi bersih dan cantik.\"", false, "Masyarakat"],
  ]],
  ["Rakan Baharu", "🧒", "Seorang murid baharu bernama Arif masuk ke kelas Priya. Arif kelihatan malu dan duduk seorang diri. Priya mengajak Arif makan bersama semasa rehat. Priya juga memperkenalkan Arif kepada kawan-kawannya.", [
    ["Siapakah murid baharu itu?", "Arif", ["Priya", "Kumar", "Daniel"], "\"Seorang murid baharu bernama Arif…\"", false, "Sekolah"],
    ["Bagaimanakah keadaan Arif pada mulanya?", "Malu dan duduk seorang diri", ["Gembira dan bising", "Marah dan menangis", "Sakit dan pulang"], "\"Arif kelihatan malu dan duduk seorang diri.\"", false, "Sekolah"],
    ["Apakah nilai yang ditunjukkan oleh Priya?", "baik hati", ["keberanian", "kesederhanaan", "patriotisme"], "Priya mengambil berat dan membantu rakan baharu.", true, "Nilai Murni"],
    ["Apakah yang dilakukan oleh Priya semasa rehat?", "Mengajak Arif makan bersama", ["Bermain seorang diri", "Membaca buku", "Pergi ke perpustakaan"], "\"Priya mengajak Arif makan bersama semasa rehat.\"", false, "Sekolah"],
  ]],
  ["Menjaga Alam", "♻️", "Amir pergi berkelah di tepi sungai bersama keluarganya. Selepas makan, Amir mengumpulkan semua sampah ke dalam beg plastik. Dia membuang sampah itu ke dalam tong sampah. Sungai itu kekal bersih.", [
    ["Di manakah Amir berkelah?", "Di tepi sungai", ["Di tepi pantai", "Di atas bukit", "Di dalam hutan"], "\"Amir pergi berkelah di tepi sungai…\"", false, "Alam Sekitar dan Negara"],
    ["Apakah yang dilakukan oleh Amir selepas makan?", "Mengumpulkan sampah ke dalam beg plastik", ["Membuang sampah ke dalam sungai", "Meninggalkan sampah di situ", "Membakar sampah"], "\"…Amir mengumpulkan semua sampah ke dalam beg plastik.\"", false, "Alam Sekitar dan Negara"],
    ["Apakah nilai yang ditunjukkan oleh Amir?", "menghargai", ["keadilan", "keberanian", "toleransi"], "Amir menjaga kebersihan sungai: dia menghargai alam sekitar.", true, "Nilai Murni"],
    ["Apakah akibat perbuatan Amir?", "Sungai itu kekal bersih", ["Sungai menjadi kotor", "Ikan mati", "Sungai menjadi kering"], "\"Sungai itu kekal bersih.\"", false, "Alam Sekitar dan Negara"],
  ]],
];

function pm(year, B, r, g) {
  const S = (t) => `Pendidikan Moral Tahun ${year} · ${t}`;
  if (year <= 3) g.push(() => story(B, r, PM_CERITA, "Nilai Murni", "Cerita bergambar", S("Mengenal pasti nilai murni dalam cerita")));
}

const BUILD = { bm, mt, sn, sj, pi, pm };
/** Generators for one subject-year (an empty list when the subject has none). */
export function examGens(subject, year, B, r) {
  const g = [];
  BUILD[subject]?.(year, B, r, g);
  return g;
}
