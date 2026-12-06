/**
 * Bad-language filter for a children's app (Bahasa Melayu + English).
 *
 * Used by the server to refuse insults, swearing, sexual words and slurs in anything a child
 * could see: questions (admin, CSV, AI drafts and the built-in bank), child and parent names,
 * usernames and picture names. Ordinary words that only look similar are allowed
 * ("anjing" the animal, "sosial", "class", "Scunthorpe", "fire retardant") because short words are
 * matched as whole words only.
 *
 * Text is normalised before matching: lower case, accents removed, common look-alike symbols
 * (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s), extra repeated letters allowed ("bodohhh")
 * and spaced-out letters joined ("b o d o h", "b.o.d.o.h" → "bodoh").
 */

/** Matched anywhere inside a word, so affixed forms are caught too (kebodohan, membodohkan, fucking, bullshit). */
const STEMS = [
  // Bahasa Melayu
  "bodoh", "bangang", "bengap", "bongok", "bahlul", "pukimak", "kimak", "cibai", "lancau", "butoh", "pantat", "pepek",
  "keparat", "lahanat", "bangsat", "haramjadah", "pelacur", "lonte", "pondan", "bapuk",
  "mampus", "mampos", "otakudang", "kepalabapak", "kepalahotak",
  // English
  "fuck", "shit", "bitch", "bastard", "asshole", "arsehole", "dumbass", "jackass", "whore", "slut",
  "wanker", "nigger", "nigga", "faggot", "motherf", "dickhead", "bollock", "stupid", "idiot", "moron",
  "porn", "killyourself",
];

/** Matched as whole words only: too short or too common inside innocent words to match anywhere. */
const WORDS = [
  // Bahasa Melayu
  "bodo", "bebal", "dungu", "tolol", "bengong", "sial", "celaka", "babi kau", "kau babi", "dasar babi", "muka babi", "anak babi", "anjing kau", "kau anjing", "dasar anjing", "puki", "konek", "kote", "keling",
  "pukima", "pundek", "jalang", "sundal", "haram jadah", "anak haram", "otak udang", "kepala bapak", "kepala hotak", "bodo amat",
  "lembap otak", "kurang ajar", "hodoh",
  // English
  "ass", "arse", "dick", "cock", "pussy", "crap", "damn", "piss", "twat", "fag", "fags", "fuk", "cunt", "cunts", "retard", "retarded", "dumb", "kys", "wtf", "stfu", "sex",
  "sexy", "shut up", "hate you", "kill you", "loser",
];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

/** Lower case, no accents, look-alike symbols mapped to letters, everything else that is not a letter becomes a space. */
function normalise(text: string) {
  let s = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Map look-alike symbols only when they sit next to letters (so "5 apples" stays a number).
  s = s.replace(/[01345@$!7]/g, (c, i: number) => (/[a-z]/.test(s[i - 1] || "") || /[a-z]/.test(s[i + 1] || "") ? LEET[c] : c));
  s = s.replace(/[^a-z]+/g, " ").trim();
  // Join runs of single letters: "b o d o h" → "bodoh".
  return s.replace(/\b(?:[a-z] ){2,}[a-z]\b/g, (m) => m.replace(/ /g, ""));
}

/** "ass" → a+s{2,}: extra repeated letters still match ("bodohhh"), but "as" does not match "ass". */
function pattern(word: string) {
  return word.replace(/ /g, "\u0000").replace(/(.)\1*/g, (run, c: string) => (c === "\u0000" ? " " : run.length > 1 ? `${c}{${run.length},}` : `${c}+`));
}

const stemRes = STEMS.map((w) => new RegExp(pattern(w)));
const wordRes = WORDS.map((w) => new RegExp(`(?:^| )${pattern(w)}(?: |$)`));

/** The first bad word found in the text, or null when the text is clean. */
export function findBadWord(...texts: (string | null | undefined)[]): string | null {
  for (const t of texts) {
    if (!t) continue;
    const s = normalise(String(t));
    if (!s) continue;
    const joined = s.replace(/ /g, "");
    for (let i = 0; i < stemRes.length; i++) {
      // Long stems are also checked with spaces removed ("otak udang", "kepala bapak", "kill yourself").
      if (stemRes[i].test(s) || (STEMS[i].length >= 8 && stemRes[i].test(joined))) return STEMS[i];
    }
    for (let i = 0; i < wordRes.length; i++) if (wordRes[i].test(s)) return WORDS[i];
  }
  return null;
}

/** Every string inside a value (objects and arrays included), for checking JSON such as a question's extra data. */
export function stringsIn(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => stringsIn(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => stringsIn(x, out));
  return out;
}

export const BAD_LANGUAGE_MESSAGE = "Please remove rude or unsuitable words. EduQuest is for children.";
