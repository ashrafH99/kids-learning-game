"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "../types";

/** English is the default UI language (one tap switches to Bahasa Melayu). L(ms, en) picks the active one. */
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; L: (ms: string, en: string) => string }>({
  lang: "en", setLang: () => {}, L: (_ms, en) => en,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("eq_lang");
    if (saved === "en" || saved === "ms") { setLangState(saved); document.documentElement.lang = saved; }
  }, []);
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem("eq_lang", l); document.documentElement.lang = l; };
  return <Ctx.Provider value={{ lang, setLang, L: (ms, en) => (lang === "ms" ? ms : en) }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <button onClick={() => setLang(lang === "ms" ? "en" : "ms")} className={`chip bg-white/90 text-indigo-900 shadow ${className}`} aria-label="Switch language">
      🌐 {lang === "ms" ? "BM" : "EN"}
    </button>
  );
}
