// PENDIDIKAN ISLAM — KSSR Tahun 1–6. Only well-established facts (mazhab Syafie, as taught in Malaysian schools).
import { int, pick, distinct, facts, run } from "./lib.mjs";

const ORD = ["pertama", "kedua", "ketiga", "keempat", "kelima", "keenam"];
const RUKUN_ISLAM = ["Mengucap dua kalimah syahadah", "Mendirikan solat", "Berpuasa pada bulan Ramadan", "Menunaikan zakat", "Menunaikan haji bagi yang mampu"];
const RUKUN_IMAN = ["Beriman kepada Allah", "Beriman kepada malaikat", "Beriman kepada kitab-kitab", "Beriman kepada rasul-rasul", "Beriman kepada hari akhirat", "Beriman kepada qada dan qadar"];
const MALAIKAT = [["Jibril", "menyampaikan wahyu kepada para rasul"], ["Mikail", "menurunkan hujan dan membahagikan rezeki"], ["Israfil", "meniup sangkakala"], ["Izrail", "mencabut nyawa"], ["Raqib", "mencatat amalan baik"], ["Atid", "mencatat amalan buruk"], ["Malik", "menjaga pintu neraka"], ["Ridwan", "menjaga pintu syurga"], ["Munkar dan Nakir", "menyoal manusia di alam kubur"]];
export const KITAB = [["Taurat", "Nabi Musa a.s."], ["Zabur", "Nabi Daud a.s."], ["Injil", "Nabi Isa a.s."], ["Al-Quran", "Nabi Muhammad s.a.w."]];
const SOLAT = [["Subuh", "2"], ["Zohor", "4"], ["Asar", "4"], ["Maghrib", "3"], ["Isyak", "4"]];
const WUDUK = ["niat", "membasuh muka", "membasuh kedua-dua tangan hingga siku", "menyapu sebahagian kepala", "membasuh kedua-dua kaki hingga buku lali", "tertib"];
// surah | nombor | bilangan ayat | maksud nama
const SURAH = `Al-Fatihah|1|7|Pembukaan
An-Naba'|78|40|Berita Besar
An-Nazi'at|79|46|Malaikat yang Mencabut
'Abasa|80|42|Bermuka Masam
At-Takwir|81|29|Menggulung
Al-Infitar|82|19|Terbelah
Al-Mutaffifin|83|36|Orang-Orang yang Curang
Al-Insyiqaq|84|25|Terbelah
Al-Buruj|85|22|Gugusan Bintang
At-Tariq|86|17|Yang Datang pada Waktu Malam
Al-A'la|87|19|Yang Paling Tinggi
Al-Ghasyiyah|88|26|Hari Pembalasan
Al-Fajr|89|30|Fajar
Al-Balad|90|20|Negeri
Asy-Syams|91|15|Matahari
Al-Lail|92|21|Malam
Ad-Dhuha|93|11|Waktu Dhuha
Al-Insyirah|94|8|Melapangkan
At-Tin|95|8|Buah Tin
Al-'Alaq|96|19|Segumpal Darah
Al-Qadr|97|5|Kemuliaan
Al-Bayyinah|98|8|Bukti yang Nyata
Az-Zalzalah|99|8|Kegoncangan
Al-'Adiyat|100|11|Kuda Perang yang Berlari Kencang
Al-Qari'ah|101|11|Hari Kiamat
At-Takathur|102|8|Bermegah-megah
Al-'Asr|103|3|Masa
Al-Humazah|104|9|Pengumpat
Al-Fil|105|5|Gajah
Quraisy|106|4|Kaum Quraisy
Al-Ma'un|107|7|Barang-Barang yang Berguna
Al-Kauthar|108|3|Nikmat yang Banyak
Al-Kafirun|109|6|Orang-Orang Kafir
An-Nasr|110|3|Pertolongan
Al-Lahab|111|5|Gejolak Api
Al-Ikhlas|112|4|Memurnikan Keesaan Allah
Al-Falaq|113|5|Waktu Subuh
An-Nas|114|6|Manusia`.split("\n").map((l) => l.split("|"));
const NABI = ["Adam", "Idris", "Nuh", "Hud", "Saleh", "Ibrahim", "Lut", "Ismail", "Ishak", "Yaakub", "Yusuf", "Ayub", "Syuaib", "Musa", "Harun", "Zulkifli", "Daud", "Sulaiman", "Ilyas", "Ilyasa'", "Yunus", "Zakaria", "Yahya", "Isa", "Muhammad"];
const MUKJIZAT = [["Nabi Musa a.s.", "tongkat yang bertukar menjadi ular"], ["Nabi Ibrahim a.s.", "tidak terbakar ketika dicampak ke dalam api"], ["Nabi Sulaiman a.s.", "memahami bahasa haiwan"], ["Nabi Isa a.s.", "menyembuhkan orang buta dengan izin Allah"], ["Nabi Daud a.s.", "melembutkan besi dengan tangannya"], ["Nabi Saleh a.s.", "seekor unta yang keluar dari batu"], ["Nabi Muhammad s.a.w.", "Al-Quran"], ["Nabi Yusuf a.s.", "mentafsir mimpi"]];
const KISAH = [["Nabi Nuh a.s.", "membina bahtera sebelum banjir besar"], ["Nabi Yunus a.s.", "ditelan oleh ikan besar"], ["Nabi Ayub a.s.", "sangat sabar ketika diuji dengan penyakit"], ["Nabi Adam a.s.", "manusia pertama yang dicipta Allah"], ["Nabi Ibrahim a.s.", "membina Kaabah bersama anaknya"], ["Nabi Musa a.s.", "menerima kitab Taurat"]];
const SIRAH = [["Nama bapa Nabi Muhammad s.a.w. ialah", "Abdullah", ["Abu Talib", "Abdul Muttalib", "Abu Lahab"]], ["Nama ibu Nabi Muhammad s.a.w. ialah", "Aminah", ["Halimatus Saadiah", "Khadijah", "Fatimah"]], ["Nama datuk Nabi Muhammad s.a.w. ialah", "Abdul Muttalib", ["Abu Talib", "Abdullah", "Abu Bakar"]], ["Bapa saudara yang memelihara Nabi Muhammad s.a.w. ialah", "Abu Talib", ["Abu Lahab", "Abdul Muttalib", "Abbas"]], ["Ibu susuan Nabi Muhammad s.a.w. ialah", "Halimatus Saadiah", ["Aminah", "Khadijah", "Aisyah"]], ["Isteri pertama Nabi Muhammad s.a.w. ialah", "Khadijah", ["Aisyah", "Fatimah", "Hafsah"]], ["Nabi Muhammad s.a.w. dilahirkan di", "Mekah", ["Madinah", "Taif", "Baitulmaqdis"]], ["Nabi Muhammad s.a.w. dilahirkan pada Tahun", "Gajah", ["Kuda", "Unta", "Hijrah"]], ["Nabi Muhammad s.a.w. menerima wahyu pertama di", "Gua Hira'", ["Gua Thur", "Bukit Uhud", "Masjid Quba'"]], ["Nabi Muhammad s.a.w. menerima wahyu pertama ketika berumur", "40 tahun", ["25 tahun", "53 tahun", "63 tahun"]], ["Nabi Muhammad s.a.w. wafat ketika berumur", "63 tahun", ["40 tahun", "53 tahun", "70 tahun"]], ["Nabi Muhammad s.a.w. berhijrah dari Mekah ke", "Madinah", ["Taif", "Syam", "Habsyah"]], ["Masjid pertama yang dibina oleh Nabi Muhammad s.a.w. ialah Masjid", "Quba'", ["Nabawi", "Al-Aqsa", "Al-Haram"]], ["Sahabat yang menemani Nabi Muhammad s.a.w. ketika berhijrah ialah", "Abu Bakar As-Siddiq", ["Umar Al-Khattab", "Uthman bin Affan", "Ali bin Abi Talib"]], ["Nabi Muhammad s.a.w. digelar Al-Amin yang bermaksud", "yang dipercayai", ["yang pemurah", "yang berani", "yang kuat"]], ["Wahyu pertama yang diterima ialah Surah", "Al-'Alaq ayat 1 hingga 5", ["Al-Fatihah", "Al-Ikhlas", "Al-Baqarah"]]];
const KHULAFA = ["Abu Bakar As-Siddiq", "Umar Al-Khattab", "Uthman bin Affan", "Ali bin Abi Talib"];
const BULAN = ["Muharam", "Safar", "Rabiulawal", "Rabiulakhir", "Jamadilawal", "Jamadilakhir", "Rejab", "Syaaban", "Ramadan", "Syawal", "Zulkaedah", "Zulhijah"];
const BULAN_EVENT = [["Umat Islam berpuasa pada bulan", "Ramadan"], ["Hari Raya Aidilfitri disambut pada 1", "Syawal"], ["Hari Raya Aidiladha disambut pada 10", "Zulhijah"], ["Maal Hijrah disambut pada 1", "Muharam"], ["Maulidur Rasul disambut pada 12", "Rabiulawal"], ["Ibadah haji dilaksanakan pada bulan", "Zulhijah"], ["Peristiwa Israk dan Mikraj diperingati pada 27", "Rejab"], ["Nuzul Al-Quran diperingati pada 17", "Ramadan"]];
const HIJAIYAH = [["ا", "alif"], ["ب", "ba"], ["ت", "ta"], ["ث", "tsa"], ["ج", "jim"], ["ح", "ha (ح)"], ["خ", "kho"], ["د", "dal"], ["ذ", "zal"], ["ر", "ra"], ["ز", "zai"], ["س", "sin"], ["ش", "syin"], ["ص", "sod"], ["ض", "dhod"], ["ط", "to"], ["ظ", "zo"], ["ع", "ain"], ["غ", "ghain"], ["ف", "fa"], ["ق", "qaf"], ["ك", "kaf"], ["ل", "lam"], ["م", "mim"], ["ن", "nun"], ["و", "wau"], ["ي", "ya"]];
const JAWI = [["چ", "ca"], ["ڠ", "nga"], ["ڤ", "pa"], ["ݢ", "ga"], ["ڽ", "nya"], ["ۏ", "va"]];
// Letter names of the Jawi alphabet (ح and ه are both "ha", so they are left out).
const ABJAD = [["ا", "alif"], ["ب", "ba"], ["ت", "ta"], ["ث", "tsa"], ["ج", "jim"], ["خ", "kha"], ["د", "dal"], ["ذ", "zal"], ["ر", "ra"], ["ز", "zai"], ["س", "sin"], ["ش", "syin"], ["ص", "sod"], ["ض", "dod"], ["ط", "to"], ["ظ", "zo"], ["ع", "ain"], ["غ", "ghain"], ["ف", "fa"], ["ق", "qaf"], ["ك", "kaf"], ["ل", "lam"], ["م", "mim"], ["ن", "nun"], ["و", "wau"], ["ي", "ya"]];
export const ASMA = [["Ar-Rahman", "Yang Maha Pemurah"], ["Ar-Rahim", "Yang Maha Penyayang"], ["Al-Malik", "Yang Maha Merajai"], ["Al-Quddus", "Yang Maha Suci"], ["As-Salam", "Yang Maha Sejahtera"], ["Al-Khaliq", "Yang Maha Pencipta"], ["Ar-Razzaq", "Yang Maha Pemberi Rezeki"], ["Al-'Alim", "Yang Maha Mengetahui"], ["As-Sami'", "Yang Maha Mendengar"], ["Al-Basir", "Yang Maha Melihat"], ["Al-Ghafur", "Yang Maha Pengampun"], ["Al-Hakim", "Yang Maha Bijaksana"], ["Al-Wadud", "Yang Maha Mengasihi"], ["Al-Wahhab", "Yang Maha Pemberi"], ["Al-Latif", "Yang Maha Lemah Lembut"], ["Al-'Aziz", "Yang Maha Perkasa"], ["Al-Hayy", "Yang Maha Hidup"], ["Al-Ahad", "Yang Maha Esa"], ["As-Sabur", "Yang Maha Sabar"]];
const SIFAT20 = [["Wujud", "ada"], ["Qidam", "sedia (tiada permulaan)"], ["Baqa'", "kekal"], ["Mukhalafatuhu lil hawadith", "bersalahan dengan segala yang baharu"], ["Qiyamuhu binafsih", "berdiri dengan sendiri"], ["Wahdaniyah", "esa"], ["Qudrat", "berkuasa"], ["Iradat", "berkehendak"], ["Ilmu", "mengetahui"], ["Hayat", "hidup"], ["Sama'", "mendengar"], ["Basar", "melihat"], ["Kalam", "berkata-kata"]];
export const SIFAT_RASUL = [["Siddiq", "benar"], ["Amanah", "dipercayai"], ["Tabligh", "menyampaikan"], ["Fatanah", "bijaksana"]];
const HUKUM_DEF = [["wajib", "diberi pahala jika dilakukan dan berdosa jika ditinggalkan"], ["sunat", "diberi pahala jika dilakukan dan tidak berdosa jika ditinggalkan"], ["haram", "berdosa jika dilakukan dan diberi pahala jika ditinggalkan"], ["makruh", "diberi pahala jika ditinggalkan dan tidak berdosa jika dilakukan"], ["harus", "tidak diberi pahala dan tidak berdosa sama ada dilakukan atau ditinggalkan"]];
const HUKUM_EX = [["Mendirikan solat fardu lima waktu", "wajib"], ["Berpuasa pada bulan Ramadan", "wajib"], ["Mengeluarkan zakat fitrah", "wajib"], ["Menutup aurat", "wajib"], ["Mendirikan solat Dhuha", "sunat"], ["Berpuasa pada hari Isnin dan Khamis", "sunat"], ["Bersugi (menggosok gigi) sebelum solat", "sunat"], ["Mendirikan solat Tarawih", "sunat"], ["Mencuri", "haram"], ["Minum arak", "haram"], ["Memakan daging babi", "haram"], ["Mengumpat", "haram"], ["Derhaka kepada ibu bapa", "haram"], ["Makan nasi", "harus"], ["Memakai baju berwarna biru", "harus"], ["Bermain bola sepak pada waktu petang", "harus"]];
const NAJIS = [["Anjing dan babi", "najis mughallazah (berat)"], ["Air kencing bayi lelaki di bawah dua tahun yang hanya minum susu ibu", "najis mukhaffafah (ringan)"], ["Darah", "najis mutawassitah (pertengahan)"], ["Air kencing kanak-kanak yang sudah makan nasi", "najis mutawassitah (pertengahan)"], ["Nanah", "najis mutawassitah (pertengahan)"], ["Bangkai (selain manusia, ikan dan belalang)", "najis mutawassitah (pertengahan)"]];
const NAJIS_CUCI = [["najis mughallazah (berat)", "dibasuh tujuh kali, salah satunya dengan air bercampur tanah"], ["najis mukhaffafah (ringan)", "direnjis air ke tempat yang terkena najis"], ["najis mutawassitah (pertengahan)", "dibasuh dengan air hingga hilang warna, bau dan rasa"]];
const ZIKIR = [["Subhanallah", "Maha Suci Allah"], ["Alhamdulillah", "Segala puji bagi Allah"], ["Allahu Akbar", "Allah Maha Besar"], ["La ilaha illallah", "Tiada Tuhan melainkan Allah"], ["Astaghfirullah", "Aku memohon ampun kepada Allah"], ["Insya-Allah", "Jika Allah mengizinkan"], ["Bismillah", "Dengan nama Allah"], ["Masya-Allah", "Dengan kehendak Allah"]];
const ADAB = [["Sebelum makan, kita membaca", "Bismillah"], ["Selepas makan, kita mengucapkan", "Alhamdulillah"], ["Apabila bersin, kita mengucapkan", "Alhamdulillah"], ["Apabila berjanji, kita mengucapkan", "Insya-Allah"], ["Apabila melakukan kesalahan, kita mengucapkan", "Astaghfirullah"], ["Apabila melihat sesuatu yang menakjubkan, kita mengucapkan", "Masya-Allah"], ["Apabila bertemu rakan Muslim, kita memberi salam dengan ucapan", "Assalamualaikum"], ["Ucapan untuk menjawab salam ialah", "Waalaikumussalam"]];
const ADAB_TF = [["Kita makan dan minum menggunakan tangan kanan.", true], ["Kita masuk ke tandas dengan kaki kiri.", true], ["Kita masuk ke masjid dengan kaki kanan.", true], ["Kita keluar dari tandas dengan kaki kanan.", true], ["Kita masuk ke tandas dengan kaki kanan.", false], ["Kita boleh makan sambil berjalan.", false], ["Kita perlu menghormati guru dan ibu bapa.", true], ["Kita perlu memotong kuku untuk menjaga kebersihan.", true], ["Kita boleh bercakap kasar dengan ibu bapa.", false], ["Kita meminta izin sebelum mengambil barang orang lain.", true], ["Kita boleh berbual-bual ketika azan berkumandang.", false], ["Kita membaca doa sebelum tidur.", true]];
const ZAKAT_ASNAF = ["fakir", "miskin", "amil", "muallaf", "riqab", "gharimin", "fisabilillah", "ibnu sabil"];
const HAJI = [["Wukuf di Padang Arafah berlaku pada", "9 Zulhijah", ["10 Zulhijah", "1 Syawal", "27 Rejab"]], ["Tawaf ialah mengelilingi Kaabah sebanyak", "7 kali", ["3 kali", "5 kali", "10 kali"]], ["Sa'ie ialah berjalan berulang-alik antara Bukit Safa dan Bukit", "Marwah", ["Uhud", "Thur", "Arafah"]], ["Melontar jamrah dilakukan di", "Mina", ["Arafah", "Muzdalifah", "Madinah"]], ["Kaabah terletak di dalam", "Masjidil Haram", ["Masjid Nabawi", "Masjid Al-Aqsa", "Masjid Quba'"]], ["Kiblat umat Islam ialah", "Kaabah", ["Masjid Nabawi", "Masjid Al-Aqsa", "Bukit Uhud"]]];
const QURAN = [["Bilangan surah dalam Al-Quran ialah", "114", ["113", "30", "99"]], ["Bilangan juz dalam Al-Quran ialah", "30", ["114", "20", "40"]], ["Surah terpanjang dalam Al-Quran ialah", "Al-Baqarah", ["Al-Fatihah", "Yasin", "Al-Kauthar"]], ["Surah terpendek dalam Al-Quran ialah", "Al-Kauthar", ["Al-Baqarah", "An-Nas", "Al-Fatihah"]], ["Al-Quran diturunkan kepada Nabi Muhammad s.a.w. melalui malaikat", "Jibril", ["Mikail", "Israfil", "Izrail"]], ["Al-Quran mula diturunkan pada bulan", "Ramadan", ["Syawal", "Rejab", "Muharam"]], ["Surah yang dibaca dalam setiap rakaat solat ialah", "Al-Fatihah", ["Al-Ikhlas", "An-Nas", "Yasin"]], ["Surah yang juga dikenali sebagai Ummul Kitab ialah", "Al-Fatihah", ["Al-Baqarah", "Al-Ikhlas", "Yasin"]], ["Surah Al-Ikhlas menerangkan tentang", "keesaan Allah", ["kisah Nabi Musa", "hukum puasa", "hari kiamat"]], ["Surah Al-Fil menceritakan kisah tentera", "bergajah Abrahah", ["Firaun", "Rom", "Parsi"]], ["Surah Al-'Asr mengingatkan kita supaya menghargai", "masa", ["harta", "makanan", "pakaian"]]];

const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function build(year, B, r) {
  const gens = [];
  const g = (y0, y1, w, fn) => { if (year >= y0 && year <= y1) gens.push([w, fn]); };
  const list = (topic, sub, d, rows) => () => { const [q, a, w] = pick(r, rows), form = int(r, 0, 2); if (form < 2) B.mcq(topic, sub, d, `${q} ...`, a, w, `${q} ${a}.`); else { const x = r() < 0.5 ? a : pick(r, w); B.tf(topic, sub, d, `${q} ${x}.`, x === a, `${q} ${a}.`); } };
  const ordered = (topic, sub, d, arr, label) => () => { const i = int(r, 0, arr.length - 1), form = int(r, 0, 2); if (form === 0) B.mcq(topic, sub, d, `${label} yang ${ORD[i]} ialah ...`, arr[i], distinct(r, arr, 3, [arr[i]]), `${label} yang ${ORD[i]}: ${arr[i]}.`); else { const j = form === 1 ? i : int(r, 0, arr.length - 1); B.tf(topic, sub, d, `${label} yang ${ORD[i]} ialah ${arr[j][0].toLowerCase() + arr[j].slice(1)}.`, i === j, `${label} yang ${ORD[i]}: ${arr[i]}.`); } };

  // ----- Akidah -----
  g(1, 6, 3, ordered("Akidah", "Rukun Islam", 1, RUKUN_ISLAM, "Rukun Islam"));
  g(1, 6, 3, ordered("Akidah", "Rukun Iman", 1, RUKUN_IMAN, "Rukun Iman"));
  g(1, 2, 1, list("Akidah", "Rukun Islam dan Iman", 1, [["Bilangan Rukun Islam ialah", "5", ["4", "6", "7"]], ["Bilangan Rukun Iman ialah", "6", ["5", "4", "7"]], ["Tuhan yang wajib disembah ialah", "Allah", ["matahari", "bulan", "patung"]], ["Nabi dan rasul terakhir ialah Nabi", "Muhammad s.a.w.", ["Isa a.s.", "Musa a.s.", "Adam a.s."]], ["Kitab suci umat Islam ialah", "Al-Quran", ["Taurat", "Zabur", "Injil"]]]));
  g(2, 6, 3, facts(B, r, "Akidah", "Malaikat", 2, MALAIKAT, { q: (a) => `Apakah tugas malaikat ${a}?`, rq: (b) => `Malaikat manakah bertugas ${b}?`, st: (a, b) => `Tugas malaikat ${a} ialah ${b}.`, why: (a, b) => `Malaikat ${a} bertugas ${b}.` }));
  g(2, 6, 3, facts(B, r, "Akidah", "Kitab", 2, KITAB, { q: (a) => `Kitab ${a} diturunkan kepada ...`, rq: (b) => `Kitab manakah diturunkan kepada ${b}?`, st: (a, b) => `Kitab ${a} diturunkan kepada ${b}.`, why: (a, b) => `Kitab ${a} diturunkan kepada ${b}.` }));
  g(3, 6, 3, facts(B, r, "Akidah", "Asmaul Husna", 2, ASMA, { q: (a) => `Apakah maksud ${a}?`, rq: (b) => `Asmaul Husna manakah bermaksud "${b}"?`, st: (a, b) => `${a} bermaksud ${b}.`, why: (a, b) => `${a}: ${b}.` }));
  g(4, 6, 3, facts(B, r, "Akidah", "Sifat wajib bagi Allah", 3, SIFAT20, { q: (a) => `Sifat ${a} bagi Allah bermaksud ...`, rq: (b) => `Sifat wajib bagi Allah yang bermaksud "${b}" ialah ...`, st: (a, b) => `Sifat ${a} bermaksud Allah ${b}.`, why: (a, b) => `${a}: Allah ${b}.` }));
  g(4, 6, 2, facts(B, r, "Akidah", "Sifat wajib bagi rasul", 2, SIFAT_RASUL, { q: (a) => `Sifat ${a} bagi rasul bermaksud ...`, rq: (b) => `Sifat rasul yang bermaksud "${b}" ialah ...`, st: (a, b) => `Sifat ${a} bagi rasul bermaksud ${b}.`, why: (a, b) => `${a}: ${b}.` }));

  // ----- Ibadah -----
  g(1, 6, 3, facts(B, r, "Ibadah", "Solat fardu", 1, SOLAT, { q: (a) => `Berapakah bilangan rakaat solat ${a}?`, st: (a, b) => `Solat ${a} mempunyai ${b} rakaat.`, why: (a, b) => `Solat ${a}: ${b} rakaat.` }));
  g(1, 6, 1, list("Ibadah", "Solat fardu", 1, [["Bilangan solat fardu dalam sehari ialah", "5", ["3", "4", "6"]], ["Jumlah rakaat solat fardu dalam sehari ialah", "17", ["15", "20", "12"]], ["Solat Jumaat mempunyai", "2 rakaat", ["3 rakaat", "4 rakaat", "1 rakaat"]], ["Solat fardu yang dikerjakan selepas matahari terbenam ialah solat", "Maghrib", ["Subuh", "Zohor", "Asar"]], ["Solat fardu yang dikerjakan pada waktu fajar ialah solat", "Subuh", ["Isyak", "Zohor", "Maghrib"]], ["Seruan untuk memberitahu masuk waktu solat ialah", "azan", ["iqamah", "doa", "zikir"]], ["Sebelum mendirikan solat, kita wajib", "berwuduk", ["makan", "tidur", "bermain"]], ["Solat ditutup dengan", "salam", ["takbir", "rukuk", "sujud"]], ["Solat dimulakan dengan", "takbiratul ihram", ["salam", "sujud", "rukuk"]]]));
  g(1, 4, 3, () => { const i = int(r, 0, 5), form = int(r, 0, 2); if (form === 0) B.mcq("Ibadah", "Rukun wuduk", 1, `Rukun wuduk yang ${ORD[i]} ialah ...`, WUDUK[i], distinct(r, WUDUK, 3, [WUDUK[i]]), `Rukun wuduk yang ${ORD[i]}: ${WUDUK[i]}.`); else if (form === 1 && i < 5) B.mcq("Ibadah", "Rukun wuduk", 2, `Selepas ${WUDUK[i]}, kita ...`, WUDUK[i + 1], distinct(r, WUDUK.filter((_, k) => k !== i), 3, [WUDUK[i + 1]]), `Susunan rukun wuduk: ${WUDUK.join(", ")}.`); else { const j = int(r, 0, 5); B.tf("Ibadah", "Rukun wuduk", 1, `Rukun wuduk yang ${ORD[i]} ialah ${WUDUK[j]}.`, i === j, `Rukun wuduk yang ${ORD[i]}: ${WUDUK[i]}.`); } });
  g(2, 5, 2, () => { const [s, t] = pick(r, [["Tidur dengan nyenyak dalam keadaan berbaring membatalkan wuduk.", true], ["Keluar sesuatu dari qubul atau dubur membatalkan wuduk.", true], ["Hilang akal kerana pengsan membatalkan wuduk.", true], ["Minum air membatalkan wuduk.", false], ["Bercakap membatalkan wuduk.", false], ["Menyentuh kemaluan dengan tapak tangan membatalkan wuduk.", true], ["Makan roti membatalkan wuduk.", false], ["Membaca buku membatalkan wuduk.", false]]); B.tf("Ibadah", "Perkara membatalkan wuduk", 2, s, t, t ? "Perkara ini membatalkan wuduk." : "Perkara ini tidak membatalkan wuduk."); });
  g(3, 6, 2, facts(B, r, "Ibadah", "Najis", 2, NAJIS, { q: (a) => `${a} tergolong dalam ...`, st: (a, b) => `${a} tergolong dalam ${b}.`, why: (a, b) => `${a}: ${b}.` }));
  g(3, 6, 2, facts(B, r, "Ibadah", "Cara menyucikan najis", 2, NAJIS_CUCI, { q: (a) => `Bagaimanakah cara menyucikan ${a}?`, rq: (b) => `Najis manakah disucikan dengan cara ${b}?`, st: (a, b) => `Cara menyucikan ${a} ialah ${b}.`, why: (a, b) => `${cap(a)}: ${b}.` }));
  g(4, 6, 3, facts(B, r, "Ibadah", "Hukum", 2, HUKUM_EX, { q: (a) => `Apakah hukum "${a.toLowerCase()}"?`, st: (a, b) => `Hukum ${a.toLowerCase()} ialah ${b}.`, why: (a, b) => `${a}: ${b}.` }));
  g(4, 6, 2, facts(B, r, "Ibadah", "Hukum", 3, HUKUM_DEF, { q: (a) => `Apakah maksud hukum ${a}?`, rq: (b) => `Hukum manakah bermaksud ${b}?`, st: (a, b) => `Hukum ${a} bermaksud ${b}.`, why: (a, b) => `${cap(a)}: ${b}.` }));
  g(5, 6, 2, () => { const i = int(r, 0, 7), form = r() < 0.5; if (form) B.mcq("Ibadah", "Zakat", 2, `Antara berikut, yang manakah golongan asnaf yang layak menerima zakat?`, ZAKAT_ASNAF[i], distinct(r, ["peniaga kaya", "pelancong", "pemilik ladang besar", "pegawai bank", "ahli sukan"], 3), `Asnaf zakat: ${ZAKAT_ASNAF.join(", ")}.`); else B.tf("Ibadah", "Zakat", 2, `${cap(ZAKAT_ASNAF[i])} ialah salah satu asnaf yang layak menerima zakat.`, true, `Asnaf zakat ada 8: ${ZAKAT_ASNAF.join(", ")}.`); });
  g(4, 6, 1, list("Ibadah", "Zakat dan puasa", 2, [["Bilangan asnaf zakat ialah", "8", ["5", "6", "10"]], ["Zakat fitrah wajib ditunaikan sebelum solat", "Aidilfitri", ["Jumaat", "Subuh", "Aidiladha"]], ["Makan sebelum terbit fajar pada bulan Ramadan dipanggil", "sahur", ["iftar", "tarawih", "witir"]], ["Berbuka puasa disunatkan dengan memakan", "kurma", ["nasi", "roti", "kuih"]], ["Puasa wajib dilakukan pada bulan", "Ramadan", ["Syawal", "Muharam", "Rejab"]]]));
  g(5, 6, 2, list("Ibadah", "Haji", 2, HAJI));

  // ----- Al-Quran -----
  g(2, 6, 3, facts(B, r, "Al-Quran", "Surah dan nombor", 2, SURAH.filter((s) => year >= 4 || +s[1] >= 99 || s[1] === "1").map((s) => [s[0], s[1]]), { q: (a) => `Surah ${a} ialah surah yang ke- ... dalam Al-Quran.`, rq: (b) => `Surah yang ke-${b} dalam Al-Quran ialah ...`, st: (a, b) => `Surah ${a} ialah surah yang ke-${b} dalam Al-Quran.`, why: (a, b) => `Surah ${a} ialah surah ke-${b}.` }));
  g(1, 6, 3, facts(B, r, "Al-Quran", "Bilangan ayat", 2, SURAH.filter((s) => year >= 4 || +s[1] >= 103 || s[1] === "1").map((s) => [s[0], s[2]]), { q: (a) => `Berapakah bilangan ayat Surah ${a}?`, st: (a, b) => `Surah ${a} mempunyai ${b} ayat.`, why: (a, b) => `Surah ${a}: ${b} ayat.` }));
  g(2, 6, 3, facts(B, r, "Al-Quran", "Maksud nama surah", 2, SURAH.filter((s) => year >= 4 || +s[1] >= 99 || s[1] === "1").map((s) => [s[0], s[3]]), { q: (a) => `Apakah maksud nama Surah ${a}?`, rq: (b) => `Surah manakah bermaksud "${b}"?`, st: (a, b) => `Surah ${a} bermaksud "${b}".`, why: (a, b) => `${a}: ${b}.` }));
  g(1, 6, 2, list("Al-Quran", "Mengenal Al-Quran", 2, QURAN));
  g(1, 3, 3, facts(B, r, "Al-Quran", "Huruf hijaiyah", 1, HIJAIYAH, { q: (a) => `Apakah nama huruf hijaiyah ${a}?`, rq: (b) => `Huruf hijaiyah manakah bernama ${b}?`, st: (a, b) => `Huruf ${a} dibaca ${b}.`, why: (a, b) => `${a} = ${b}.` }));
  g(1, 2, 2, () => { const i = int(r, 0, HIJAIYAH.length - 2); B.mcq("Al-Quran", "Huruf hijaiyah", 2, `Huruf hijaiyah selepas ${HIJAIYAH[i][0]} (${HIJAIYAH[i][1]}) ialah ...`, HIJAIYAH[i + 1][0], distinct(r, HIJAIYAH.map((h) => h[0]), 3, [HIJAIYAH[i + 1][0], HIJAIYAH[i][0]]), `${HIJAIYAH[i][1]} → ${HIJAIYAH[i + 1][1]}.`); });

  // ----- Sirah -----
  g(1, 6, 4, list("Sirah", "Nabi Muhammad s.a.w.", 2, SIRAH));
  g(2, 6, 3, facts(B, r, "Sirah", "Mukjizat para nabi", 2, MUKJIZAT, { q: (a) => `Antara mukjizat ${a} ialah ...`, rq: (b) => `Nabi manakah dikurniakan mukjizat "${b}"?`, st: (a, b) => `Antara mukjizat ${a} ialah ${b}.`, why: (a, b) => `Mukjizat ${a}: ${b}.` }));
  g(1, 6, 2, facts(B, r, "Sirah", "Kisah para nabi", 2, KISAH, { q: (a) => `Apakah yang dikaitkan dengan ${a}?`, rq: (b) => `Nabi manakah ${b}?`, st: (a, b) => `${a} ${b}.`, why: (a, b) => `${a}: ${b}.` }));
  g(3, 6, 2, () => { const form = int(r, 0, 2), n = pick(r, NABI); if (form === 0) B.mcq("Sirah", "25 nabi dan rasul", 1, `Nabi pertama ialah Nabi ...`, "Adam", distinct(r, NABI.slice(1), 3), "Nabi Adam a.s. ialah nabi pertama."); else if (form === 1) B.tf("Sirah", "25 nabi dan rasul", 2, `Nabi ${n} ialah salah seorang daripada 25 nabi dan rasul yang wajib diketahui.`, true, `Nabi ${n} termasuk dalam 25 nabi dan rasul.`); else B.mcq("Sirah", "25 nabi dan rasul", 1, `Bilangan nabi dan rasul yang wajib diketahui ialah ...`, "25", ["20", "30", "114"], "Ada 25 nabi dan rasul yang wajib diketahui."); });
  g(4, 6, 2, () => { const i = int(r, 0, 3), form = int(r, 0, 1); if (form) B.mcq("Sirah", "Khulafa' Ar-Rasyidin", 2, `Khalifah Ar-Rasyidin yang ${ORD[i]} ialah ...`, KHULAFA[i], KHULAFA.filter((_, k) => k !== i), `Susunan: ${KHULAFA.join(", ")}.`); else { const j = int(r, 0, 3); B.tf("Sirah", "Khulafa' Ar-Rasyidin", 2, `Khalifah Ar-Rasyidin yang ${ORD[i]} ialah ${KHULAFA[j]}.`, i === j, `Susunan: ${KHULAFA.join(", ")}.`); } });
  g(2, 6, 2, () => { const i = int(r, 0, 11), form = int(r, 0, 2); if (form === 0 && i < 11) B.mcq("Sirah", "Bulan Islam", 2, `Bulan Islam selepas ${BULAN[i]} ialah ...`, BULAN[i + 1], distinct(r, BULAN, 3, [BULAN[i + 1], BULAN[i]]), `Susunan bulan Islam: ${BULAN.join(", ")}.`); else if (form === 1) B.mcq("Sirah", "Bulan Islam", 2, `Bulan Islam yang ke-${i + 1} ialah ...`, BULAN[i], distinct(r, BULAN, 3, [BULAN[i]]), `Bulan ke-${i + 1}: ${BULAN[i]}.`); else { const [q, m] = pick(r, BULAN_EVENT); B.mcq("Sirah", "Bulan Islam", 2, `${q} ...`, m, distinct(r, BULAN, 3, [m]), `${q} ${m}.`); } });

  // ----- Akhlak & adab -----
  g(1, 6, 3, facts(B, r, "Akhlak", "Zikir dan ucapan", 1, ZIKIR, { q: (a) => `Apakah maksud "${a}"?`, rq: (b) => `Ucapan manakah bermaksud "${b}"?`, st: (a, b) => `"${a}" bermaksud ${b}.`, why: (a, b) => `${a}: ${b}.` }));
  g(1, 6, 3, facts(B, r, "Akhlak", "Adab harian", 1, ADAB, { q: (a) => `${a} ...`, st: (a, b) => `${a} "${b}".`, why: (a, b) => `${a} ${b}.` }));
  g(1, 6, 3, () => { const [s, t] = pick(r, ADAB_TF); B.tf("Akhlak", "Adab harian", 1, s, t, t ? "Ini ialah adab yang dituntut dalam Islam." : "Perbuatan ini tidak menepati adab Islam."); });

  // ----- Jawi -----
  g(1, 4, 2, facts(B, r, "Jawi", "Abjad Jawi", 1, ABJAD, { q: (a) => `Apakah nama huruf Jawi ${a}?`, rq: (b) => `Huruf Jawi manakah bernama "${b}"?`, st: (a, b) => `Nama huruf Jawi ${a} ialah ${b}.`, why: (a, b) => `${a} = ${b}.` }));
  g(1, 4, 2, facts(B, r, "Jawi", "Huruf Jawi", 1, JAWI, { q: (a) => `Huruf Jawi ${a} dibaca ...`, rq: (b) => `Huruf Jawi manakah dibaca "${b}"?`, st: (a, b) => `Huruf Jawi ${a} dibaca ${b}.`, why: (a, b) => `${a} = ${b}.` }));

  run(B, gens);
}
