"use client";
// Draws a question picture from its spec (src/lib/qformat.ts) as SVG, so the picture is
// always exact: the number of objects drawn is the number in the data. Scales to any
// screen (viewBox + width 100%). Generic shapes, emoji objects and generic money only.
import type { ReactNode } from "react";
import type { Visual as V } from "@/lib/qformat";

const INK = "#1e1b4b", SOFT = "#c7d2fe", FILL = "#a78bfa", WARM = "#fbbf24", LINE = "#6366f1";

function Svg({ w, h, children, small, label }: { w: number; h: number; children: ReactNode; small?: boolean; label?: string }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label || "Gambar soalan / question picture"} className="mx-auto block h-auto w-full"
      style={{ maxWidth: small ? Math.min(w, 220) : Math.min(w * 1.6, 640), maxHeight: small ? 130 : 340 }} fontFamily="inherit">
      {children}
    </svg>
  );
}
const Emo = ({ x, y, e, s = 34 }: { x: number; y: number; e: string; s?: number }) => (
  <text x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="central">{e}</text>
);

/** Positions for n objects in rows of `per`, cell size c. */
function gridPos(n: number, per: number, c: number, ox = 0, oy = 0) {
  return Array.from({ length: n }, (_, i) => ({ x: ox + (i % per) * c + c / 2, y: oy + Math.floor(i / per) * c + c / 2 }));
}

function Count({ v, small }: { v: Extract<V, { k: "count" }>; small?: boolean }) {
  const c = 46, per = v.frame ? 5 : 5;
  let y = 6;
  const parts: ReactNode[] = [];
  let maxCols = 1;
  v.items.forEach((it, gi) => {
    const rows = Math.max(1, Math.ceil(it.n / per));
    if (v.frame) {
      const fr = Math.max(2, rows);
      for (let r = 0; r < fr; r++) for (let col = 0; col < per; col++)
        parts.push(<rect key={`f${gi}-${r}-${col}`} x={6 + col * c} y={y + r * c} width={c} height={c} fill="#fff" stroke={SOFT} strokeWidth={2} />);
    }
    gridPos(it.n, per, c, 6, y).forEach((p, i) => parts.push(<Emo key={`${gi}-${i}`} x={p.x} y={p.y} e={it.e} />));
    maxCols = Math.max(maxCols, Math.min(per, Math.max(it.n, v.frame ? per : 1)));
    y += (v.frame ? Math.max(2, rows) : rows) * c + 14;
  });
  return <Svg w={maxCols * c + 12} h={y} small={small}>{parts}</Svg>;
}

function Add({ v, small }: { v: Extract<V, { k: "add" }>; small?: boolean }) {
  const c = 40, per = 5;
  const rowsA = Math.max(1, Math.ceil(v.a / per)), rowsB = Math.max(1, Math.ceil(v.b / per));
  if (v.op === "-") {
    const pos = gridPos(v.a, per, c, 6, 6);
    return (
      <Svg w={per * c + 12} h={rowsA * c + 12} small={small}>
        {pos.map((p, i) => (
          <g key={i}>
            <Emo x={p.x} y={p.y} e={v.e} s={30} />
            {i >= v.a - v.b && <path d={`M${p.x - 15} ${p.y - 15} L${p.x + 15} ${p.y + 15} M${p.x + 15} ${p.y - 15} L${p.x - 15} ${p.y + 15}`} stroke="#e11d48" strokeWidth={4} strokeLinecap="round" />}
          </g>
        ))}
      </Svg>
    );
  }
  const wA = Math.min(per, Math.max(1, v.a)) * c, wB = Math.min(per, Math.max(1, v.b)) * c;
  const h = Math.max(rowsA, rowsB) * c + 12;
  return (
    <Svg w={wA + wB + 70} h={h} small={small}>
      <rect x={2} y={2} width={wA + 8} height={rowsA * c + 8} rx={14} fill="#eef2ff" />
      {gridPos(v.a, per, c, 6, 6).map((p, i) => <Emo key={"a" + i} x={p.x} y={p.y} e={v.e} s={30} />)}
      <text x={wA + 35} y={h / 2} fontSize={40} fontWeight={900} textAnchor="middle" dominantBaseline="central" fill={INK}>+</text>
      <rect x={wA + 58} y={2} width={wB + 8} height={rowsB * c + 8} rx={14} fill="#fef3c7" />
      {gridPos(v.b, per, c, wA + 62, 6).map((p, i) => <Emo key={"b" + i} x={p.x} y={p.y} e={v.e2 || v.e} s={30} />)}
    </Svg>
  );
}

function Plates({ g, n, e, small, items }: { g: number; n: number; e: string; small?: boolean; items?: ReactNode }) {
  const per = Math.min(g, 4), r = n > 6 ? 62 : 52, cw = r * 2 + 14;
  const rows = Math.ceil(g / per);
  const top = items ? 70 : 0;
  return (
    <Svg w={per * cw + 10} h={rows * cw + top + 6} small={small}>
      {items}
      {Array.from({ length: g }, (_, i) => {
        const cx = 5 + (i % per) * cw + cw / 2, cy = top + Math.floor(i / per) * cw + cw / 2;
        const inner = gridPos(n, n > 4 ? 3 : 2, 30, cx - (n > 4 ? 45 : 30), cy - Math.ceil(n / (n > 4 ? 3 : 2)) * 15);
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={SOFT} strokeWidth={4} />
            {inner.map((p, j) => <Emo key={j} x={p.x} y={p.y} e={e} s={24} />)}
          </g>
        );
      })}
    </Svg>
  );
}

function Fraction({ v, small }: { v: Extract<V, { k: "fraction" }>; small?: boolean }) {
  const { parts, shaded } = v;
  if (v.shape === "circle") {
    const R = 80, cx = 90, cy = 90;
    if (parts === 1) return <Svg w={180} h={180} small={small}><circle cx={cx} cy={cy} r={R} fill={shaded ? FILL : "#fff"} stroke={INK} strokeWidth={3} /></Svg>;
    return (
      <Svg w={180} h={180} small={small}>
        {Array.from({ length: parts }, (_, i) => {
          const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const d = `M${cx} ${cy} L${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)} A${R} ${R} 0 ${large} 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)} Z`;
          return <path key={i} d={d} fill={i < shaded ? FILL : "#fff"} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
        })}
      </Svg>
    );
  }
  const cols = v.shape === "bar" ? parts : parts > 6 && parts % 2 === 0 ? parts / 2 : parts;
  const rows = Math.ceil(parts / cols);
  const cw = v.shape === "bar" ? Math.min(60, 360 / parts) : 54, ch = v.shape === "bar" ? 50 : 54;
  return (
    <Svg w={cols * cw + 8} h={rows * ch + 8} small={small}>
      {Array.from({ length: parts }, (_, i) => (
        <rect key={i} x={4 + (i % cols) * cw} y={4 + Math.floor(i / cols) * ch} width={cw} height={ch} fill={i < shaded ? FILL : "#fff"} stroke={INK} strokeWidth={3} />
      ))}
    </Svg>
  );
}

function FracSet({ v, small }: { v: Extract<V, { k: "fracset" }>; small?: boolean }) {
  const per = Math.min(v.n, 6), c = 48;
  return (
    <Svg w={per * c + 12} h={Math.ceil(v.n / per) * c + 12} small={small}>
      {gridPos(v.n, per, c, 6, 6).map((p, i) => (
        <g key={i}>
          {i < v.marked && <circle cx={p.x} cy={p.y} r={22} fill="#fde68a" stroke="#f59e0b" strokeWidth={3} />}
          <Emo x={p.x} y={p.y} e={v.e} s={28} />
        </g>
      ))}
    </Svg>
  );
}

/** One shape drawn inside a 120×120 box. */
function shapePath(name: string): ReactNode {
  const st = { fill: "#ddd6fe", stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };
  const reg = (n: number, r = 50, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => `${60 + r * Math.cos(rot + (i * 2 * Math.PI) / n)},${60 + r * Math.sin(rot + (i * 2 * Math.PI) / n)}`).join(" ");
  const faint = { fill: "none", stroke: INK, strokeWidth: 2, strokeDasharray: "5 4" };
  switch (name) {
    case "segi empat sama": return <rect x={15} y={15} width={90} height={90} {...st} />;
    case "segi empat tepat": return <rect x={5} y={30} width={110} height={60} {...st} />;
    case "segi tiga": return <polygon points="60,10 112,105 8,105" {...st} />;
    case "bulatan": return <circle cx={60} cy={60} r={50} {...st} />;
    case "oval": return <ellipse cx={60} cy={60} rx={55} ry={35} {...st} />;
    case "semi bulatan": return <path d="M10 85 A50 50 0 0 1 110 85 Z" {...st} />;
    case "pentagon": return <polygon points={reg(5)} {...st} />;
    case "heksagon": return <polygon points={reg(6, 52, 0)} {...st} />;
    case "oktagon": return <polygon points={reg(8, 52, Math.PI / 8)} {...st} />;
    case "lelayang": return <polygon points="60,8 95,45 60,112 25,45" {...st} />;
    case "trapezium": return <polygon points="35,25 85,25 115,95 5,95" {...st} />;
    case "kubus": return <g><polygon points="20,40 75,40 75,95 20,95" {...st} /><polygon points="20,40 45,18 100,18 75,40" {...st} fill="#ede9fe" /><polygon points="75,40 100,18 100,73 75,95" {...st} fill="#c4b5fd" /></g>;
    case "kuboid": return <g><polygon points="8,48 88,48 88,98 8,98" {...st} /><polygon points="8,48 32,26 112,26 88,48" {...st} fill="#ede9fe" /><polygon points="88,48 112,26 112,76 88,98" {...st} fill="#c4b5fd" /></g>;
    case "silinder": return <g><path d="M25 25 L25 95 A35 12 0 0 0 95 95 L95 25" {...st} /><ellipse cx={60} cy={25} rx={35} ry={12} {...st} fill="#ede9fe" /></g>;
    case "kon": return <g><path d="M60 10 L22 92 A38 13 0 0 0 98 92 Z" {...st} /><path d="M22 92 A38 13 0 0 1 98 92" {...faint} /></g>;
    case "sfera": return <g><circle cx={60} cy={60} r={48} {...st} /><ellipse cx={60} cy={60} rx={48} ry={14} {...faint} /></g>;
    case "hemisfera": return <g><path d="M12 55 A48 48 0 0 0 108 55 Z" {...st} /><ellipse cx={60} cy={55} rx={48} ry={14} {...st} fill="#ede9fe" /></g>;
    case "piramid": return <g><polygon points="15,92 75,92 105,72 60,10" {...st} /><path d="M60 10 L75 92" {...st} fill="none" /><path d="M15 92 L45 72 L105 72 M45 72 L60 10" {...faint} /></g>;
    case "prisma": return <g><polygon points="10,95 50,95 30,55" {...st} /><polygon points="30,55 90,25 110,65 50,95" {...st} fill="#c4b5fd" /><path d="M10 95 L70 65 L110 65 M70 65 L90 25" {...faint} /></g>;
    default: return <text x={60} y={60} textAnchor="middle">?</text>;
  }
}
function Shapes({ list, small }: { list: string[]; small?: boolean }) {
  return (
    <Svg w={list.length * 135} h={150} small={small}>
      {list.map((s, i) => (
        <g key={i} transform={`translate(${i * 135 + 7},0)`}>
          {shapePath(s)}
          {list.length > 1 && <text x={60} y={140} textAnchor="middle" fontWeight={900} fontSize={20} fill={INK}>{"ABCDEF"[i]}</text>}
        </g>
      ))}
    </Svg>
  );
}

function Clock({ v, small }: { v: Extract<V, { k: "clock" }>; small?: boolean }) {
  if (v.digital) {
    return (
      <Svg w={220} h={90} small={small}>
        <rect x={4} y={4} width={212} height={82} rx={16} fill={INK} />
        <text x={110} y={46} fill="#86efac" fontSize={48} fontWeight={900} textAnchor="middle" dominantBaseline="central" fontFamily="ui-monospace, monospace">{String(v.h).padStart(2, "0")}:{String(v.m).padStart(2, "0")}</text>
      </Svg>
    );
  }
  const cx = 100, cy = 100, hA = (((v.h % 12) + v.m / 60) * 30 - 90) * (Math.PI / 180), mA = (v.m * 6 - 90) * (Math.PI / 180);
  return (
    <Svg w={200} h={200} small={small}>
      <circle cx={cx} cy={cy} r={94} fill="#fff" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 - 90) * (Math.PI / 180), big = i % 5 === 0;
        return <line key={i} x1={cx + (big ? 78 : 84) * Math.cos(a)} y1={cy + (big ? 78 : 84) * Math.sin(a)} x2={cx + 89 * Math.cos(a)} y2={cy + 89 * Math.sin(a)} stroke={INK} strokeWidth={big ? 3 : 1} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * 30 - 90) * (Math.PI / 180);
        return <text key={i} x={cx + 64 * Math.cos(a)} y={cy + 64 * Math.sin(a)} fontSize={18} fontWeight={800} textAnchor="middle" dominantBaseline="central" fill={INK}>{i + 1}</text>;
      })}
      <line x1={cx} y1={cy} x2={cx + 45 * Math.cos(hA)} y2={cy + 45 * Math.sin(hA)} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={cx + 72 * Math.cos(mA)} y2={cy + 72 * Math.sin(mA)} stroke="#e11d48" strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill={INK} />
    </Svg>
  );
}

function Ruler({ v, small }: { v: Extract<V, { k: "ruler" }>; small?: boolean }) {
  const max = v.max ?? 15, u = 36, x0 = 16, start = v.start ?? 0;
  const W = max * u + 32;
  return (
    <Svg w={W} h={130} small={small}>
      {/* object: a pencil from start to start + len */}
      <rect x={x0 + start * u} y={18} width={Math.max(4, v.len * u - 22)} height={26} fill={WARM} stroke={INK} strokeWidth={2} />
      <polygon points={`${x0 + (start + v.len) * u - 22},18 ${x0 + (start + v.len) * u},31 ${x0 + (start + v.len) * u - 22},44`} fill="#fde68a" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      {v.e && <Emo x={x0 + start * u + 18} y={31} e={v.e} s={22} />}
      <line x1={x0 + start * u} y1={46} x2={x0 + start * u} y2={62} stroke="#e11d48" strokeWidth={2} strokeDasharray="3 2" />
      <line x1={x0 + (start + v.len) * u} y1={46} x2={x0 + (start + v.len) * u} y2={62} stroke="#e11d48" strokeWidth={2} strokeDasharray="3 2" />
      <rect x={4} y={62} width={W - 8} height={56} rx={6} fill="#fef9c3" stroke={INK} strokeWidth={2} />
      {Array.from({ length: max * 10 + 1 }, (_, i) => {
        const x = x0 + (i / 10) * u, big = i % 10 === 0, mid = i % 5 === 0;
        return <line key={i} x1={x} y1={62} x2={x} y2={62 + (big ? 24 : mid ? 16 : 9)} stroke={INK} strokeWidth={big ? 2 : 1} />;
      })}
      {Array.from({ length: max + 1 }, (_, i) => <text key={i} x={x0 + i * u} y={102} fontSize={15} fontWeight={800} textAnchor="middle" fill={INK}>{i}</text>)}
      <text x={W - 14} y={112} fontSize={11} textAnchor="end" fill={INK}>cm</text>
    </Svg>
  );
}

/** "Nice" major tick step for a scale up to max (about 4–10 labels). */
function niceStep(max: number) {
  const raw = max / 8, p = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}
/** Major (labelled) and minor ticks; with `minor` given, the reading always falls on a tick. */
function ticks(max: number, minor: number | undefined, per: number) {
  if (!minor) { const step = niceStep(max); return { step, minor: step / per }; }
  const n = Math.round(max / minor), every = n <= 10 ? 1 : n <= 20 ? 2 : 5;
  return { step: minor * every, minor };
}
const num = (n: number) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)));

function Scale({ v, small }: { v: Extract<V, { k: "scale" }>; small?: boolean }) {
  const cx = 120, cy = 150, R = 92;
  const { step, minor } = ticks(v.max, v.minor, 5);
  const ang = (val: number) => Math.PI + (val / v.max) * Math.PI; // left (0) to right (max), across the top
  const a = ang(v.value);
  return (
    <Svg w={240} h={190} small={small}>
      <rect x={30} y={8} width={180} height={18} rx={9} fill="#cbd5e1" stroke={INK} strokeWidth={2} />
      {v.e && <Emo x={120} y={2} e={v.e} s={30} />}
      <rect x={110} y={26} width={20} height={20} fill="#94a3b8" />
      <path d={`M${cx - R - 14} ${cy} A${R + 14} ${R + 14} 0 0 1 ${cx + R + 14} ${cy} Z`} fill="#fff" stroke={INK} strokeWidth={4} />
      {Array.from({ length: Math.round(v.max / minor) + 1 }, (_, i) => {
        const val = i * minor, t = ang(val), big = Math.abs(val / step - Math.round(val / step)) < 1e-9;
        return (
          <g key={i}>
            <line x1={cx + (big ? R - 14 : R - 7) * Math.cos(t)} y1={cy + (big ? R - 14 : R - 7) * Math.sin(t)} x2={cx + R * Math.cos(t)} y2={cy + R * Math.sin(t)} stroke={INK} strokeWidth={big ? 3 : 1.5} />
            {big && <text x={cx + (R - 30) * Math.cos(t)} y={cy + (R - 30) * Math.sin(t)} fontSize={12} fontWeight={800} textAnchor="middle" dominantBaseline="central" fill={INK}>{num(val)}</text>}
          </g>
        );
      })}
      <line x1={cx} y1={cy} x2={cx + (R - 6) * Math.cos(a)} y2={cy + (R - 6) * Math.sin(a)} stroke="#e11d48" strokeWidth={4} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={7} fill={INK} />
      <text x={cx} y={cy + 24} fontSize={14} fontWeight={900} textAnchor="middle" fill={INK}>{v.unit}</text>
    </Svg>
  );
}

function Jug({ v, small }: { v: Extract<V, { k: "jug" }>; small?: boolean }) {
  const top = 20, bottom = 230, x = 60, w = 110;
  const { step, minor } = ticks(v.max, v.minor, 2);
  const y = (val: number) => bottom - (val / v.max) * (bottom - top);
  return (
    <Svg w={240} h={250} small={small}>
      <rect x={x} y={y(v.value)} width={w} height={bottom - y(v.value)} fill="#7dd3fc" opacity={0.85} />
      <path d={`M${x} ${top - 10} L${x} ${bottom} Q${x} ${bottom + 10} ${x + 10} ${bottom + 10} L${x + w - 10} ${bottom + 10} Q${x + w} ${bottom + 10} ${x + w} ${bottom} L${x + w} ${top - 10}`} fill="none" stroke={INK} strokeWidth={4} />
      {Array.from({ length: Math.round(v.max / minor) + 1 }, (_, i) => {
        const val = i * minor, big = Math.abs(val / step - Math.round(val / step)) < 1e-9;
        return (
          <g key={i}>
            <line x1={x + w} y1={y(val)} x2={x + w - (big ? 26 : 14)} y2={y(val)} stroke={INK} strokeWidth={big ? 2.5 : 1.5} />
            {big && <text x={x + w + 8} y={y(val)} fontSize={13} fontWeight={800} dominantBaseline="central" fill={INK}>{num(val)}</text>}
          </g>
        );
      })}
      <text x={x + w + 8} y={top - 16} fontSize={13} fontWeight={900} fill={INK}>{v.unit === "l" ? "ℓ" : "ml"}</text>
    </Svg>
  );
}

const NOTE_COLOR: Record<number, string> = { 100: "#3b82f6", 500: "#22c55e", 1000: "#ef4444", 2000: "#f97316", 5000: "#14b8a6", 10000: "#a855f7" };
function Money({ v, small }: { v: Extract<V, { k: "money" }>; small?: boolean }) {
  const items = [...v.items].sort((a, b) => b - a);
  const notes = items.filter((n) => n >= 100), coins = items.filter((n) => n < 100);
  const nw = 128, nh = 64, per = 3;
  const noteRows = Math.ceil(notes.length / per), coinRows = Math.ceil(coins.length / 5);
  const H = noteRows * (nh + 10) + coinRows * 66 + 10;
  return (
    <Svg w={Math.max(notes.length ? Math.min(notes.length, per) * (nw + 10) : 0, Math.min(coins.length, 5) * 66) + 10} h={H} small={small}>
      {notes.map((n, i) => {
        const x = 5 + (i % per) * (nw + 10), y = 5 + Math.floor(i / per) * (nh + 10);
        return (
          <g key={"n" + i}>
            <rect x={x} y={y} width={nw} height={nh} rx={8} fill={NOTE_COLOR[n] || "#64748b"} stroke={INK} strokeWidth={2} />
            <rect x={x + 6} y={y + 6} width={nw - 12} height={nh - 12} rx={5} fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={2} />
            <circle cx={x + nw - 26} cy={y + nh / 2} r={14} fill="#fff" fillOpacity={0.35} />
            <text x={x + 44} y={y + nh / 2} fontSize={22} fontWeight={900} fill="#fff" textAnchor="middle" dominantBaseline="central">RM{n / 100}</text>
          </g>
        );
      })}
      {coins.map((n, i) => {
        const cx = 5 + (i % 5) * 66 + 30, cy = noteRows * (nh + 10) + 5 + Math.floor(i / 5) * 66 + 30, r = n >= 50 ? 28 : n >= 20 ? 25 : 22;
        return (
          <g key={"c" + i}>
            <circle cx={cx} cy={cy} r={r} fill={n >= 50 ? "#fcd34d" : "#e2e8f0"} stroke={INK} strokeWidth={2} />
            <circle cx={cx} cy={cy} r={r - 5} fill="none" stroke={INK} strokeOpacity={0.3} />
            <text x={cx} y={cy - 4} fontSize={15} fontWeight={900} textAnchor="middle" dominantBaseline="central" fill={INK}>{n}</text>
            <text x={cx} y={cy + 12} fontSize={10} fontWeight={800} textAnchor="middle" fill={INK}>sen</text>
          </g>
        );
      })}
    </Svg>
  );
}

function Bars({ v, small }: { v: Extract<V, { k: "bars" }>; small?: boolean }) {
  const max = Math.max(...v.values, 1), step = niceStep(max), top = Math.ceil(max / step) * step;
  const L = 50, B = 210, T = v.title ? 34 : 14, bw = 54, gap = 22, W = L + v.labels.length * (bw + gap) + 10;
  const y = (val: number) => B - (val / top) * (B - T);
  return (
    <Svg w={W} h={250} small={small}>
      {v.title && <text x={W / 2} y={18} fontSize={15} fontWeight={900} textAnchor="middle" fill={INK}>{v.title}</text>}
      {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => (
        <g key={i}>
          <line x1={L} y1={y(i * step)} x2={W - 6} y2={y(i * step)} stroke={SOFT} strokeWidth={1} />
          <text x={L - 6} y={y(i * step)} fontSize={12} fontWeight={700} textAnchor="end" dominantBaseline="central" fill={INK}>{num(i * step)}</text>
        </g>
      ))}
      {v.values.map((val, i) => <rect key={i} x={L + gap / 2 + i * (bw + gap)} y={y(val)} width={bw} height={B - y(val)} rx={4} fill={["#8b5cf6", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#f97316", "#14b8a6"][i % 7]} />)}
      <line x1={L} y1={T - 4} x2={L} y2={B} stroke={INK} strokeWidth={2} />
      <line x1={L} y1={B} x2={W - 6} y2={B} stroke={INK} strokeWidth={2} />
      {v.labels.map((l, i) => <text key={i} x={L + gap / 2 + i * (bw + gap) + bw / 2} y={B + 18} fontSize={12} fontWeight={800} textAnchor="middle" fill={INK}>{l}</text>)}
      {v.unit && <text x={8} y={T - 6} fontSize={11} fontWeight={700} fill={INK}>{v.unit}</text>}
    </Svg>
  );
}

function Picto({ v, small }: { v: Extract<V, { k: "picto" }>; small?: boolean }) {
  const c = 34, L = 110, rows = v.labels.length, maxIcons = Math.max(...v.values.map((n) => Math.ceil(n / v.per)), 1);
  const W = L + maxIcons * c + 16, top = v.title ? 30 : 6;
  return (
    <Svg w={Math.max(W, 260)} h={top + rows * (c + 8) + 40} small={small}>
      {v.title && <text x={Math.max(W, 260) / 2} y={18} fontSize={15} fontWeight={900} textAnchor="middle" fill={INK}>{v.title}</text>}
      {v.labels.map((l, i) => {
        const y = top + i * (c + 8), k = v.values[i] / v.per;
        return (
          <g key={i}>
            <rect x={4} y={y} width={Math.max(W, 260) - 8} height={c + 4} rx={6} fill={i % 2 ? "#f8fafc" : "#eef2ff"} />
            <text x={12} y={y + c / 2 + 2} fontSize={14} fontWeight={800} dominantBaseline="central" fill={INK}>{l}</text>
            {Array.from({ length: Math.ceil(k) }, (_, j) => {
              const half = j + 1 > k;
              return (
                <g key={j}>
                  <clipPath id={`pc${i}-${j}`}><rect x={L + j * c} y={y} width={half ? c / 2 : c} height={c + 4} /></clipPath>
                  <g clipPath={`url(#pc${i}-${j})`}><Emo x={L + j * c + c / 2} y={y + c / 2 + 2} e={v.e} s={26} /></g>
                </g>
              );
            })}
          </g>
        );
      })}
      <text x={12} y={top + rows * (c + 8) + 22} fontSize={14} fontWeight={800} fill={INK}>{v.e} = {v.per}</text>
    </Svg>
  );
}

export function NumberLineSvg({ min, max, step, label, marks, q, jumps, pick, onPick, small }: {
  min: number; max: number; step: number; label?: number; marks?: number[]; q?: number; jumps?: [number, number][];
  pick?: number | null; onPick?: (v: number) => void; small?: boolean;
}) {
  const n = Math.round((max - min) / step), W = Math.max(420, n * 40 + 60), L = 30, R = W - 30, y = 90;
  const x = (v: number) => L + ((v - min) / (max - min)) * (R - L);
  const labelEvery = label ?? (n <= 20 ? step : step * Math.ceil(n / 10));
  const round = (v: number) => +v.toFixed(6);
  return (
    <Svg w={W} h={140} small={small} label="Garis nombor / number line">
      <line x1={L - 16} y1={y} x2={R + 16} y2={y} stroke={INK} strokeWidth={3} />
      <polygon points={`${R + 22},${y} ${R + 10},${y - 7} ${R + 10},${y + 7}`} fill={INK} />
      <polygon points={`${L - 22},${y} ${L - 10},${y - 7} ${L - 10},${y + 7}`} fill={INK} />
      {(jumps || []).map(([a, b], i) => {
        const xa = x(a), xb = x(b), mid = (xa + xb) / 2, h = Math.min(60, Math.abs(xb - xa) / 2 + 14);
        return <path key={"j" + i} d={`M${xa} ${y - 6} Q${mid} ${y - h} ${xb} ${y - 6}`} fill="none" stroke="#f97316" strokeWidth={3} markerEnd="" />;
      })}
      {Array.from({ length: n + 1 }, (_, i) => {
        const v = round(min + i * step), lab = Math.abs(round((v - min) / labelEvery) - Math.round((v - min) / labelEvery)) < 1e-6;
        const picked = pick !== undefined && pick !== null && Math.abs(pick - v) < 1e-9;
        return (
          <g key={i} onClick={onPick ? () => onPick(v) : undefined} style={onPick ? { cursor: "pointer" } : undefined} data-testid={onPick ? `tick-${v}` : undefined}>
            {onPick && <rect x={x(v) - 18} y={y - 40} width={36} height={80} fill="transparent" />}
            <line x1={x(v)} y1={y - (lab ? 12 : 8)} x2={x(v)} y2={y + (lab ? 12 : 8)} stroke={INK} strokeWidth={lab ? 3 : 2} />
            {lab && v !== q && <text x={x(v)} y={y + 32} fontSize={15} fontWeight={800} textAnchor="middle" fill={INK}>{num(v)}</text>}
            {onPick && <circle cx={x(v)} cy={y} r={picked ? 13 : 7} fill={picked ? "#7c3aed" : "#e0e7ff"} stroke={picked ? "#4c1d95" : LINE} strokeWidth={2} />}
          </g>
        );
      })}
      {(marks || []).map((m, i) => <circle key={"m" + i} cx={x(m)} cy={y} r={8} fill="#f97316" stroke={INK} strokeWidth={2} />)}
      {q !== undefined && (
        <g>
          <rect x={x(q) - 18} y={y + 18} width={36} height={28} rx={8} fill="#fde68a" stroke="#f59e0b" strokeWidth={2} />
          <text x={x(q)} y={y + 33} fontSize={18} fontWeight={900} textAnchor="middle" dominantBaseline="central" fill={INK}>?</text>
        </g>
      )}
    </Svg>
  );
}

function Seq({ items, small }: { items: string[]; small?: boolean }) {
  const h = 72, words = items.some((it) => it.length > 4 && !/\p{Extended_Pictographic}/u.test(it));
  // Boxes are wide enough for the longest word ("Wednesday", "September").
  const c = words ? Math.max(h, Math.max(...items.map((it) => it.length)) * 12 + 24) : h;
  return (
    <Svg w={items.length * (c + 10) + 6} h={h + 12} small={small}>
      {items.map((it, i) => (
        <g key={i}>
          <rect x={6 + i * (c + 10)} y={6} width={c} height={h} rx={14} fill={it === "?" ? "#fef3c7" : "#eef2ff"} stroke={it === "?" ? "#f59e0b" : SOFT} strokeWidth={3} strokeDasharray={it === "?" ? "6 4" : undefined} />
          <text x={6 + i * (c + 10) + c / 2} y={6 + h / 2} fontSize={/\p{Extended_Pictographic}/u.test(it) ? 36 : it.length > 4 ? 20 : 26} fontWeight={900} textAnchor="middle" dominantBaseline="central" fill={INK}>{it}</text>
        </g>
      ))}
    </Svg>
  );
}

function Place({ v, small }: { v: Extract<V, { k: "place" }>; small?: boolean }) {
  const u = 7; // unit cube size
  const parts: ReactNode[] = [];
  let x = 6;
  const th = v.th ?? 0;
  for (let i = 0; i < th; i++, x += 92) parts.push(<g key={"th" + i}><rect x={x + 12} y={6} width={70} height={70} fill="#c4b5fd" stroke={INK} strokeWidth={2} /><polygon points={`${x + 12},6 ${x + 22},0 ${x + 92},0 ${x + 82},6`} fill="#ddd6fe" stroke={INK} strokeWidth={1.5} /><text x={x + 47} y={41} fontSize={11} fontWeight={800} textAnchor="middle" fill={INK}>1000</text></g>);
  for (let i = 0; i < v.h; i++, x += 10 * u + 8) parts.push(<g key={"h" + i}>{Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => <rect key={`${r}-${c}`} x={x + c * u} y={6 + r * u} width={u} height={u} fill="#fbbf24" stroke={INK} strokeWidth={0.6} />))}</g>);
  for (let i = 0; i < v.t; i++, x += u + 6) parts.push(<g key={"t" + i}>{Array.from({ length: 10 }, (_, r) => <rect key={r} x={x} y={6 + r * u} width={u} height={u} fill="#34d399" stroke={INK} strokeWidth={0.6} />)}</g>);
  x += 4;
  for (let i = 0; i < v.o; i++) parts.push(<rect key={"o" + i} x={x + (i % 3) * (u + 4)} y={6 + 10 * u - (Math.floor(i / 3) + 1) * (u + 4)} width={u} height={u} fill="#60a5fa" stroke={INK} strokeWidth={0.6} />);
  return <Svg w={x + 3 * (u + 4) + 6} h={10 * u + 14} small={small}>{parts}</Svg>;
}

function Grid({ v, small }: { v: Extract<V, { k: "grid" }>; small?: boolean }) {
  const c = 30, on = new Set(v.cells.map((p) => p.join(",")));
  return (
    <Svg w={v.w * c + 8} h={v.h * c + 8} small={small}>
      {Array.from({ length: v.h }, (_, r) => Array.from({ length: v.w }, (_, col) => (
        <rect key={`${r}-${col}`} x={4 + col * c} y={4 + r * c} width={c} height={c} fill={on.has(`${col},${r}`) ? FILL : "#fff"} stroke={SOFT} strokeWidth={1.5} />
      )))}
    </Svg>
  );
}

function HGrid({ shaded, small }: { shaded: number; small?: boolean }) {
  const c = 20;
  return (
    <Svg w={10 * c + 8} h={10 * c + 8} small={small}>
      {Array.from({ length: 100 }, (_, i) => <rect key={i} x={4 + (i % 10) * c} y={4 + Math.floor(i / 10) * c} width={c} height={c} fill={i < shaded ? "#34d399" : "#fff"} stroke={INK} strokeWidth={1} />)}
    </Svg>
  );
}

function Cubes({ v, small }: { v: Extract<V, { k: "cubes" }>; small?: boolean }) {
  const s = 26, dx = s * 0.5, dy = s * 0.35;
  const cubes: ReactNode[] = [];
  const W = v.l * s + v.w * dx + 10, H = v.h * s + v.w * dy + 10;
  for (let z = 0; z < v.h; z++) for (let y = v.w - 1; y >= 0; y--) for (let x = 0; x < v.l; x++) {
    const px = 5 + x * s + y * dx, py = H - 5 - (z + 1) * s - y * dy;
    cubes.push(
      <g key={`${x}-${y}-${z}`} stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
        <rect x={px} y={py} width={s} height={s} fill="#a5b4fc" />
        <polygon points={`${px},${py} ${px + dx},${py - dy} ${px + s + dx},${py - dy} ${px + s},${py}`} fill="#e0e7ff" />
        <polygon points={`${px + s},${py} ${px + s + dx},${py - dy} ${px + s + dx},${py + s - dy} ${px + s},${py + s}`} fill="#818cf8" />
      </g>,
    );
  }
  return <Svg w={W + dx} h={H} small={small}>{cubes}</Svg>;
}

function Coord({ v, small }: { v: Extract<V, { k: "coord" }>; small?: boolean }) {
  const c = 34, L = 34, B = v.size * c + 14;
  return (
    <Svg w={L + v.size * c + 20} h={B + 30} small={small}>
      {Array.from({ length: v.size + 1 }, (_, i) => (
        <g key={i}>
          <line x1={L + i * c} y1={14} x2={L + i * c} y2={B} stroke={SOFT} />
          <line x1={L} y1={B - i * c} x2={L + v.size * c} y2={B - i * c} stroke={SOFT} />
          <text x={L + i * c} y={B + 18} fontSize={12} fontWeight={800} textAnchor="middle" fill={INK}>{i}</text>
          {i > 0 && <text x={L - 10} y={B - i * c} fontSize={12} fontWeight={800} textAnchor="end" dominantBaseline="central" fill={INK}>{i}</text>}
        </g>
      ))}
      <line x1={L} y1={B} x2={L + v.size * c + 10} y2={B} stroke={INK} strokeWidth={2} />
      <line x1={L} y1={B} x2={L} y2={6} stroke={INK} strokeWidth={2} />
      {v.points.map((p, i) => (
        <g key={i}>
          <circle cx={L + p.x * c} cy={B - p.y * c} r={7} fill="#f97316" stroke={INK} strokeWidth={2} />
          <text x={L + p.x * c + 10} y={B - p.y * c - 10} fontSize={14} fontWeight={900} fill={INK}>{p.label}</text>
        </g>
      ))}
    </Svg>
  );
}

/** Labelled scientific diagrams. Each marker points at one part, in DIAGRAM_PARTS order. */
function Diagram({ v, small }: { v: Extract<V, { k: "diagram" }>; small?: boolean }) {
  const labels = v.labels || ["A", "B", "C", "D"];
  const Mark = ({ x, y, tx, ty, i }: { x: number; y: number; tx: number; ty: number; i: number }) => (
    <g>
      <line x1={x} y1={y} x2={tx} y2={ty} stroke={INK} strokeWidth={2} />
      <circle cx={x} cy={y} r={3.5} fill={INK} />
      <rect x={tx - 16} y={ty - 13} width={32} height={26} rx={8} fill="#fde68a" stroke="#f59e0b" strokeWidth={2} />
      <text x={tx} y={ty} fontSize={15} fontWeight={900} textAnchor="middle" dominantBaseline="central" fill={INK}>{labels[i]}</text>
    </g>
  );
  let art: ReactNode = null, marks: [number, number, number, number][] = [];
  switch (v.name) {
    case "plant":
      art = (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x={20} y={200} width={260} height={70} fill="#d6a76c" />
          <path d="M150 200 L150 95" stroke="#16a34a" strokeWidth={8} />
          <path d="M150 150 Q110 120 92 140 Q112 165 150 150" fill="#4ade80" stroke="#15803d" strokeWidth={2} />
          <path d="M150 125 Q192 96 210 116 Q188 142 150 125" fill="#4ade80" stroke="#15803d" strokeWidth={2} />
          {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx={150 + 16 * Math.cos((a * Math.PI) / 180)} cy={78 + 16 * Math.sin((a * Math.PI) / 180)} rx={12} ry={8} transform={`rotate(${a} ${150 + 16 * Math.cos((a * Math.PI) / 180)} ${78 + 16 * Math.sin((a * Math.PI) / 180)})`} fill="#f472b6" stroke="#be185d" strokeWidth={1.5} />)}
          <circle cx={150} cy={78} r={9} fill="#facc15" />
          <path d="M150 200 L150 235 M150 210 L125 245 M150 215 L178 250 M138 228 L120 236 M162 232 L182 236" stroke="#92400e" strokeWidth={3} fill="none" />
        </g>
      );
      marks = [[140, 235, 60, 245], [150, 175, 240, 180], [100, 142, 50, 120], [160, 72, 240, 50]];
      break;
    case "insect":
      art = (
        <g stroke={INK} strokeWidth={2}>
          {[-1, 1].map((s) => [0, 1, 2].map((k) => <path key={`${s}${k}`} d={`M${130 + k * 20} 140 L${115 + k * 25} ${140 + s * 45} L${105 + k * 30} ${140 + s * 70}`} fill="none" strokeWidth={3} />))}
          <ellipse cx={85} cy={140} rx={28} ry={24} fill="#a3e635" />
          <ellipse cx={150} cy={140} rx={36} ry={28} fill="#84cc16" />
          <ellipse cx={240} cy={140} rx={58} ry={34} fill="#65a30d" />
          <path d="M70 122 Q55 80 30 70 M78 120 Q75 75 60 55" fill="none" strokeWidth={3} />
          <circle cx={72} cy={135} r={4} fill={INK} />
        </g>
      );
      marks = [[85, 150, 85, 225], [150, 125, 150, 50], [250, 140, 250, 225], [45, 76, 25, 40]];
      break;
    case "fish":
      art = (
        <g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
          <path d="M235 140 L290 95 L285 140 L290 185 Z" fill="#fb923c" />
          <ellipse cx={150} cy={140} rx={95} ry={52} fill="#fdba74" />
          <path d="M140 90 Q160 55 190 95 Z" fill="#fb923c" />
          <path d="M150 175 Q165 205 185 180 Z" fill="#fb923c" />
          <path d="M98 108 Q85 140 98 172" fill="none" strokeWidth={3} />
          <circle cx={78} cy={128} r={7} fill="#fff" /><circle cx={78} cy={128} r={3} fill={INK} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M${130 + i * 22} 130 q8 10 0 20`} fill="none" strokeWidth={1.5} />)}
        </g>
      );
      marks = [[98, 150, 50, 215], [168, 80, 175, 35], [280, 120, 285, 50], [175, 140, 205, 220]];
      break;
    case "circuit": {
      const closed = v.on !== false;
      art = (
        <g stroke={INK} strokeWidth={4} fill="none" strokeLinejoin="round">
          <path d="M60 80 L60 200 L130 200 M170 200 L240 200 L240 80 L175 80 M125 80 L60 80" />
          <rect x={130} y={185} width={40} height={30} fill="#fde68a" strokeWidth={3} />
          <line x1={142} y1={190} x2={142} y2={210} strokeWidth={3} /><line x1={158} y1={180} x2={158} y2={220} strokeWidth={3} />
          <circle cx={150} cy={70} r={24} fill="#fff" strokeWidth={3} />
          <path d="M140 78 Q150 55 160 78" strokeWidth={2} />
          <rect x={138} y={92} width={24} height={14} fill="#94a3b8" strokeWidth={2} />
          <path d="M125 80 L138 92 M175 80 L162 92" strokeWidth={3} />
          <circle cx={240} cy={130} r={5} fill={INK} /><circle cx={240} cy={165} r={5} fill={INK} />
          {closed ? <line x1={240} y1={130} x2={240} y2={165} strokeWidth={4} /> : <line x1={240} y1={130} x2={268} y2={155} strokeWidth={4} />}
        </g>
      );
      marks = [[150, 210, 150, 250], [150, 55, 90, 30], [248, 148, 290, 130], [60, 140, 22, 140]];
      break;
    }
    case "watercycle":
      art = (
        <g strokeLinejoin="round">
          <circle cx={260} cy={45} r={24} fill="#facc15" />
          <path d="M0 210 Q75 195 150 210 L150 270 L0 270 Z" fill="#38bdf8" />
          <path d="M150 210 L220 120 L300 210 L300 270 L150 270 Z" fill="#a8a29e" />
          <path d="M210 135 L220 120 L232 136 Z" fill="#fff" />
          <g fill="#e2e8f0" stroke="#94a3b8" strokeWidth={2}><circle cx={150} cy={55} r={22} /><circle cx={175} cy={50} r={26} /><circle cx={200} cy={60} r={20} /><rect x={140} y={60} width={70} height={20} stroke="none" /></g>
          {[0, 1, 2, 3].map((i) => <line key={i} x1={160 + i * 12} y1={90} x2={154 + i * 12} y2={110} stroke="#0284c7" strokeWidth={3} strokeLinecap="round" />)}
          <path d="M70 195 Q55 150 80 110" fill="none" stroke="#f97316" strokeWidth={3} strokeDasharray="6 5" />
          <polygon points="80,100 72,116 88,114" fill="#f97316" />
        </g>
      );
      marks = [[70, 150, 30, 120], [175, 45, 120, 20], [166, 100, 250, 105], [70, 235, 40, 250]];
      break;
    case "tooth":
      art = (
        <g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
          <rect x={60} y={150} width={180} height={110} fill="#fda4af" />
          <path d="M100 30 Q150 5 200 30 Q215 80 200 150 L185 245 Q170 255 162 230 L150 175 L138 230 Q130 255 115 245 L100 150 Q85 80 100 30 Z" fill="#f1f5f9" />
          <path d="M112 48 Q150 28 188 48 Q198 90 188 140 L176 220 L162 200 L150 160 L138 200 L124 220 L112 140 Q102 90 112 48 Z" fill="#fde68a" />
          <path d="M130 70 Q150 60 170 70 Q174 105 165 140 L155 190 L150 165 L145 190 L135 140 Q126 105 130 70 Z" fill="#fb7185" />
        </g>
      );
      marks = [[103, 40, 40, 30], [118, 95, 40, 95], [150, 100, 250, 80], [220, 190, 270, 175]];
      break;
  }
  return (
    <Svg w={300} h={270} small={small}>
      {art}
      {marks.slice(0, labels.length).map(([x, y, tx, ty], i) => <Mark key={i} x={x} y={y} tx={tx} ty={ty} i={i} />)}
    </Svg>
  );
}

function Pics({ list, small }: { list: { e: string; label?: string }[]; small?: boolean }) {
  return (
    <Svg w={list.length * 110} h={list.some((p) => p.label) ? 130 : 100} small={small}>
      {list.map((p, i) => (
        <g key={i}>
          <rect x={i * 110 + 6} y={4} width={98} height={92} rx={16} fill="#eef2ff" />
          <Emo x={i * 110 + 55} y={50} e={p.e} s={52} />
          {p.label && <text x={i * 110 + 55} y={118} fontSize={15} fontWeight={900} textAnchor="middle" fill={INK}>{p.label}</text>}
        </g>
      ))}
    </Svg>
  );
}

export default function Visual({ v, small }: { v: V; small?: boolean }) {
  switch (v.k) {
    case "count": return <Count v={v} small={small} />;
    case "add": return <Add v={v} small={small} />;
    case "groups": return <Plates g={v.g} n={v.n} e={v.e} small={small} />;
    case "share": {
      const items = gridPos(v.total, Math.min(v.total, 10), 30, 6, 6).map((p, i) => <Emo key={"s" + i} x={p.x} y={p.y} e={v.e} s={24} />);
      return <Plates g={v.g} n={0} e={v.e} small={small} items={<g>{items}</g>} />;
    }
    case "fraction": return <Fraction v={v} small={small} />;
    case "fracset": return <FracSet v={v} small={small} />;
    case "shape": return <Shapes list={[v.shape]} small={small} />;
    case "shapes": return <Shapes list={v.list} small={small} />;
    case "clock": return <Clock v={v} small={small} />;
    case "ruler": return <Ruler v={v} small={small} />;
    case "scale": return <Scale v={v} small={small} />;
    case "jug": return <Jug v={v} small={small} />;
    case "money": return <Money v={v} small={small} />;
    case "bars": return <Bars v={v} small={small} />;
    case "picto": return <Picto v={v} small={small} />;
    case "line": return <NumberLineSvg {...v} small={small} />;
    case "seq": return <Seq items={v.items} small={small} />;
    case "place": return <Place v={v} small={small} />;
    case "grid": return <Grid v={v} small={small} />;
    case "hgrid": return <HGrid shaded={v.shaded} small={small} />;
    case "cubes": return <Cubes v={v} small={small} />;
    case "coord": return <Coord v={v} small={small} />;
    case "diagram": return <Diagram v={v} small={small} />;
    case "pic": return (
      <div className="text-center">
        <div className={small ? "text-5xl" : "text-7xl"} aria-hidden>{Array.from({ length: v.n ?? 1 }, () => v.e).join(" ")}</div>
        {v.caption && <div className="mt-1 text-sm font-bold text-slate-600">{v.caption}</div>}
      </div>
    );
    case "pics": return <Pics list={v.list} small={small} />;
    case "table": return (
      <div className="overflow-x-auto">
        <table className="mx-auto border-collapse text-center text-sm font-bold sm:text-base">
          <thead><tr>{v.head.map((h, i) => <th key={i} className="border-2 border-indigo-200 bg-indigo-100 px-3 py-2">{h}</th>)}</tr></thead>
          <tbody>{v.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-2 border-indigo-100 bg-white px-3 py-2">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    default: return null;
  }
}
