// PENDIDIKAN MORAL — KSSR Tahun 1–6. Nilai murni through everyday scenarios (each scenario is used
// at most three times per bank, once in each question form, with different names, so the bank is not filled with near-copies).
import { int, pick, distinct, run } from "./lib.mjs";
import { SCEN_MORE, ACT_MORE } from "./pm_more.mjs";

const NILAI = {
  "baik hati": "sikap mengambil berat dan membantu orang lain dengan ikhlas",
  "bertanggungjawab": "melaksanakan tugas dan kewajipan dengan sempurna",
  "berterima kasih": "menghargai pertolongan atau pemberian orang lain",
  "hemah tinggi": "bersopan santun dan berbudi bahasa ketika berinteraksi",
  "hormat": "menghargai dan memuliakan orang lain",
  "kasih sayang": "perasaan cinta dan sayang yang mendalam terhadap seseorang atau sesuatu",
  "keadilan": "bertindak adil dan saksama tanpa berat sebelah",
  "keberanian": "berani menghadapi cabaran dan mempertahankan kebenaran",
  "kejujuran": "bercakap benar dan bertindak ikhlas tanpa menipu",
  "kerajinan": "usaha yang berterusan dan bersungguh-sungguh dalam melakukan sesuatu",
  "kerjasama": "melakukan sesuatu secara bersama-sama untuk mencapai matlamat",
  "kesederhanaan": "bersikap tidak keterlaluan dalam pertuturan, perbuatan dan perbelanjaan",
  "toleransi": "sikap sanggup bertolak ansur dan menghormati perbezaan orang lain",
  "berdikari": "kebolehan melakukan sesuatu sendiri tanpa bergantung kepada orang lain",
  "menghargai": "menghargai masa, alam sekitar dan pemberian dengan sebaik-baiknya",
  "patriotisme": "perasaan cinta dan taat setia kepada negara",
};
const N = Object.keys(NILAI);
// Values that often overlap in one situation: never offered as the "wrong" value for each other.
const CLOSE = [["baik hati", "kasih sayang", "kerjasama", "berterima kasih"], ["hormat", "hemah tinggi", "toleransi"], ["bertanggungjawab", "kerajinan", "berdikari", "menghargai"], ["toleransi", "keadilan"], ["kejujuran", "keberanian"], ["kesederhanaan", "menghargai"], ["patriotisme", "hormat"], ["bertanggungjawab", "keberanian"], ["kasih sayang", "hormat", "bertanggungjawab"], ["hormat", "kejujuran"], ["berterima kasih", "hemah tinggi"], ["kerajinan", "baik hati", "kasih sayang"], ["hemah tinggi", "kesederhanaan"]];
export const far = (v) => N.filter((x) => x !== v && !CLOSE.some((g) => g.includes(v) && g.includes(x)));
const NAMES = ["Ali", "Mei Ling", "Kumar", "Siti", "Daniel", "Aina", "Arif", "Priya", "Wei Jie", "Nurul", "Hafiz", "Jessica", "Rajesh", "Farah", "Amir", "Li Ying"];
// context | nilai | situation ({n} = name)
const SCEN = `Diri Sendiri|berdikari|{n} memakai kasut sekolah sendiri tanpa bantuan ibu.
Diri Sendiri|berdikari|{n} mengemas katil sendiri setiap pagi.
Diri Sendiri|berdikari|{n} menyiapkan kerja rumah sendiri tanpa meminta bantuan orang lain.
Diri Sendiri|berdikari|{n} menyediakan buku sekolah sendiri mengikut jadual waktu.
Diri Sendiri|berdikari|{n} membasuh pinggan sendiri selepas makan.
Diri Sendiri|berdikari|{n} belajar menggosok baju sekolahnya sendiri.
Diri Sendiri|kerajinan|{n} mengulang kaji pelajaran setiap malam.
Diri Sendiri|kerajinan|{n} terus berlatih membaca walaupun masih merangkak-rangkak.
Diri Sendiri|kerajinan|{n} bangun awal untuk bersiap ke sekolah.
Diri Sendiri|kerajinan|{n} membuat latihan tambahan matematik setiap hari.
Diri Sendiri|kerajinan|{n} rajin membantu ibu menyapu sampah di halaman rumah.
Diri Sendiri|kesederhanaan|{n} mengambil makanan secukupnya semasa jamuan kelas.
Diri Sendiri|kesederhanaan|{n} berbelanja mengikut keperluan dan menyimpan baki wang saku.
Diri Sendiri|kesederhanaan|{n} tidak bercakap dengan kuat di dalam perpustakaan.
Diri Sendiri|kesederhanaan|{n} tidak berlebih-lebihan ketika meraikan kemenangan pasukannya.
Diri Sendiri|kesederhanaan|{n} memakai pakaian yang kemas dan sederhana ke majlis.
Diri Sendiri|kejujuran|{n} memulangkan dompet yang dijumpainya kepada guru.
Diri Sendiri|kejujuran|{n} mengaku kesalahannya kerana memecahkan pasu bunga.
Diri Sendiri|kejujuran|{n} memulangkan baki wang yang berlebihan kepada peniaga.
Diri Sendiri|kejujuran|{n} tidak meniru semasa ujian walaupun tiada guru di dalam kelas.
Diri Sendiri|kejujuran|{n} memberitahu guru bahawa markah ujiannya tersalah kira lebih.
Diri Sendiri|kejujuran|{n} menyerahkan telefon bimbit yang tercicir di kantin kepada pengawas.
Diri Sendiri|keberanian|{n} berani tampil ke hadapan untuk bercerita di dalam kelas.
Diri Sendiri|keberanian|{n} melaporkan kepada guru apabila melihat rakannya dibuli.
Diri Sendiri|keberanian|{n} berani bertanya kepada guru apabila tidak faham.
Diri Sendiri|keberanian|{n} menyertai pertandingan pidato walaupun berasa gementar.
Diri Sendiri|keberanian|{n} menegur rakannya yang mahu menconteng dinding sekolah.
Diri Sendiri|menghargai|{n} menutup paip air selepas menggunakannya.
Diri Sendiri|menghargai|{n} menyimpan hadiah pemberian neneknya dengan baik.
Diri Sendiri|menghargai|{n} menyiapkan tugasan mengikut masa yang ditetapkan.
Diri Sendiri|menghargai|{n} menutup lampu dan kipas apabila keluar dari kelas.
Diri Sendiri|menghargai|{n} menjaga buku teks pinjaman supaya tidak koyak.
Keluarga|kasih sayang|{n} memeluk adiknya yang sedang menangis.
Keluarga|kasih sayang|{n} menjaga ayahnya yang sedang demam.
Keluarga|kasih sayang|{n} membuat kad ucapan untuk ibunya pada Hari Ibu.
Keluarga|kasih sayang|{n} mengajar adiknya membaca dengan sabar.
Keluarga|kasih sayang|{n} memberi makan dan menjaga kucing peliharaannya dengan baik.
Keluarga|kasih sayang|{n} melawat datuk dan neneknya pada hujung minggu.
Keluarga|hormat|{n} bersalam dan mencium tangan ibu bapanya sebelum ke sekolah.
Keluarga|hormat|{n} meminta izin ibu sebelum pergi bermain di rumah kawan.
Keluarga|hormat|{n} mendengar nasihat datuknya dengan teliti.
Keluarga|hormat|{n} tidak menyampuk ketika ayahnya sedang bercakap.
Keluarga|hormat|{n} mendahulukan neneknya mengambil makanan.
Keluarga|bertanggungjawab|{n} memberi makan ikan peliharaan setiap hari seperti yang ditugaskan.
Keluarga|bertanggungjawab|{n} menjaga adiknya ketika ibu memasak.
Keluarga|bertanggungjawab|{n} menyiram pokok bunga di halaman rumah setiap petang.
Keluarga|bertanggungjawab|{n} menyusun kasut di rak selepas pulang dari sekolah.
Keluarga|bertanggungjawab|{n} membuang sampah ke dalam tong sampah seperti yang diminta ibu.
Keluarga|berterima kasih|{n} mengucapkan terima kasih kepada kakak yang membantunya menyiapkan kerja rumah.
Keluarga|berterima kasih|{n} berterima kasih kepada ibu kerana memasak makanan kegemarannya.
Keluarga|berterima kasih|{n} menghadiahkan lukisan kepada bapa saudara yang menghantarnya ke sekolah.
Keluarga|kerjasama|{n} dan adik-beradiknya bergotong-royong membersihkan rumah sebelum hari raya.
Keluarga|kerjasama|{n} membantu ayah mencuci kereta bersama-sama abangnya.
Keluarga|kerjasama|{n} dan keluarganya bersama-sama menyediakan juadah untuk majlis kenduri.
Keluarga|keadilan|{n} membahagikan kek sama banyak kepada adik-adiknya.
Keluarga|keadilan|{n} memberi giliran yang sama kepada adik-adiknya untuk bermain permainan video.
Keluarga|kasih sayang|{n} memeluk dan mengucapkan terima kasih kepada ibunya.
Keluarga|kasih sayang|{n} membuat kad ucapan sempena hari jadi ayahnya.
Keluarga|hormat|{n} meminta izin ibu bapa sebelum keluar bermain.
Keluarga|hormat|{n} bercakap dengan lembut kepada datuk dan neneknya.
Keluarga|bertanggungjawab|{n} mengemas tempat tidurnya sendiri setiap pagi.
Keluarga|bertanggungjawab|{n} menjaga adiknya ketika ibu sedang memasak.
Keluarga|kerjasama|{n} membantu ayah mencuci kereta pada hujung minggu.
Keluarga|berterima kasih|{n} mengucapkan terima kasih kepada ibu yang menyediakan sarapan.
Sekolah|hormat|{n} memberi salam kepada guru apabila bertemu di kantin.
Sekolah|hormat|{n} berdiri dan mengucapkan selamat pagi apabila guru masuk ke kelas.
Sekolah|hormat|{n} mendengar dengan teliti ketika guru sedang mengajar.
Sekolah|hormat|{n} meminta izin sebelum meminjam pemadam rakannya.
Sekolah|bertanggungjawab|{n} menjalankan tugas sebagai ketua kelas dengan baik.
Sekolah|bertanggungjawab|{n} membersihkan kelas mengikut jadual tugas.
Sekolah|bertanggungjawab|{n} menghantar buku latihan kepada guru tepat pada masanya.
Sekolah|bertanggungjawab|{n} memulangkan buku perpustakaan sebelum tarikh akhir.
Sekolah|bertanggungjawab|{n} sebagai pengawas memastikan murid beratur ketika membeli makanan.
Sekolah|kerjasama|{n} dan rakan-rakannya membuat folio berkumpulan bersama-sama.
Sekolah|kerjasama|{n} bersama rakan sekelas menghias kelas untuk pertandingan kelas ceria.
Sekolah|kerjasama|{n} membantu rakan-rakan mengangkat kerusi ke dewan untuk perhimpunan.
Sekolah|kerjasama|{n} bermain bola sepak dengan bekerjasama bersama ahli pasukannya.
Sekolah|baik hati|{n} meminjamkan pensel kepada rakan yang tertinggal pensel di rumah.
Sekolah|baik hati|{n} berkongsi bekal makanan dengan rakan yang tidak membawa wang saku.
Sekolah|baik hati|{n} membantu rakan yang jatuh di padang.
Sekolah|baik hati|{n} menemani murid baharu yang belum mempunyai kawan.
Sekolah|baik hati|{n} membantu rakan yang tidak faham cara menyelesaikan soalan matematik.
Sekolah|berterima kasih|{n} mengucapkan terima kasih kepada guru selepas tamat pelajaran.
Sekolah|berterima kasih|{n} menulis kad penghargaan untuk guru pada Hari Guru.
Sekolah|berterima kasih|{n} berterima kasih kepada pekerja kantin selepas menerima makanan.
Sekolah|berterima kasih|{n} berterima kasih kepada pengawal keselamatan yang membantunya melintas jalan.
Sekolah|hemah tinggi|{n} menggunakan perkataan "tolong" apabila meminta bantuan rakan.
Sekolah|hemah tinggi|{n} meminta maaf kerana terlanggar rakannya di koridor.
Sekolah|hemah tinggi|{n} bercakap dengan lemah lembut kepada guru.
Sekolah|hemah tinggi|{n} mengetuk pintu dan memberi salam sebelum masuk ke bilik guru.
Sekolah|hemah tinggi|{n} beratur dengan tertib dan tidak memotong barisan di kantin.
Sekolah|keadilan|{n} sebagai ketua kumpulan membahagikan tugas sama rata kepada semua ahli.
Sekolah|keadilan|{n} sebagai pengadil membuat keputusan yang betul walaupun kawannya kalah.
Sekolah|keadilan|{n} memberi peluang kepada semua rakan untuk memberi pendapat.
Sekolah|keadilan|{n} membahagikan alat tulis sumbangan sama banyak kepada setiap murid.
Sekolah|toleransi|{n} menerima pendapat rakannya walaupun berbeza dengan pendapatnya.
Sekolah|toleransi|{n} bersabar menunggu giliran untuk menggunakan komputer.
Sekolah|toleransi|{n} tidak marah apabila rakannya tidak sengaja menumpahkan air.
Kejiranan|baik hati|{n} membantu jirannya yang tua membawa barang dari kereta.
Kejiranan|baik hati|{n} membantu jiran mencari kucingnya yang hilang.
Kejiranan|baik hati|{n} membawa makanan untuk jirannya yang sedang sakit.
Kejiranan|toleransi|{n} menghormati jirannya yang berlainan agama ketika mereka beribadat.
Kejiranan|toleransi|{n} mengunjungi rumah terbuka jirannya yang menyambut Deepavali.
Kejiranan|toleransi|{n} tidak membunyikan radio dengan kuat pada waktu malam supaya jiran tidak terganggu.
Kejiranan|toleransi|{n} berkawan baik dengan jiran yang berlainan bangsa.
Kejiranan|kerjasama|{n} menyertai gotong-royong membersihkan taman permainan.
Kejiranan|kerjasama|{n} membantu jiran-jiran menyediakan khemah untuk majlis perkahwinan.
Kejiranan|kerjasama|{n} bersama penduduk taman membersihkan longkang yang tersumbat.
Kejiranan|hormat|{n} menegur dan memberi salam kepada jirannya setiap pagi.
Kejiranan|hormat|{n} meminta izin sebelum memetik buah rambutan di halaman rumah jiran.
Kejiranan|kasih sayang|{n} melawat jirannya yang tinggal seorang diri di rumah.
Masyarakat|baik hati|{n} memberikan tempat duduknya di dalam bas kepada seorang warga emas.
Masyarakat|baik hati|{n} membantu seorang buta melintas jalan.
Masyarakat|baik hati|{n} menderma sebahagian wang sakunya kepada mangsa banjir.
Masyarakat|baik hati|{n} mendermakan pakaian lama yang masih elok kepada rumah kebajikan.
Masyarakat|bertanggungjawab|{n} mematuhi peraturan lalu lintas ketika berbasikal.
Masyarakat|bertanggungjawab|{n} membuang sampah ke dalam tong sampah di tempat awam.
Masyarakat|bertanggungjawab|{n} menjaga kebersihan tandas awam selepas menggunakannya.
Masyarakat|bertanggungjawab|{n} tidak merosakkan kemudahan awam di taman permainan.
Masyarakat|hemah tinggi|{n} beratur dengan sabar di kaunter pembayaran pasar raya.
Masyarakat|hemah tinggi|{n} bertanya dengan sopan kepada orang awam apabila sesat.
Masyarakat|berterima kasih|{n} mengucapkan terima kasih kepada doktor yang merawatnya.
Masyarakat|berterima kasih|{n} berterima kasih kepada anggota bomba yang datang ke sekolah memberi taklimat.
Masyarakat|toleransi|{n} menghormati adat resam kaum lain ketika menghadiri majlis perkahwinan mereka.
Masyarakat|toleransi|{n} tidak mentertawakan orang yang bercakap dengan loghat berbeza.
Masyarakat|keadilan|{n} tidak memilih kasih ketika memilih ahli pasukan.
Masyarakat|keberanian|{n} segera memanggil orang dewasa apabila melihat kebakaran kecil.
Masyarakat|keberanian|{n} menelefon talian kecemasan 999 apabila melihat kemalangan.
Alam Sekitar|menghargai|{n} mengasingkan sampah mengikut jenis untuk dikitar semula.
Alam Sekitar|menghargai|{n} menggunakan semula botol air dan tidak membeli air botol plastik.
Alam Sekitar|menghargai|{n} menanam pokok di kawasan rumahnya.
Alam Sekitar|menghargai|{n} tidak memetik bunga di taman awam.
Alam Sekitar|menghargai|{n} membawa beg sendiri ketika membeli-belah.
Alam Sekitar|kasih sayang|{n} meletakkan bekas air untuk burung yang singgah di halaman rumahnya.
Alam Sekitar|kasih sayang|{n} membawa kucing yang cedera ke klinik haiwan.
Alam Sekitar|bertanggungjawab|{n} tidak membuang sampah ke dalam sungai ketika berkelah.
Alam Sekitar|bertanggungjawab|{n} memadamkan unggun api sebelum meninggalkan tapak perkhemahan.
Alam Sekitar|bertanggungjawab|{n} menutup paip air dengan rapat selepas menggunakannya.
Alam Sekitar|bertanggungjawab|{n} menutup lampu dan kipas apabila keluar dari bilik darjah.
Alam Sekitar|bertanggungjawab|{n} mengutip sampah yang bertaburan di tepi pantai.
Alam Sekitar|menghargai|{n} menyiram pokok bunga di sekolah setiap pagi.
Alam Sekitar|menghargai|{n} menggunakan kedua-dua belah kertas sebelum membuangnya.
Alam Sekitar|kasih sayang|{n} tidak mengusik sarang burung di atas pokok.
Negara|patriotisme|{n} berdiri tegak semasa lagu Negaraku dinyanyikan.
Negara|patriotisme|{n} memasang Jalur Gemilang di rumahnya sempena Hari Kebangsaan.
Negara|patriotisme|{n} bangga menggunakan barangan buatan Malaysia.
Negara|patriotisme|{n} menyanyikan lagu negeri dengan penuh semangat semasa perhimpunan.
Negara|patriotisme|{n} menyokong atlet negara yang bertanding di Sukan SEA.
Negara|patriotisme|{n} melafazkan ikrar Rukun Negara dengan penuh semangat.
Negara|patriotisme|{n} menjaga nama baik negara ketika melancong ke luar negara.
Negara|patriotisme|{n} menyertai perarakan Hari Kebangsaan di sekolah.
Negara|hormat|{n} menghormati Jalur Gemilang dengan tidak meletakkannya di atas lantai.
Negara|toleransi|{n} mempelajari tarian tradisional kaum lain sempena Hari Malaysia.
Negara|patriotisme|{n} menghias kelasnya dengan Jalur Gemilang sempena bulan kemerdekaan.
Negara|patriotisme|{n} berasa bangga apabila pasukan negara memenangi pingat emas.
Negara|hormat|{n} berdiri tegak semasa lagu negeri dimainkan di majlis sekolah.
Negara|hormat|{n} menghormati pemimpin negara walaupun pendapatnya berbeza.
Negara|patriotisme|{n} menggunakan bahasa Melayu dengan baik dan betul.
Negara|toleransi|{n} menghormati perayaan kaum lain sempena Hari Malaysia.
Negara|kerjasama|{n} bersama rakan pelbagai kaum menjayakan Minggu Perpaduan di sekolah.`.split("\n").map((l) => l.split("|"));
const CTX_YEARS = { "Diri Sendiri": [1, 6], Keluarga: [1, 6], Sekolah: [1, 6], Kejiranan: [1, 6], Masyarakat: [1, 6], "Alam Sekitar": [1, 6], Negara: [1, 6] };
// What should you do? [context, situation, good action, bad actions]
const ACT = [["Diri Sendiri", "Kamu terjumpa wang RM10 di dalam kelas.", "Menyerahkan wang itu kepada guru", ["Menyimpan wang itu", "Membeli makanan dengan wang itu", "Membiarkan wang itu di lantai"]],
  ["Diri Sendiri", "Kamu tidak sempat menyiapkan kerja rumah kerana demam.", "Memberitahu guru perkara sebenar", ["Meniru kerja rakan", "Menipu bahawa buku tertinggal", "Tidak hadir ke sekolah keesokan harinya"]],
  ["Diri Sendiri", "Kamu terpecahkan cawan kesayangan ibu.", "Mengaku dan meminta maaf kepada ibu", ["Menyorokkan cawan yang pecah", "Menyalahkan adik", "Berpura-pura tidak tahu"]],
  ["Keluarga", "Ibu kelihatan letih selepas pulang dari kerja.", "Membantu ibu mengemas rumah", ["Meminta ibu memasak dengan segera", "Bermain permainan video", "Membiarkan ibu membuat semua kerja"]],
  ["Keluarga", "Adik menangis kerana mainannya rosak.", "Memujuk adik dan cuba membaiki mainan itu", ["Mentertawakan adik", "Memarahi adik", "Membuang mainan itu"]],
  ["Keluarga", "Nenek datang melawat ke rumah.", "Bersalam dan melayan nenek dengan mesra", ["Terus masuk ke bilik", "Menonton televisyen sahaja", "Berpura-pura tidur"]],
  ["Sekolah", "Rakan sekelas kamu terjatuh dan lututnya berdarah.", "Membantunya dan memberitahu guru", ["Mentertawakannya", "Meninggalkannya", "Mengambil gambar untuk dikongsi"]],
  ["Sekolah", "Kamu melihat rakan dibuli oleh murid lain.", "Melaporkan kejadian itu kepada guru", ["Ikut membuli rakan itu", "Buat tidak tahu", "Merakam video dan menyebarkannya"]],
  ["Sekolah", "Guru sedang mengajar di hadapan kelas.", "Memberi perhatian dan mendengar dengan teliti", ["Berbual dengan rakan", "Tidur di dalam kelas", "Melukis di atas meja"]],
  ["Sekolah", "Kamu terlanggar rakan sehingga bukunya jatuh.", "Meminta maaf dan mengutip buku itu", ["Terus berlari", "Menyalahkan rakan itu", "Memijak buku itu"]],
  ["Sekolah", "Terdapat sampah di lantai kelas.", "Mengutip dan membuangnya ke dalam tong sampah", ["Menendang sampah ke bawah meja", "Membiarkannya", "Menyuruh rakan mengutipnya"]],
  ["Sekolah", "Rakan baharu dari negeri lain masuk ke kelas kamu.", "Berkenalan dan berkawan dengannya", ["Mengejek loghatnya", "Tidak mempedulikannya", "Melarang rakan lain berkawan dengannya"]],
  ["Kejiranan", "Jiran kamu sedang sakit dan tinggal seorang diri.", "Melawat dan bertanya khabar bersama ibu bapa", ["Membuat bising di hadapan rumahnya", "Buat tidak tahu", "Mengejeknya"]],
  ["Kejiranan", "Jiran kamu menyambut perayaan yang berbeza daripada kamu.", "Mengucapkan selamat dan menghormati perayaan itu", ["Mengejek perayaan itu", "Membuat bising pada hari perayaan", "Melarang kawan pergi ke rumahnya"]],
  ["Masyarakat", "Seorang warga emas berdiri di dalam bas yang penuh.", "Memberikan tempat duduk kepadanya", ["Berpura-pura tidur", "Terus bermain telefon", "Menyuruhnya berdiri di pintu"]],
  ["Masyarakat", "Kamu selesai makan di restoran makanan segera.", "Membersihkan meja dan membuang sisa makanan", ["Meninggalkan sampah di atas meja", "Membuang sampah ke lantai", "Menconteng meja"]],
  ["Masyarakat", "Lampu isyarat untuk pejalan kaki berwarna merah.", "Menunggu sehingga lampu bertukar hijau", ["Berlari melintas jalan", "Melintas sambil bermain telefon", "Melompat pagar penghadang"]],
  ["Alam Sekitar", "Kamu melihat paip air di tandas sekolah terbiar terbuka.", "Menutup paip itu", ["Membiarkannya", "Bermain air", "Membuka paip yang lain"]],
  ["Alam Sekitar", "Kamu ada botol plastik kosong.", "Memasukkannya ke dalam tong kitar semula", ["Membuangnya ke dalam longkang", "Membakarnya", "Membuangnya di tepi jalan"]],
  ["Negara", "Lagu Negaraku dimainkan semasa perhimpunan.", "Berdiri tegak dan menyanyi dengan penuh semangat", ["Berbual dengan rakan", "Duduk di lantai", "Bermain dengan kasut"]],
  ["Negara", "Jalur Gemilang di sekolah terjatuh ke tanah.", "Mengangkat dan menyerahkannya kepada guru", ["Memijaknya", "Membiarkannya", "Menggunakannya sebagai alas duduk"]]];
const BAD = ["Menconteng dinding tandas sekolah.", "Meniru kerja rumah rakan.", "Mengambil barang rakan tanpa izin.", "Membuang sampah ke dalam sungai.", "Bercakap kasar kepada ibu bapa.", "Mengejek rakan yang berlainan kaum.", "Memotong barisan di kantin.", "Merosakkan telefon awam.", "Menipu ibu bapa tentang keputusan peperiksaan.", "Memetik bunga di taman awam.", "Bermain bola di dalam kelas.", "Ponteng sekolah.", "Mendera haiwan peliharaan.", "Membazir makanan.", "Membiarkan lampu bilik terpasang ketika keluar.", "Menyebarkan berita palsu di media sosial.", "Melintas jalan tanpa melihat kiri dan kanan.", "Menyampuk ketika guru bercakap."];

export function build(year, B, r) {
  const gens = [];
  const g = (y0, y1, w, fn) => { if (year >= y0 && year <= y1) gens.push([w, fn]); };
  const scen = [...SCEN, ...SCEN_MORE].filter(([c]) => year >= CTX_YEARS[c][0] && year <= CTX_YEARS[c][1]);
  const used = new Map(); // scenario → names used in this bank
  const scenario = () => {
    const sc = pick(r, scen), names = used.get(sc) || [];
    if (names.length >= 1) return; // each situation once per bank: never the same story with another name
    const n = pick(r, NAMES.filter((x) => !names.some((u) => u.n === x)));
    const [ctx, v, t] = sc, text = t.replace("{n}", n), done = new Set(names.map((x) => x.form)), forms = [0, 1, 2].filter((f) => !done.has(f)), form = pick(r, forms);
    let ok;
    if (form === 0) ok = B.mcq(ctx, "Nilai murni", 1 + (year >= 4 ? 1 : 0), `${text} Apakah nilai yang ditunjukkan oleh ${n}?`, v, distinct(r, far(v), 3), `${n} menunjukkan nilai ${v}: ${NILAI[v]}.`);
    else if (form === 1) { const w = r() < 0.5 ? v : pick(r, far(v)); ok = B.tf(ctx, "Nilai murni", 2, `${text} ${n} menunjukkan nilai ${w}.`, w === v, `${n} menunjukkan nilai ${v}.`); }
    else ok = B.tf(ctx, "Perlakuan baik", 1, `${text} Adakah perbuatan ${n} wajar dicontohi?`, true, `Perbuatan ini menunjukkan nilai ${v}.`);
    if (ok) used.set(sc, [...names, { n, form }]);
  };
  g(1, 6, 12, scenario);
  g(1, 6, 3, () => { const [ctx, s, good, bad] = pick(r, [...ACT, ...ACT_MORE].filter(([c]) => year >= CTX_YEARS[c][0])); const form = int(r, 0, 2); if (form === 0) B.mcq(ctx, "Tindakan wajar", 1, `${s} Apakah tindakan yang sepatutnya kamu lakukan?`, good, bad, `${good} ialah tindakan yang baik.`); else { const x = form === 1 ? good : pick(r, bad); B.tf(ctx, "Tindakan wajar", 1, `${s} Tindakan yang wajar: ${x.toLowerCase()}.`, x === good, `Tindakan yang wajar: ${good.toLowerCase()}.`); } });
  g(1, 6, 2, () => { const b = pick(r, BAD), form = r() < 0.5; if (form) B.tf("Perlakuan Moral", "Perbuatan tidak baik", 1, `Perbuatan ini baik: ${b}`, false, "Perbuatan ini tidak wajar dan perlu dielakkan."); else B.mcq("Perlakuan Moral", "Perbuatan tidak baik", 1, `Perbuatan manakah TIDAK wajar dilakukan?`, b, distinct(r, ["Membantu ibu memasak.", "Menghormati guru.", "Menjaga kebersihan kelas.", "Mengucapkan terima kasih.", "Membuang sampah ke dalam tong.", "Meminta maaf apabila bersalah.", "Menyiapkan kerja rumah.", "Berkongsi alat tulis dengan rakan."], 3), `${b} Perbuatan ini tidak wajar.`); });
  g(1, 6, 3, () => { const v = pick(r, N), d = NILAI[v], form = int(r, 0, 2); if (form === 0) B.mcq("Nilai Murni", "Maksud nilai", 2, `Nilai manakah bermaksud "${d}"?`, v, distinct(r, far(v), 3), `${v[0].toUpperCase() + v.slice(1)}: ${d}.`); else if (form === 1) B.mcq("Nilai Murni", "Maksud nilai", 2, `Apakah maksud nilai ${v}?`, d, distinct(r, far(v).map((x) => NILAI[x]), 3), `${v[0].toUpperCase() + v.slice(1)}: ${d}.`); else { const w = r() < 0.5 ? v : pick(r, far(v)); B.tf("Nilai Murni", "Maksud nilai", 2, `Nilai ${w} bermaksud ${d}.`, w === v, `${v[0].toUpperCase() + v.slice(1)}: ${d}.`); } });

  run(B, gens);
}

// Small contexts grouped so every topic gets an equal share of the bank; detail kept in the subtopic.
const PM_AREA = { Kejiranan: "Masyarakat", "Alam Sekitar": "Alam Sekitar dan Negara", Negara: "Alam Sekitar dan Negara", "Perlakuan Moral": "Nilai Murni" };
export function topicOf(q) {
  const area = PM_AREA[q.topic];
  return area ? { ...q, topic: area, subtopic: `${q.topic} · ${q.subtopic || q.topic}` } : q;
}
