"use client";
/**
 * Read Aloud: reads a quiz question and its answer options with the browser's own
 * text-to-speech (Web Speech API). Reading assistance only: it reads exactly what is on
 * screen (question + options) and never the answer, hints, feedback or pictures.
 *
 * - Language is detected per part (question, each option), so a Malay question is read with
 *   a Malay voice and an English one with an English voice, even inside one quiz.
 * - Pause/resume is done by this module (stop, then continue from the part that was being
 *   read), because speechSynthesis.pause() is unreliable on Android and some iOS versions.
 * - Long text is split into short sentences (Chrome stops utterances after ~15 seconds).
 */
import type { PublicQuestion } from "../types";

export type SpeechLang = "ms" | "en";
export interface Segment { text: string; lang: SpeechLang }

// ---------- language detection ----------
const MS_WORDS = new Set(("yang dan ialah adalah apakah manakah berapakah siapakah bilakah mengapakah kenapa bagaimanakah bagaimana mengapa di ke dari daripada dengan untuk ini itu tidak bukan ada akan sebuah seorang sebiji seekor sehelai kepada pada dalam oleh kerana juga maksud perkataan ayat betul salah soalan pilih jawapan haiwan tumbuhan negeri hari bulan tahun berikut antara manakah lebih paling sama tiada boleh dia mereka kita kami saya kamu awak ibu bapa ayah adik abang kakak nenek datuk rumah sekolah murid guru kawan makan minum berapa banyak sedikit besar kecil panjang pendek tinggi rendah atau tetapi telah sudah sedang masih belum sangat semua setiap bahasa melayu inggeris negara sungai gunung pokok buah bunga air udara tanah api cahaya bunyi haba magnet bahan benda orang kanak-kanak nabi rasul allah kitab solat surah malaikat wafat berumur lengkapkan peribahasa seperti bagai kucing anjing ikan burung ayam lembu kambing dipanggil disebut bermaksud ditulis dibaca tambah tolak darab bahagi sifar satu dua tiga empat lima enam tujuh lapan sembilan sepuluh puluh ratus ribu juta separuh suku jam minit saat ahad isnin selasa rabu khamis jumaat sabtu januari februari mac mei jun julai ogos oktober disember warna merah biru kuning hijau putih hitam jingga ungu perangai nilai murni kelas bilik baik buruk cantik").split(" "));
const EN_WORDS = new Set(("the is are was were what which who whom whose how why when where of to in on at a an and or but this that these those it its you your we they he she his her my our their word words sentence correct true false does do did has have had will would can could should there here plural singular spell spelling opposite means meaning choose pick answer question best fill blank missing letter one two three four five six seven eight nine ten eleven twelve hundred thousand first second third last next before after comes day days month months week year sunday monday tuesday wednesday thursday friday saturday january february march june july august october december colour color red blue yellow green white black orange purple big small long short tall many much more most less animal animals fruit fruits family mother father brother sister school teacher friend book books cat dog bird fish apple ball house car with from for by as not no yes all some every each other same different called yesterday today tomorrow went go goes said").split(" "));

function words(text: string) {
  return text.toLowerCase().replace(/\b(s\.a\.w|s\.w\.t|a\.s|r\.a|r\.h)\.?/g, " ").normalize("NFKD").replace(/[̀-ͯ]/g, "").match(/[a-z]+(?:-[a-z]+)*/g) || [];
}

/**
 * "ms", "en", or null when the text gives no clear signal (numbers, names, a single unknown
 * word). Word shapes (prefixes/suffixes) are used only for lowercase words in longer text,
 * so names (Tun Tan Cheng Lock, Thailand) and short options keep the quiz's language.
 */
export function detectLang(text: string): SpeechLang | null {
  let ms = 0, en = 0;
  // Words that start with a lowercase letter (no regex lookbehind: older iPad Safari lacks it).
  const lower = new Set(text.split(/[^\p{L}-]+/u).filter((w) => w && w[0] !== w[0].toUpperCase()).map((w) => w.toLowerCase()));
  const list = words(text);
  if (list.length === 1 && list[0].length <= 3) return null; // a letter or a Jawi letter name ("to", "ba")
  const shapes = list.length >= 3;
  for (const w of list) {
    if (MS_WORDS.has(w)) ms += 1;
    if (EN_WORDS.has(w)) en += 1;
    if (!shapes || !lower.has(w)) continue;
    // Malay word shapes (prefixes and suffixes that English words do not use this way)
    if (/^(meng|meny|mem|men|ber|ter|di|per|pe|ke)[a-z]{3,}/.test(w) && !EN_WORDS.has(w)) ms += 0.25;
    if (/[a-z]{3,}(kah|nya|lah|kan)$/.test(w)) ms += 0.5;
    if (/^[a-z]+(-[a-z]+)+$/.test(w) && w.split("-")[0] === w.split("-")[1]) ms += 1; // kata ganda: rama-rama, buku-buku
    // ("-ing" is left out: kucing, anjing, kambing are Malay)
    if (/(tion|ness|ly|ck|ee|oo)$|^(th|wh|ph)/.test(w) && !MS_WORDS.has(w)) en += 0.5;
  }
  if (ms === en) return null;
  return ms > en ? "ms" : "en";
}

// ---------- what is read ----------
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]/gu;

const MARKS: Record<string, [string, string]> = {
  ",": ["koma", "comma"], ".": ["noktah", "full stop"], "?": ["tanda soal", "question mark"], "!": ["tanda seru", "exclamation mark"],
  ":": ["titik bertindih", "colon"], ";": ["koma bertitik", "semicolon"], "-": ["tanda sempang", "hyphen"], "'": ["apostrofi", "apostrophe"], "\"": ["tanda petik", "quotation marks"],
};

/** Turns on-screen symbols into words a speech engine reads well (no added information). */
function speakable(text: string, lang: SpeechLang) {
  const mark = MARKS[text.trim()];
  if (mark) return lang === "ms" ? mark[0] : mark[1]; // an option that is only a punctuation mark
  const w = lang === "ms"
    ? { blank: " tempat kosong ", times: " darab ", div: " bahagi ", minus: " tolak ", plus: " tambah ", eq: " sama dengan " }
    : { blank: " blank ", times: " times ", div: " divided by ", minus: " minus ", plus: " plus ", eq: " equals " };
  return text
    .replace(EMOJI, " ")
    .replace(/_{2,}|\.{3}|…/g, w.blank)
    .replace(/\s×\s/g, w.times).replace(/\s÷\s/g, w.div).replace(/\s[−-]\s/g, w.minus).replace(/\s\+\s/g, w.plus).replace(/\s=\s/g, w.eq)
    .replace(/[✔✘✓✗]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The parts to read for a question, in screen order: the question, then the options as shown
 * (A, B, C, D for multiple choice; True/False or Betul/Salah; both columns for matching).
 * Fill-in questions have no options. Hints, pictures and answers are never read.
 */
export function readAloudScript(q: Pick<PublicQuestion, "type" | "lang" | "question" | "options" | "right"> & { passage?: PublicQuestion["passage"] }): Segment[] {
  const base: SpeechLang = q.lang === "en" ? "en" : "ms";
  const qLang = detectLang(q.question) ?? base;
  const out: Segment[] = [];
  const add = (text: string, fallback: SpeechLang, label = "") => {
    const lang = detectLang(text) ?? fallback;
    const t = speakable(text, lang);
    if (t) out.push({ text: label ? `${label}. ${t}${/[.!?]$/.test(t) ? "" : "."}` : t, lang });
  };
  // A reading passage comes first (title, then each paragraph), then the question.
  if (q.passage) {
    if (q.passage.title) add(q.passage.title, base);
    q.passage.text.split(/\n+/).forEach((p) => add(p, base));
  }
  if (q.type === "tf") out.push({ text: base === "en" ? "True or false?" : "Betul atau salah?", lang: base });
  add(q.question, base);
  if (q.type === "order") q.options.forEach((o) => add(o, qLang)); // shown shuffled, so reading them gives nothing away
  else if (q.type === "spot") add(q.options.join(" "), qLang); // the sentence as written, mistake included
  else if (q.type === "mcq") q.options.forEach((o, i) => add(o, qLang, "ABCDEFGH"[i]));
  else if (q.type === "tf") {
    const [t, f] = base === "en" ? ["True", "False"] : ["Betul", "Salah"];
    out.push({ text: `${t}. ${f}.`, lang: base });
  } else if (q.type === "match") {
    // Left column in the quiz's language, right column in the language of the instruction
    // (e.g. English words on the left, their Malay meanings on the right).
    q.options.forEach((o) => add(o, base));
    (q.right || []).forEach((o) => add(o, qLang));
  }
  return split(out);
}

/** Short sentences: some engines stop long utterances, and pausing resumes at a sentence. */
function split(segs: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segs) {
    const parts = s.text.length > 160 ? s.text.match(/[^.!?;:]+[.!?;:]*\s*/g) || [s.text] : [s.text];
    let cur = "";
    for (const p of parts) {
      if ((cur + p).length > 160 && cur) { out.push({ text: cur.trim(), lang: s.lang }); cur = ""; }
      cur += p;
    }
    if (cur.trim()) out.push({ text: cur.trim(), lang: s.lang });
  }
  return out;
}

// ---------- voices ----------
export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof (window as any).SpeechSynthesisUtterance === "function";
}

function voices(): SpeechSynthesisVoice[] {
  try { return window.speechSynthesis.getVoices() || []; } catch { return []; }
}

let voicesReady: Promise<void> | null = null;
/** Voices load asynchronously in Chrome and on Android; wait for them (at most ~1.5 s). */
export function loadVoices(): Promise<void> {
  if (!ttsSupported()) return Promise.resolve();
  if (voices().length) return Promise.resolve();
  voicesReady ??= new Promise((resolve) => {
    const done = () => { window.speechSynthesis.removeEventListener?.("voiceschanged", done); resolve(); };
    window.speechSynthesis.addEventListener?.("voiceschanged", done);
    setTimeout(done, 1500);
  });
  return voicesReady;
}

const NATURAL = /natural|neural|premium|enhanced|online|google|siri|wavenet/i;
/**
 * Best voice for a language: an exact Malaysian voice first (ms-MY, en-MY), then the
 * language in general (Malay; British, then any English), preferring natural/neural voices.
 * Indonesian is the nearest fallback for Malay when the device has no Malay voice.
 */
export function pickVoice(lang: SpeechLang): { voice: SpeechSynthesisVoice | null; tag: string; exact: boolean } {
  const all = voices();
  const tag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  const order = lang === "ms" ? ["ms-my", "ms", "id-id", "id", "in-id"] : ["en-my", "en-gb", "en-au", "en-us", "en"];
  for (const want of order) {
    const found = all.filter((v) => tag(v) === want || (want.length === 2 && tag(v).startsWith(want + "-")));
    if (found.length) {
      found.sort((a, b) => Number(NATURAL.test(b.name)) - Number(NATURAL.test(a.name)) || Number(b.localService) - Number(a.localService));
      return { voice: found[0], tag: found[0].lang, exact: lang === "ms" ? want.startsWith("ms") : true };
    }
  }
  return { voice: null, tag: lang === "ms" ? "ms-MY" : "en-GB", exact: false };
}

// ---------- player ----------
/**
 * Speaking speed per language (1 = the voice's default). Malay voices (Google Bahasa Melayu,
 * and the Indonesian fallback) read much faster than English voices at the same setting, so
 * Malay is slowed more to sound like a normal, calm reading pace for primary pupils.
 */
export const RATE: Record<SpeechLang, number> = { ms: 0.72, en: 0.9 };
export type PlayerState = "idle" | "playing" | "paused";

/**
 * Plays segments one after another. Only one player speaks at a time on the page.
 * Every event is tied to a run number, so events from a stopped run are ignored.
 */
export class ReadAloudPlayer {
  state: PlayerState = "idle";
  private segs: Segment[] = [];
  private pos = 0;
  private run = 0;
  private current: SpeechSynthesisUtterance | null = null; // keep a reference (Chrome drops events of collected utterances)
  constructor(private onChange: (s: PlayerState, info?: { missingMalay?: boolean }) => void) {}

  async play(segs: Segment[]) {
    if (!ttsSupported()) return;
    this.stopSpeech();
    this.segs = segs; this.pos = 0;
    await loadVoices();
    this.set("playing", { missingMalay: segs.some((s) => s.lang === "ms") && !pickVoice("ms").exact });
    this.speakFrom(++this.run);
  }
  pause() {
    if (this.state !== "playing") return;
    this.run++; // ignore the cancelled utterance's events; resume from the same part
    this.cancel();
    this.set("paused");
  }
  resume() {
    if (this.state !== "paused") return;
    this.set("playing");
    this.speakFrom(++this.run);
  }
  stop() {
    this.stopSpeech();
    this.pos = 0;
    if (this.state !== "idle") this.set("idle");
  }

  private stopSpeech() { this.run++; this.cancel(); }
  private cancel() { try { window.speechSynthesis.cancel(); } catch { /* not available */ } this.current = null; }
  private set(s: PlayerState, info?: { missingMalay?: boolean }) { this.state = s; this.onChange(s, info); }

  private speakFrom(run: number) {
    if (run !== this.run) return;
    if (this.pos >= this.segs.length) { this.current = null; this.pos = 0; this.set("idle"); return; }
    const seg = this.segs[this.pos];
    const u = new SpeechSynthesisUtterance(seg.text);
    const { voice, tag } = pickVoice(seg.lang);
    if (voice) u.voice = voice;
    u.lang = tag;
    u.rate = RATE[seg.lang];
    u.pitch = 1;
    u.onend = () => { if (run !== this.run) return; this.pos++; this.speakFrom(run); };
    u.onerror = (e: any) => {
      if (run !== this.run) return;
      if (e?.error === "interrupted" || e?.error === "canceled") return;
      this.pos++; this.speakFrom(run); // skip a part the engine cannot read, keep going
    };
    this.current = u;
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume(); // Safari can be left paused by another page
    // A short delay after cancel() avoids a Chrome bug where the next utterance is dropped.
    setTimeout(() => { if (run === this.run) synth.speak(u); }, 60);
  }
}
