import type { SubjectId } from "./types";

export const SUBJECT_IDS: SubjectId[] = ["bm", "en", "mt", "sn", "sj", "pi", "pm"];

/**
 * School years (KSSR Year/Tahun/Standard). Every subject has one separate question
 * bank per school year. To add a subject: add it to SubjectId, SUBJECT_IDS and SUBJECTS
 * (and optionally content/questions/<id>.psv). To add a year: extend this list.
 */
export const SCHOOL_YEARS = [1, 2, 3, 4, 5, 6];
export const MIN_YEAR = SCHOOL_YEARS[0], MAX_YEAR = SCHOOL_YEARS[SCHOOL_YEARS.length - 1];
export const isSchoolYear = (y: unknown) => SCHOOL_YEARS.includes(Number(y));

export const SUBJECTS: Record<SubjectId, { ms: string; en: string; icon: string; color: string; world: { ms: string; en: string } }> = {
  bm: { ms: "Bahasa Melayu", en: "Bahasa Melayu", icon: "📖", color: "#f97316", world: { ms: "Hutan Kata", en: "Word Forest" } },
  en: { ms: "Bahasa Inggeris", en: "English", icon: "🔤", color: "#3b82f6", world: { ms: "Istana ABC", en: "ABC Castle" } },
  mt: { ms: "Matematik", en: "Mathematics", icon: "🔢", color: "#8b5cf6", world: { ms: "Gunung Nombor", en: "Number Mountain" } },
  sn: { ms: "Sains", en: "Science", icon: "🔬", color: "#10b981", world: { ms: "Makmal Ajaib", en: "Magic Lab" } },
  sj: { ms: "Sejarah", en: "History", icon: "🏛️", color: "#b45309", world: { ms: "Kota Purba", en: "Ancient Fort" } },
  pi: { ms: "Pendidikan Islam", en: "Islamic Education", icon: "🕌", color: "#059669", world: { ms: "Taman Iman", en: "Garden of Faith" } },
  pm: { ms: "Pendidikan Moral", en: "Moral Education", icon: "💛", color: "#eab308", world: { ms: "Kampung Budi", en: "Kindness Village" } },
};

/** Sejarah is a KSSR subject from Year 4. Year 1–3 Sejarah content is general "Kenali Malaysia" enrichment. */
export function isEnrichment(subject: SubjectId, year: number) {
  return subject === "sj" && year < 4;
}
