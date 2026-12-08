"use client";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/client/i18n";
import { useFx } from "@/components/Fx";
import { useStudent } from "@/components/StudentContext";
import { sfx } from "@/lib/client/sound";
import { SUBJECTS } from "@/lib/subjects";
import Loading from "@/components/Loading";
import ReadAloud from "@/components/ReadAloud";
import Visual, { NumberLineSvg } from "@/components/Visual";
import type { PublicQuestion } from "@/lib/types";

const AUTO_ADVANCE = new Set(["beat_clock", "game:tf_speed", "game:math"]);

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api(`/session/${id}`).then((r) => (r.finished ? setResult(r.result) : setData(r.session))).catch((e) => setErr(e.message));
  }, [id]);
  if (err) return <div className="card p-6 text-center font-bold text-rose-600">{err}</div>;
  if (result) return <Result r={result} />;
  if (!data) return <Loading />;
  if (data.kind === "game:memory") return <MemoryGame s={data} onDone={setResult} />;
  return <Runner s={data} onDone={setResult} />;
}

function title(s: any, L: (a: string, b: string) => string) {
  const map: Record<string, [string, string]> = {
    practice: ["Latihan", "Practice"], exam: ["Peperiksaan", "Exam"], beat_clock: ["Lawan Masa", "Beat the Clock"], perfect: ["Cabaran Markah Penuh", "Perfect Score Challenge"],
    ten: ["Cabaran 10 Soalan", "10 Question Challenge"], mixed: ["Cabaran Campuran", "Mixed Subject Challenge"], streak: ["Cabaran Streak Harian", "Daily Streak Challenge"],
    "game:math": ["Cabaran Nombor", "Number Challenge"], "game:spelling": ["Cabaran Ejaan", "Spelling Challenge"], "game:vocab_match": ["Padanan Kosa Kata", "Vocabulary Matching"],
    "game:science": ["Cabaran Sains", "Science Challenge"], "game:tf_speed": ["Betul atau Salah Pantas", "True or False Speed"], "game:memory": ["Permainan Ingatan", "Memory Cards"],
  };
  const t = map[s.kind] || map[s.mode] || ["", ""];
  return L(t[0], t[1]);
}

function useCountdown(startedAt: string, limit: number | null, onEnd: () => void) {
  const [left, setLeft] = useState<number | null>(limit);
  const ended = useRef(false);
  useEffect(() => {
    if (!limit) return;
    const tick = () => {
      const l = Math.max(0, Math.round(limit - (Date.now() - new Date(startedAt).getTime()) / 1000));
      setLeft(l);
      if (l === 0 && !ended.current) { ended.current = true; onEnd(); }
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [startedAt, limit, onEnd]);
  return left;
}

function Runner({ s, onDone }: { s: any; onDone: (r: any) => void }) {
  const { L } = useLang();
  const fx = useFx();
  const { applyResult, refresh } = useStudent();
  const isExam = s.mode === "exam";
  const qs: PublicQuestion[] = s.questions;
  const [idx, setIdx] = useState(() => (isExam ? 0 : Math.min(Object.keys(s.saved).length, qs.length - 1)));
  const [saved, setSaved] = useState<Record<string, any>>(s.saved);
  const [feedback, setFeedback] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [run, setRun] = useState(0);
  const finishing = useRef(false);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    try {
      const r = await api(`/session/${s.id}/finish`, { method: "POST" });
      applyResult(r);
      if (r.score === 100 && r.total >= 5) fx.confetti();
      await refresh();
      onDone(r);
    } catch (e: any) { fx.toast(e.message, "error"); finishing.current = false; }
  }, [s.id, applyResult, refresh, onDone, fx]);
  const left = useCountdown(s.startedAt, s.timeLimitSec, finish);

  const q = qs[idx];
  const answeredCount = Object.keys(saved).length;

  async function submit(answer: string) {
    if (busy) return;
    if (isExam) {
      setSaved((x) => ({ ...x, [idx]: { answer } }));
      api(`/session/${s.id}/answer`, { body: { idx, answer } }).catch((e) => fx.toast(e.code === "timeup" ? L("Masa tamat!", "Time's up!") : e.message, "error"));
      return;
    }
    setBusy(true);
    try {
      const r = await api(`/session/${s.id}/answer`, { body: { idx, answer } });
      r.correct ? sfx.correct() : sfx.wrong();
      setRun(r.correct ? (r.run ?? run + 1) : 0);
      applyResult(r);
      setSaved((x) => ({ ...x, [idx]: { answer, correct: r.correct } }));
      setFeedback({ ...r, given: answer });
      if (AUTO_ADVANCE.has(s.kind)) setTimeout(() => next(true), r.correct ? 500 : 1300);
    } catch (e: any) {
      if (e.code === "timeup" || e.code === "finished") finish();
      else fx.toast(e.message, "error");
    } finally { setBusy(false); }
  }

  function next(auto = false) {
    setFeedback(null);
    setIdx((i) => {
      if (i + 1 >= qs.length) { finish(); return i; }
      return i + 1;
    });
    if (!auto) sfx.click();
  }

  const progress = isExam ? (answeredCount / qs.length) * 100 : ((idx + (feedback ? 1 : 0)) / qs.length) * 100;
  const meta = SUBJECTS[q.subject];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/play" className="chip bg-white shadow" aria-label="close">✖</Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-white shadow-inner">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
        {left !== null && <span className={`chip ${left < 15 ? "animate-pulse bg-rose-500 text-white" : "bg-white"} shadow`}>⏱️ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
        {!isExam && run >= 2 && <span className="chip animate-pop bg-orange-500 text-white">🔥 x{run}</span>}
      </div>

      <div className="card p-5 sm:p-7">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="chip bg-violet-100 text-violet-800">{title(s, L)}</span>
          <span className="chip text-white" style={{ background: meta?.color }}>{meta?.icon} {q.topic}</span>
          <span className="ml-auto text-slate-500">{L("Soalan", "Question")} {idx + 1}/{qs.length}</span>
        </div>
        <div key={idx} className="animate-slide-in">
          {q.media && <div className="mb-2 text-center text-7xl">{q.media}</div>}
          {q.kbat && <div className="mb-2"><span className="chip bg-fuchsia-100 text-fuchsia-800" title={L("Kemahiran Berfikir Aras Tinggi", "Higher-order thinking")}>🧠 KBAT</span></div>}
          {q.passage && (
            <div className="mb-4 max-h-72 overflow-y-auto rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-lg leading-relaxed" data-testid="passage">
              {q.passage.title && <div className="mb-1 font-black text-amber-900">📖 {q.passage.title}</div>}
              {q.passage.text.split(/\n+/).map((para, i) => <p key={i} className="mb-2 last:mb-0">{para}</p>)}
            </div>
          )}
          {q.type === "tf" && (
            <div data-testid="tf-prompt" className="mb-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-black text-amber-800">
              🤔 {q.lang === "en" ? "True or false? Is this statement correct?" : "Betul atau salah? Adakah pernyataan ini betul?"}
            </div>
          )}
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-black leading-snug sm:text-3xl">{q.question}</h2>
              {q.en && <p data-testid="q-en" lang="en" className="mt-1 text-sm font-medium italic text-slate-500">{q.en}</p>}
            </div>
            <ReadAloud q={q} />
          </div>
          {(q.visual || q.image) && (
            <div className="mt-4 rounded-2xl bg-white/70 p-3 ring-2 ring-indigo-100" data-testid="visual">
              {q.visual && <Visual v={q.visual} />}
              {q.image && <img src={q.image} alt={q.imageAlt || L("Gambar soalan", "Question picture")} className="mx-auto max-h-72 rounded-xl object-contain" loading="lazy" />}
            </div>
          )}
          <div className="mt-5">
            <QuestionInput key={idx} q={q} disabled={!!feedback || busy} onAnswer={submit} selected={saved[idx]?.answer} exam={isExam} feedback={feedback} />
          </div>
        </div>
        {feedback && !AUTO_ADVANCE.has(s.kind) && (
          <div className={`relative mt-5 animate-pop rounded-2xl p-4 ${feedback.correct ? "bg-emerald-50" : "bg-rose-50"}`} data-testid="feedback">
            {feedback.correct && <Burst />}
            <div className={`text-2xl font-black ${feedback.correct ? "text-emerald-600" : "text-rose-600"}`}>
              {feedback.correct ? cheer(idx, L) : `💪 ${L("Cuba lagi! Kamu boleh!", "Try Again! You can do it!")}`}
            </div>
            {!feedback.correct && <div className="mt-1 font-bold">{L("Jawapan betul:", "Correct answer:")} <span className="text-emerald-700">{fmt(feedback.correctAnswer, q, L)}</span></div>}
            {feedback.explanation && <div className="mt-1 text-slate-700">💡 {feedback.explanation}</div>}
            <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold">
              {feedback.coins > 0 && <span className="chip bg-amber-100 text-amber-800">+{feedback.coins} 🪙</span>}
              {feedback.xp > 0 && <span className="chip bg-violet-100 text-violet-800">+{feedback.xp} XP</span>}
              {feedback.correct && feedback.coins === 0 && !feedback.capped && <span className="chip bg-slate-100 text-slate-600">{L("Syiling soalan ini sudah dituntut hari ini", "Coins for this question already earned today")}</span>}
            </div>
            <button onClick={() => next()} className="btn-primary mt-4 w-full" data-testid="next">{idx + 1 >= qs.length ? L("Lihat Keputusan", "See Results") : L("Seterusnya", "Next")} →</button>
          </div>
        )}
        {feedback && AUTO_ADVANCE.has(s.kind) && (
          <div className={`mt-4 text-center text-2xl font-black ${feedback.correct ? "text-emerald-600" : "text-rose-600"}`}>{feedback.correct ? "✅" : `❌ ${fmt(feedback.correctAnswer, q, L)}`}</div>
        )}
      </div>

      {isExam && (
        <div className="card p-4">
          <div className="flex flex-wrap gap-2">
            {qs.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)} className={`h-10 w-10 rounded-xl text-sm font-black ${i === idx ? "bg-violet-600 text-white" : saved[i] ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>{i + 1}</button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn-ghost flex-1" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← {L("Sebelum", "Prev")}</button>
            {idx < qs.length - 1 ? <button className="btn-primary flex-1" onClick={() => setIdx(idx + 1)}>{L("Seterusnya", "Next")} →</button> : <button className="btn-green flex-1" onClick={() => setConfirm(true)}>{L("Hantar", "Submit")} ✓</button>}
          </div>
          <div className="mt-2 text-center text-xs font-bold text-slate-500">✓ {L("Disimpan automatik", "Auto-saved")} · {answeredCount}/{qs.length} {L("dijawab", "answered")}</div>
          {idx < qs.length - 1 && <button className="mt-3 w-full text-sm font-bold text-violet-600" onClick={() => setConfirm(true)}>{L("Hantar sekarang", "Submit now")}</button>}
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/60 p-4">
          <div className="card !bg-white max-w-sm p-6 text-center">
            <div className="text-5xl">📮</div>
            <h3 className="mt-2 text-xl font-black">{L("Hantar peperiksaan?", "Submit exam?")}</h3>
            {answeredCount < qs.length && <p className="mt-1 font-bold text-amber-700">{qs.length - answeredCount} {L("soalan belum dijawab", "questions unanswered")}</p>}
            <div className="mt-4 flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => setConfirm(false)}>{L("Semak semula", "Go back")}</button>
              <button className="btn-green flex-1" onClick={() => { setConfirm(false); finish(); }}>{L("Hantar", "Submit")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const CHEERS: [string, string][] = [["🎉 Hebat!", "🎉 Awesome!"], ["🌟 Syabas!", "🌟 Great Job!"], ["🚀 Bagus sekali!", "🚀 Fantastic!"], ["🏅 Tepat sekali!", "🏅 Spot on!"]];
function cheer(i: number, L: (a: string, b: string) => string) { const c = CHEERS[i % CHEERS.length]; return L(c[0], c[1]); }

/** A little star burst for a correct answer. */
function Burst() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 2 * Math.PI;
        return <span key={i} className="absolute animate-burst text-2xl" style={{ ["--bx" as any]: `${Math.cos(a) * 110}px`, ["--by" as any]: `${Math.sin(a) * 60 - 20}px` }}>{i % 2 ? "⭐" : "✨"}</span>;
      })}
    </div>
  );
}

function fmt(ans: string, q: { type?: string; lang?: string; options?: string[]; join?: string }, L: (a: string, b: string) => string) {
  if (q.type === "tf") return ans === "true" ? (q.lang === "en" ? "True" : "Betul") : ans === "false" ? (q.lang === "en" ? "False" : "Salah") : ans;
  if (q.type === "match" && ans.startsWith("{")) {
    try { return Object.entries(JSON.parse(ans)).map(([a, b]) => `${a} → ${b}`).join(" · "); } catch { return ans; }
  }
  if (q.type === "order" && ans.startsWith("[")) {
    try { return (JSON.parse(ans) as string[]).join(q.join ?? (q.options && q.options.some((o) => / /.test(o)) ? " → " : " ")); } catch { return ans; }
  }
  if (q.type === "spot" && /^\d+$/.test(ans) && q.options) return q.options[Number(ans)] ?? ans;
  return ans || L("(tiada jawapan)", "(no answer)");
}

const COLORS = ["bg-sky-200", "bg-amber-200", "bg-pink-200", "bg-lime-200", "bg-violet-200", "bg-orange-200"];

function QuestionInput({ q, disabled, onAnswer, selected, exam, feedback }: { q: PublicQuestion; disabled: boolean; onAnswer: (a: string) => void; selected?: string; exam: boolean; feedback: any }) {
  const { L } = useLang();
  const [text, setText] = useState(exam && q.type === "fill" ? selected || "" : "");
  const [pairs, setPairs] = useState<Record<string, string>>(() => { try { return selected && q.type === "match" ? JSON.parse(selected) : {}; } catch { return {}; } });
  const [pickLeft, setPickLeft] = useState<string | null>(null);

  const stateFor = (opt: string) => {
    if (!feedback) return selected === opt ? "bg-violet-600 text-white shadow-[0_5px_0_#4c1d95]" : "bg-indigo-50 hover:bg-indigo-100 shadow-[0_5px_0_#c7d2fe]";
    if (opt === feedback.correctAnswer) return "bg-emerald-500 text-white shadow-[0_5px_0_#047857]";
    if (opt === feedback.given) return "bg-rose-500 text-white animate-shake";
    return "bg-slate-100 opacity-60";
  };

  if (q.type === "mcq") {
    const pictures = !!(q.opt?.some(Boolean) || q.optImg?.some(Boolean));
    return (
      <div className={`grid gap-3 ${pictures ? "grid-cols-2" : "sm:grid-cols-2"}`}>
        {q.options.map((o, i) => (
          <button key={o} disabled={disabled} onClick={() => onAnswer(o)} data-testid="option" className={`btn min-h-16 text-lg ${pictures ? "flex-col justify-center gap-2 text-center" : "justify-start text-left"} ${stateFor(o)}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/60 text-sm text-indigo-900 ${pictures ? "self-start" : ""}`}>{"ABCDEF"[i]}</span>
            {q.opt?.[i] && <span className="pointer-events-none block w-full rounded-xl bg-white p-1"><Visual v={q.opt[i]!} small /></span>}
            {q.optImg?.[i] && <img src={q.optImg[i]!} alt="" className="pointer-events-none max-h-28 rounded-xl object-contain" loading="lazy" />}
            <span>{o}</span>
          </button>
        ))}
      </div>
    );
  }
  if (q.type === "tf") {
    const opts: [string, string][] = [["true", q.lang === "en" ? "✔ True" : "✔ Betul"], ["false", q.lang === "en" ? "✘ False" : "✘ Salah"]];
    return (
      <div className="grid grid-cols-2 gap-3">
        {opts.map(([v, label]) => <button key={v} disabled={disabled} onClick={() => onAnswer(v)} className={`btn min-h-20 text-2xl ${stateFor(v)}`}>{label}</button>)}
      </div>
    );
  }
  if (q.type === "fill")
    return (
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onAnswer(text.trim()); }} className="space-y-3">
        {q.hint && <div className="text-center text-2xl font-black tracking-[0.3em] text-violet-500">{q.hint}</div>}
        <input autoFocus disabled={disabled} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => exam && text.trim() && text.trim() !== selected && onAnswer(text.trim())}
          className="input text-center text-2xl font-black" placeholder={L("Taip jawapan…", "Type your answer…")} autoCapitalize="none" autoComplete="off" />
        {!exam && <button disabled={disabled || !text.trim()} className="btn-primary w-full">{L("Semak", "Check")} ✓</button>}
        {exam && <button disabled={disabled || !text.trim()} className="btn-ghost w-full">{L("Simpan jawapan", "Save answer")}</button>}
      </form>
    );
  if (q.type === "order") return <OrderInput q={q} disabled={disabled} onAnswer={onAnswer} selected={selected} exam={exam} feedback={feedback} />;
  if (q.type === "spot") return <SpotInput q={q} disabled={disabled} onAnswer={onAnswer} selected={selected} exam={exam} feedback={feedback} />;
  if (q.type === "numberline") return <LineInput q={q} disabled={disabled} onAnswer={onAnswer} selected={selected} exam={exam} feedback={feedback} />;
  // match
  const right = q.right || [];
  const usedRight = new Set(Object.values(pairs));
  const colorOf = (left: string) => COLORS[q.options.indexOf(left) % COLORS.length];
  const leftOfRight = (r: string) => Object.entries(pairs).find(([, v]) => v === r)?.[0];
  function tapRight(r: string) {
    if (!pickLeft) return;
    const next = { ...pairs };
    for (const [k, v] of Object.entries(next)) if (v === r) delete next[k];
    next[pickLeft] = r;
    setPairs(next);
    setPickLeft(q.options.find((l) => !next[l]) || null);
    if (exam && Object.keys(next).length === q.options.length) onAnswer(JSON.stringify(next));
  }
  return (
    <div>
      <p className="mb-3 text-sm font-bold text-slate-500">{L("Ketik item di kiri, kemudian padanannya di kanan.", "Tap an item on the left, then its match on the right.")}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {q.options.map((l, i) => (
            <button key={l} disabled={disabled} onClick={() => setPickLeft(l)} className={`btn w-full justify-start text-left ${pairs[l] ? colorOf(l) : "bg-indigo-50"} ${pickLeft === l ? "ring-4 ring-violet-500" : ""}`}>
              {q.matchVis?.[i] && <span className="pointer-events-none block w-20 shrink-0 rounded-lg bg-white p-0.5 sm:w-24"><Visual v={q.matchVis[i]!} small /></span>}
              <span>{l}</span>
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {right.map((r) => {
            const l = leftOfRight(r);
            return <button key={r} disabled={disabled || !pickLeft} onClick={() => tapRight(r)} className={`btn w-full justify-start text-left ${l ? colorOf(l) : usedRight.has(r) ? "" : "bg-white shadow-[0_4px_0_#c7d2fe]"}`}>{r}</button>;
          })}
        </div>
      </div>
      {!exam && <button disabled={disabled || Object.keys(pairs).length < q.options.length} onClick={() => onAnswer(JSON.stringify(pairs))} className="btn-primary mt-4 w-full">{L("Semak", "Check")} ✓</button>}
      {feedback && !feedback.correct && <p className="mt-2 text-sm font-bold text-emerald-700">✔ {feedback.correctAnswer}</p>}
    </div>
  );
}

type InputProps = { q: PublicQuestion; disabled: boolean; onAnswer: (a: string) => void; selected?: string; exam: boolean; feedback: any };

/**
 * Put items in order (sentence building, ordering numbers, sequencing steps).
 * Touch: tap an item to place it next, tap a placed item to send it back.
 * Mouse: the same, or drag items into the answer row and between places.
 */
function OrderInput({ q, disabled, onAnswer, selected, exam, feedback }: InputProps) {
  const { L } = useLang();
  const items = q.options;
  const initial = (() => {
    try {
      const prev = selected ? (JSON.parse(selected) as string[]) : [];
      const used = new Set<number>();
      return prev.map((t) => { const i = items.findIndex((x, k) => x === t && !used.has(k)); used.add(i); return i; }).filter((i) => i >= 0);
    } catch { return []; }
  })();
  const [placed, setPlaced] = useState<number[]>(initial);
  const drag = useRef<{ from: "pool" | "slot"; i: number } | null>(null);
  const pool = items.map((_, i) => i).filter((i) => !placed.includes(i));
  const full = placed.length === items.length;
  const sentence = items.some((o) => !/^[\d\s.,]+$/.test(o)) && !items.some((o) => o.split(" ").length > 3);

  function update(next: number[]) {
    setPlaced(next);
    if (exam && next.length === items.length) onAnswer(JSON.stringify(next.map((i) => items[i])));
  }
  const place = (i: number, at = placed.length) => { if (disabled) return; sfx.click(); const n = placed.filter((x) => x !== i); n.splice(Math.min(at, n.length), 0, i); update(n); };
  const unplace = (i: number) => { if (disabled) return; sfx.click(); update(placed.filter((x) => x !== i)); };
  const onDropAt = (at: number) => { const d = drag.current; drag.current = null; if (!d) return; place(d.i, at); };
  const chip = "btn min-h-14 px-4 text-lg font-black";

  return (
    <div data-testid="order">
      <p className="mb-2 text-sm font-bold text-slate-500">{L("Ketik (atau seret) mengikut urutan yang betul. Ketik sekali lagi untuk alih semula.", "Tap (or drag) the items in the right order. Tap again to take one back.")}</p>
      <div className={`flex min-h-20 flex-wrap items-center gap-2 rounded-2xl border-4 border-dashed p-3 transition ${full ? "border-violet-300 bg-violet-50" : "border-indigo-200 bg-white"}`}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onDropAt(placed.length); }} data-testid="order-answer">
        {placed.length === 0 && <span className="text-sm font-bold text-slate-400">{L("Jawapan kamu di sini", "Your answer goes here")}</span>}
        {placed.map((i, k) => (
          <button key={i} type="button" draggable={!disabled} disabled={disabled} onDragStart={() => (drag.current = { from: "slot", i })}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDropAt(k); }}
            onClick={() => unplace(i)} className={`${chip} animate-pop bg-violet-600 text-white shadow-[0_4px_0_#4c1d95]`} data-testid="order-placed">
            {!sentence && <span className="mr-1 text-xs opacity-70">{k + 1}.</span>}{items[i]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const d = drag.current; drag.current = null; if (d?.from === "slot") unplace(d.i); }}>
        {pool.map((i) => (
          <button key={i} type="button" draggable={!disabled} disabled={disabled} onDragStart={() => (drag.current = { from: "pool", i })} onClick={() => place(i)}
            className={`${chip} bg-indigo-50 shadow-[0_4px_0_#c7d2fe] hover:bg-indigo-100`} data-testid="order-item">{items[i]}</button>
        ))}
      </div>
      {!exam && (
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-ghost" disabled={disabled || !placed.length} onClick={() => update([])}>↺ {L("Semula", "Reset")}</button>
          <button type="button" className="btn-primary flex-1" disabled={disabled || !full} onClick={() => onAnswer(JSON.stringify(placed.map((i) => items[i])))} data-testid="check">{L("Semak", "Check")} ✓</button>
        </div>
      )}
      {feedback && !feedback.correct && <p className="mt-2 text-sm font-bold text-emerald-700">✔ {feedback.correctAnswer}</p>}
    </div>
  );
}

/** Tap the part that is wrong (spelling, grammar, punctuation, a wrong step...). */
function SpotInput({ q, disabled, onAnswer, selected, exam, feedback }: InputProps) {
  const { L } = useLang();
  const [pick, setPick] = useState<number | null>(selected !== undefined && /^\d+$/.test(selected) ? Number(selected) : null);
  const right = feedback ? q.options.indexOf(feedback.correctAnswer) : -1;
  return (
    <div data-testid="spot">
      <p className="mb-3 text-sm font-bold text-slate-500">{L("Ketik bahagian yang salah.", "Tap the part that is wrong.")}</p>
      <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 text-xl leading-relaxed ring-2 ring-indigo-100">
        {q.options.map((t, i) => {
          const st = feedback ? (i === right ? "bg-emerald-500 text-white" : i === pick ? "bg-rose-500 text-white animate-shake" : "bg-slate-50") : pick === i ? "bg-violet-600 text-white ring-4 ring-violet-300" : "bg-indigo-50 hover:bg-indigo-100";
          return (
            <button key={i} type="button" disabled={disabled} onClick={() => { setPick(i); sfx.click(); if (exam) onAnswer(String(i)); }}
              className={`rounded-xl px-3 py-2 font-bold transition ${st}`} data-testid="spot-part">{t}</button>
          );
        })}
      </div>
      {!exam && <button type="button" className="btn-primary mt-4 w-full" disabled={disabled || pick === null} onClick={() => onAnswer(String(pick))} data-testid="check">{L("Semak", "Check")} ✓</button>}
    </div>
  );
}

/** Tap the right place on a number line. */
function LineInput({ q, disabled, onAnswer, selected, exam }: InputProps) {
  const { L } = useLang();
  const [pick, setPick] = useState<number | null>(selected ? Number(selected) : null);
  if (!q.line) return null;
  return (
    <div data-testid="numberline">
      <p className="mb-2 text-sm font-bold text-slate-500">{L("Ketik titik yang betul pada garis nombor.", "Tap the right point on the number line.")}</p>
      <div className="rounded-2xl bg-white p-2 ring-2 ring-indigo-100">
        <NumberLineSvg {...q.line} pick={pick} onPick={disabled ? undefined : (v) => { setPick(v); sfx.click(); if (exam) onAnswer(String(v)); }} />
      </div>
      {pick !== null && <p className="mt-2 text-center text-lg font-black text-violet-700">{L("Pilihan kamu", "Your choice")}: {pick}</p>}
      {!exam && <button type="button" className="btn-primary mt-3 w-full" disabled={disabled || pick === null} onClick={() => onAnswer(String(pick))} data-testid="check">{L("Semak", "Check")} ✓</button>}
    </div>
  );
}

function MemoryGame({ s, onDone }: { s: any; onDone: (r: any) => void }) {
  const { L } = useLang();
  const fx = useFx();
  const { applyResult, refresh } = useStudent();
  const cards = useMemo(() => {
    const c = (s.vocab as any[]).flatMap((v, i) => [{ k: i, face: `${v.emoji} ${v.en}` }, { k: i, face: v.ms }]);
    return c.map((x, i) => ({ ...x, id: i })).sort(() => Math.random() - 0.5);
  }, [s.vocab]);
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);

  function flip(i: number) {
    if (open.length === 2 || open.includes(i) || done.has(cards[i].k)) return;
    sfx.click();
    const o = [...open, i];
    setOpen(o);
    if (o.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = o;
      if (cards[a].k === cards[b].k) {
        sfx.correct();
        const nd = new Set(done).add(cards[a].k);
        setTimeout(() => { setDone(nd); setOpen([]); if (nd.size === s.vocab.length) complete(moves + 1); }, 400);
      } else setTimeout(() => setOpen([]), 900);
    }
  }
  async function complete(m: number) {
    try {
      const r = await api(`/session/${s.id}/finish`, { body: { moves: m } });
      applyResult(r); fx.confetti(); await refresh(); onDone(r);
    } catch (e: any) { fx.toast(e.message, "error"); }
  }
  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black">🧠 {L("Permainan Ingatan", "Memory Cards")}</h1>
          <span className="chip bg-indigo-100">{L("Langkah", "Moves")}: {moves}</span>
        </div>
        <p className="text-slate-600">{L("Padankan perkataan Inggeris dengan maksud Bahasa Melayu.", "Match each English word with its Malay meaning.")}</p>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {cards.map((c, i) => {
            const shown = open.includes(i) || done.has(c.k);
            return (
              <button key={c.id} onClick={() => flip(i)} className={`flex aspect-[4/3] items-center justify-center rounded-2xl p-2 text-center text-sm font-black transition sm:text-base ${done.has(c.k) ? "bg-emerald-200" : shown ? "bg-white shadow-lg" : "bg-gradient-to-br from-violet-500 to-fuchsia-500 text-3xl text-white shadow-[0_5px_0_#6b21a8]"}`}>
                {shown ? c.face : "?"}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Result({ r }: { r: any }) {
  const { L } = useLang();
  const router = useRouter();
  const [showAll, setShowAll] = useState(false);
  const stars = r.score >= 90 ? 3 : r.score >= 60 ? 2 : r.score > 0 ? 1 : 0;
  const reviewList = showAll ? r.review : r.review.filter((x: any) => !x.correct);
  const isMemory = r.kind === "game:memory";
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card animate-pop p-6 text-center">
        <div className="text-6xl">{r.score === 100 ? "🏆" : r.score >= 60 ? "🎉" : "💪"}</div>
        <div className="mt-2 text-4xl">{[0, 1, 2].map((i) => <span key={i} className={i < stars ? "" : "opacity-20 grayscale"}>⭐</span>)}</div>
        {!isMemory && <div className="mt-2 text-6xl font-black text-violet-600">{r.score ?? 0}%</div>}
        <p className="mt-1 text-lg font-bold text-slate-600">
          {r.score === 100 ? L("Sempurna! Kamu memang hebat!", "Perfect! You're amazing!") : r.score >= 60 ? L("Syabas! Kerja yang bagus!", "Well done! Great work!") : L("Usaha yang baik! Setiap cubaan menjadikan kamu lebih pandai.", "Good effort! Every try makes you smarter.")}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {!isMemory && <Box label={L("Betul", "Correct")} value={r.correct} c="bg-emerald-50 text-emerald-700" />}
          {!isMemory && <Box label={L("Salah", "Incorrect")} value={r.incorrect} c="bg-rose-50 text-rose-700" />}
          <Box label={L("Syiling", "Coins")} value={`+${r.coinsEarned}`} c="bg-amber-50 text-amber-700" />
          <Box label="XP" value={`+${r.xpEarned}`} c="bg-violet-50 text-violet-700" />
        </div>
        {r.durationSec != null && <p className="mt-2 text-sm font-bold text-slate-500">⏱️ {Math.floor(r.durationSec / 60)}m {r.durationSec % 60}s</p>}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button onClick={() => router.push("/play")} className="btn-ghost flex-1">🏠 {L("Utama", "Home")}</button>
          <button onClick={() => router.push(r.mode === "exam" ? "/play/exams" : r.mode === "practice" ? "/play/learn" : "/play/challenges")} className="btn-primary flex-1">🔁 {L("Main lagi", "Play again")}</button>
        </div>
      </div>
      {!isMemory && r.review.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black">🔍 {showAll ? L("Semua jawapan", "All answers") : L("Semak jawapan salah", "Review incorrect answers")}</h2>
            <button className="text-sm font-bold text-violet-600" onClick={() => setShowAll(!showAll)}>{showAll ? L("Salah sahaja", "Incorrect only") : L("Tunjuk semua", "Show all")}</button>
          </div>
          {reviewList.length === 0 && <p className="mt-3 font-bold text-emerald-600">🎯 {L("Tiada jawapan salah!", "No incorrect answers!")}</p>}
          <div className="mt-3 space-y-3">
            {reviewList.map((x: any) => (
              <div key={x.idx} className={`rounded-2xl border-l-8 p-3 ${x.correct ? "border-emerald-400 bg-emerald-50" : "border-rose-400 bg-rose-50"}`}>
                <div className="text-xs font-bold text-slate-500">#{x.idx + 1} · {x.topic}</div>
                <div className="font-black">{x.question}</div>
                <div className="mt-1 text-sm"><b>{L("Jawapan kamu", "Your answer")}:</b> {fmt(x.yourAnswer, x, L)}</div>
                {!x.correct && <div className="text-sm text-emerald-700"><b>{L("Jawapan betul", "Correct answer")}:</b> {fmt(x.correctAnswer, x, L)}</div>}
                {x.explanation && <div className="mt-1 text-sm text-slate-600">💡 {x.explanation}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Box({ label, value, c }: { label: string; value: React.ReactNode; c: string }) {
  return <div className={`rounded-2xl p-3 ${c}`}><div className="text-2xl font-black">{value}</div><div className="text-xs font-bold">{label}</div></div>;
}
