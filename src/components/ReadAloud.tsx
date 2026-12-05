"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "@/lib/client/i18n";
import { ReadAloudPlayer, readAloudScript, ttsSupported, type PlayerState } from "@/lib/client/readAloud";
import type { PublicQuestion } from "@/lib/types";

/**
 * 🔊 Read Aloud button for a quiz question. Reads the question and its options as shown,
 * only when the child taps it (never automatically). Play → Pause → Resume, plus Stop;
 * tap 🔊 again to replay as often as they like. Stops when the question changes.
 */
export default function ReadAloud({ q }: { q: PublicQuestion }) {
  const { L } = useLang();
  const [state, setState] = useState<PlayerState>("idle");
  const [note, setNote] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const player = useRef<ReadAloudPlayer | null>(null);
  const script = useMemo(() => readAloudScript(q), [q]);

  useEffect(() => {
    setSupported(ttsSupported());
    const p = new ReadAloudPlayer((s, info) => {
      setState(s);
      if (info?.missingMalay) setNote("malay");
    });
    player.current = p;
    // Stop when the child leaves the page or switches apps (mobile keeps speaking otherwise).
    const hide = () => { if (document.hidden) p.stop(); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); p.stop(); };
  }, []);
  // A new question stops the old one; nothing plays until the child taps again.
  useEffect(() => { player.current?.stop(); setNote(null); }, [q]);

  function main() {
    const p = player.current;
    if (!supported || !p) { setNote("unsupported"); return; }
    if (state === "playing") p.pause();
    else if (state === "paused") p.resume();
    else p.play(script);
  }

  const label = state === "playing" ? L("Jeda", "Pause") : state === "paused" ? L("Sambung", "Resume") : L("Dengar soalan", "Read aloud");
  const icon = state === "playing" ? "⏸️" : state === "paused" ? "▶️" : "🔊";
  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={main} aria-label={label} title={label} data-testid="read-aloud"
          className={`flex h-14 w-14 items-center justify-center rounded-full text-3xl shadow-[0_4px_0_#7c3aed] transition active:translate-y-1 active:shadow-none sm:h-16 sm:w-16 ${
            !supported ? "bg-slate-200 opacity-60 shadow-none" : state === "idle" ? "bg-gradient-to-br from-amber-300 to-orange-400 hover:scale-105" : "bg-gradient-to-br from-sky-300 to-violet-400 ring-4 ring-violet-200"
          } ${state === "playing" ? "animate-pulse" : ""}`}>
          <span aria-hidden>{icon}</span>
        </button>
        {state !== "idle" && (
          <button type="button" onClick={() => player.current?.stop()} aria-label={L("Berhenti", "Stop")} title={L("Berhenti", "Stop")} data-testid="read-aloud-stop"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-400 text-2xl shadow-[0_4px_0_#be123c] transition active:translate-y-1 active:shadow-none">
            <span aria-hidden>⏹️</span>
          </button>
        )}
      </div>
      <span className="text-[11px] font-black uppercase tracking-wide text-violet-500">{label}</span>
      {note === "unsupported" && <span role="status" className="max-w-[14rem] text-right text-xs font-bold text-rose-600">{L("Peranti atau pelayar ini tidak menyokong bacaan suara. Cuba Chrome, Edge atau Safari terkini.", "This device or browser can't read aloud. Try the latest Chrome, Edge or Safari.")}</span>}
      {note === "malay" && <span role="status" className="max-w-[14rem] text-right text-xs font-bold text-amber-700">{L("Suara Bahasa Melayu tiada pada peranti ini, jadi suara terdekat digunakan.", "No Malay voice on this device, so the closest voice is used.")}</span>}
    </div>
  );
}
