"use client";
import { useId, type ReactNode } from "react";
import type { AvatarConfig } from "@/lib/types";
import { SHOP_ITEMS, SKIN_TONES } from "@/lib/shopCatalog";

/**
 * Modular layered 2D avatar. Each slot is drawn as an independent SVG layer,
 * so any combination of base, hair, clothes and accessories composes without
 * pre-rendered images. New items only need a new `art` key handled below.
 *
 * Shared anatomy (viewBox 0 -30 200 280): head 47-153 x 30-126, eyes at (78,88) and
 * (122,88), torso 68-132 x 122-186, hands at (53,173) and (147,173), feet at x 84 and 116.
 * Every shape is a soft gradient with an outline in a darker shade of its own colour.
 */
const byId = new Map(SHOP_ITEMS.map((i) => [i.id, i]));
const art = (id: string | null) => (id ? byId.get(id) : undefined);

const mix = (hex: string, to: [number, number, number], t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * t));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
};
const light = (hex: string, t: number) => mix(hex, [255, 255, 255], t);
const dark = (hex: string, t: number) => mix(hex, [45, 20, 70], t); // plum shadows look richer than black
const line = (hex: string) => dark(hex, 0.42);

const starPath = (cx: number, cy: number, r: number, inner = 0.5, points = 5) =>
  "M" + Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points - Math.PI / 2, d = i % 2 ? r * inner : r;
    return `${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`;
  }).join("L") + "Z";
const Sparkle = ({ x, y, r, fill = "#fff" }: { x: number; y: number; r: number; fill?: string }) => <path d={starPath(x, y, r, 0.3, 4)} fill={fill} />;

/** Gradient ids must be unique per avatar: many avatars share a page. */
type Paint = (name: string) => string;

function Grad({ id, color, hi = 0.28, lo = 0.2 }: { id: string; color: string; hi?: number; lo?: number }) {
  return <linearGradient id={id} x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stopColor={light(color, hi)} /><stop offset=".5" stopColor={color} /><stop offset="1" stopColor={dark(color, lo)} /></linearGradient>;
}

const HEAD = "M100 30C134 30 153 52 153 81C153 109 130 126 100 126C70 126 47 109 47 81C47 52 66 30 100 30Z";
const TORSO = "M80 121Q100 129 120 121C128 122 132 128 132 137L132 183Q100 191 68 183L68 137C68 128 72 122 80 121Z";
const TUNIC = "M80 121Q100 129 120 121C128 122 131 128 132 137L140 201Q100 211 60 201L68 137C69 128 72 122 80 121Z";
const FACE_HOLE = "M100 41C74 41 58 59 58 85C58 109 78 123 100 123C122 123 142 109 142 85C142 59 126 41 100 41Z";

export default function Avatar({ config, size = 160, className = "", animate = false }: { config: AvatarConfig; size?: number; className?: string; animate?: boolean }) {
  const uid = "av" + useId().replace(/\W/g, "");
  const p: Paint = (name) => `url(#${uid}-${name})`;
  const { base } = config;
  const robot = base === "robot";
  const skin = robot ? "#cbd5e1" : SKIN_TONES[config.skin] ?? SKIN_TONES[0];
  const hair = art(config.hair);
  const top = art(config.top);
  const bottom = art(config.bottom);
  const shoes = art(config.shoes);
  const hat = art(config.hat);
  const glasses = art(config.glasses);
  const acc = art(config.accessory);
  const costume = art(config.costume);

  const headgear = costume && ["astronaut", "knight", "dragon"].includes(costume.art) ? costume.art : null;
  const tudung = hair?.art === "tudung";
  const hairC = tudung ? hair.color : config.hairColor;
  // Tall hairstyles lie flat under hats and helmets instead of poking through.
  const flat = (hat && ["bun", "spiky"].includes(hair?.art ?? "")) || (headgear && ["bun", "spiky", "curly"].includes(hair?.art ?? ""));
  const hairKind = flat ? "short" : hair?.art;

  const topC = top?.color || "#ffffff";
  const bottomC = bottom?.color || "#1e3a8a";
  const shoeC = shoes?.color || "#334155";
  const longSkirt = !costume && top?.art === "bajukurung" && bottom?.art === "skirt";
  const hatEl = hat && <g transform={headgear && headgear !== "astronaut" ? "translate(-8 -4) scale(1.08)" : undefined}><Hat kind={hat.art} color={hat.color} p={p} /></g>;

  return (
    <svg viewBox="0 -30 200 280" width={size} height={size * 1.4} className={`${className} ${animate ? "animate-bob" : ""}`} role="img" aria-label="avatar">
      <defs>
        <radialGradient id={`${uid}-skin`} cx=".42" cy=".32" r=".75"><stop offset="0" stopColor={light(skin, 0.3)} /><stop offset=".6" stopColor={skin} /><stop offset="1" stopColor={dark(skin, 0.14)} /></radialGradient>
        <linearGradient id={`${uid}-hair`} gradientUnits="userSpaceOnUse" x1="80" y1="5" x2="110" y2="150"><stop offset="0" stopColor={light(hairC, 0.24)} /><stop offset=".4" stopColor={hairC} /><stop offset="1" stopColor={dark(hairC, 0.25)} /></linearGradient>
        <Grad id={`${uid}-top`} color={topC} lo={topC === "#ffffff" ? 0.1 : 0.2} />
        <Grad id={`${uid}-bottom`} color={bottomC} />
        <Grad id={`${uid}-shoes`} color={shoeC} />
        {hat && <Grad id={`${uid}-hat`} color={hat.color} />}
        {acc && <Grad id={`${uid}-acc`} color={acc.color} />}
        <Grad id={`${uid}-steel`} color="#b6c2d2" hi={0.6} lo={0.3} />
        <Grad id={`${uid}-gold`} color="#fbbf24" hi={0.55} lo={0.25} />
        <radialGradient id={`${uid}-aura`}><stop offset="30%" stopColor="#fde68a" stopOpacity=".95" /><stop offset="70%" stopColor="#facc15" stopOpacity=".4" /><stop offset="100%" stopColor="#facc15" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${uid}-rainbow`}><stop offset="0" stopColor="#fb5a78" /><stop offset=".3" stopColor="#fcd34d" /><stop offset=".6" stopColor="#4ade80" /><stop offset="1" stopColor="#818cf8" /></linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".4" stopColor="#bae6fd" stopOpacity=".06" /><stop offset="1" stopColor="#60a5fa" stopOpacity=".22" /></linearGradient>
        <clipPath id={`${uid}-torso`}><path d={TORSO} /></clipPath>
        <clipPath id={`${uid}-tunic`}><path d={TUNIC} /></clipPath>
      </defs>

      <ellipse cx="100" cy="237" rx="50" ry="7" fill="#1e1b4b" opacity=".15" />

      {/* behind the body */}
      <AccessoryBack kind={acc?.art} color={acc?.color || "#2563eb"} p={p} />
      {costume?.art === "superhero" && acc?.art !== "cape" && <Cape fill="#dc2626" color="#dc2626" />}
      {costume?.art === "dragon" && <DragonBack />}
      {base === "cat" && costume?.art !== "dragon" && <Limb d="M122 188C152 206 176 186 166 164C162 154 174 146 178 152" w={9} fill={skin} color={skin} />}
      {!headgear && <HairBack kind={hairKind} color={hairC} p={p} />}

      {/* legs, bottoms, shoes */}
      {[84, 116].map((x) => <g key={x}>
        <rect x={x - 9} y="180" width="18" height="42" rx="7" fill={p("skin")} stroke={line(skin)} strokeWidth="1.8" />
        {!["sandals", "boots"].includes(shoes?.art ?? "") && <rect x={x - 9.5} y="208" width="19" height="12" rx="3" fill="#fff" stroke="#b9b4cc" strokeWidth="1.5" />}
      </g>)}
      {costume ? <CostumeLegs kind={costume.art} color={costume.color} /> : bottom && <Bottom kind={bottom.art} color={bottomC} long={longSkirt} p={p} />}
      <Shoes kind={shoes?.art} color={shoeC} p={p} />

      {/* arms and torso */}
      {costume ? <Costume kind={costume.art} color={costume.color} skin={skin} p={p} /> : <Top kind={top?.art} color={topC} skin={skin} p={p} />}
      <ellipse cx="100" cy="124" rx="36" ry="11" fill="#2d1446" opacity=".17" clipPath={p("torso")} />

      {/* head */}
      {!headgear && !(tudung && !robot && base === "kid") && <Ears base={base} skin={skin} p={p} />}
      {robot
        ? <g><rect x="48" y="32" width="104" height="93" rx="34" fill={p("steel")} stroke="#64748b" strokeWidth="2.2" /><path d="M64 48Q78 38 98 38" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".8" /></g>
        : <path d={HEAD} fill={p("skin")} stroke={line(skin)} strokeWidth="2" />}
      <Face base={base} skin={skin} animate={animate} brow={tudung ? "#4a2c17" : dark(hairC, 0.15)} />
      <HairFront kind={hairKind} color={hairC} tuft={!hat && !headgear && !robot} p={p} />
      <Glasses kind={glasses?.art} color={glasses?.color || "#111827"} />
      {headgear === "astronaut" && hatEl}
      <Headgear kind={headgear} p={p} />
      {headgear !== "astronaut" && hatEl}
      <AccessoryFront kind={acc?.art} color={acc?.color || "#2563eb"} p={p} />
    </svg>
  );
}

/** Rounded arm/tail: an outline stroke with a slightly thinner fill stroke on top. */
function Limb({ d, w, fill, color }: { d: string; w: number; fill: string; color: string }) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={line(color)} strokeWidth={w + 3.6} /><path d={d} stroke={fill} strokeWidth={w} /></g>;
}

function Arms({ skin, sleeve, long, cuff, hand, p }: { skin: string; sleeve: string; long?: boolean; cuff?: string; hand?: string; p: Paint }) {
  const one = (
    <g>
      {!long && <Limb d="M73 137Q58 150 54 169" w={13} fill={skin} color={skin} />}
      <circle cx="53" cy="173" r="8.5" fill={hand ?? p("skin")} stroke={line(hand ?? skin)} strokeWidth="1.8" />
      <Limb d={long ? "M75 136Q60 147 55 163" : "M75 136Q66 142 62 151"} w={18} fill={sleeve} color={sleeve} />
      {cuff && <path d={long ? "M47 164L63 168" : "M53 151L69 158"} stroke={cuff} strokeWidth="4.5" strokeLinecap="round" />}
      <path d="M69 135Q59 142 56 152" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".28" />
    </g>
  );
  return <g>{one}<g transform="translate(200 0) scale(-1 1)">{one}</g></g>;
}

function Bottom({ kind, color, long, p }: { kind: string; color: string; long: boolean; p: Paint }) {
  const s = { fill: p("bottom"), stroke: line(color), strokeWidth: 2, strokeLinejoin: "round" as const };
  const fold = { stroke: dark(color, 0.35), strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, opacity: 0.7 };
  if (kind === "shorts")
    return <g><path d="M69 176L131 176L133 202Q118 207 103 202L100 191L97 202Q82 207 67 202Z" {...s} /><path d="M69 198Q82 202 96 198M104 198Q118 202 131 198" stroke={light(color, 0.5)} strokeWidth="2.5" fill="none" /></g>;
  if (kind === "skirt")
    return long
      ? <g><path d="M70 178L130 178L135 217Q100 224 65 217Z" {...s} /><path d="M88 200L85 217M112 200L115 217" {...fold} /></g>
      : <g><path d="M71 176L129 176L143 205Q100 215 57 205Z" {...s} /><path d="M80 188L73 206M93 188L91 209M107 188L109 209M120 188L127 206" {...fold} /></g>;
  const trousers = (c: string, fill: string) => <g><path d="M69 176L131 176L131 217Q117 222 103 217L101 195L99 195L97 217Q83 222 69 217Z" fill={fill} stroke={line(c)} strokeWidth="2" strokeLinejoin="round" /><path d="M77 192L77 211M123 192L123 211" stroke={light(c, 0.45)} strokeWidth="2.5" strokeLinecap="round" opacity=".45" /></g>;
  if (kind === "sampin")
    return <g>{trousers("#334155", "#334155")}<path d="M67 176L133 176L138 206Q100 214 62 206Z" {...s} /><g fill="#fde68a">{[70, 82, 94, 106, 118, 130].map((x, i) => <path key={x} d={starPath(x, 195 + (i > 0 && i < 5 ? 1.5 : 0), 4.5, 0.45, 4)} />)}</g><path d="M63 202Q100 210 137 202" stroke="#fcd34d" strokeWidth="2.5" fill="none" /></g>;
  return <g>{trousers(color, p("bottom"))}{color === "#2563eb" && <path d="M69 213Q83 218 97 213M103 213Q117 218 131 213" stroke={light(color, 0.6)} strokeWidth="2.5" fill="none" />}</g>;
}

function Shoes({ kind, color, p }: { kind?: string; color: string; p: Paint }) {
  const ink = line(color);
  const one = (x: number) => {
    if (kind === "sandals") return <g key={x}><ellipse cx={x} cy="229" rx="14" ry="5" fill={p("shoes")} stroke={ink} strokeWidth="2" /><path d={`M${x - 10} 227Q${x} 214 ${x + 10} 227`} fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" /><path d={`M${x - 10} 227Q${x} 214 ${x + 10} 227`} fill="none" stroke={light(color, 0.2)} strokeWidth="3.5" strokeLinecap="round" /></g>;
    const boots = kind === "boots";
    return (
      <g key={x}>
        {boots && <rect x={x - 12} y="200" width="24" height="24" rx="5" fill={p("shoes")} stroke={ink} strokeWidth="2" />}
        <path d={`M${x - 15} 230C${x - 17} 217 ${x - 9} 211 ${x} 211C${x + 9} 211 ${x + 17} 217 ${x + 15} 230Z`} fill={kind === "rainbow" ? p("rainbow") : p("shoes")} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        <rect x={x - 16.5} y="227" width="33" height="7" rx="3.5" fill={boots ? "#3f2412" : "#fff"} stroke={ink} strokeWidth="1.8" />
        {boots && <g><rect x={x - 13} y="199" width="26" height="6" rx="3" fill={light(color, 0.35)} stroke={ink} strokeWidth="1.5" /><path d={`M${x - 5} 210L${x + 5} 214M${x + 5} 210L${x - 5} 214`} stroke="#fcd34d" strokeWidth="1.8" strokeLinecap="round" /></g>}
        {kind === "sneakers" && <path d={`M${x - 5} 216L${x + 5} 216M${x - 6} 220.5L${x + 6} 220.5`} stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />}
        {kind === "basic" && <path d={`M${x - 10} 219Q${x} 216 ${x + 10} 219`} stroke="#c4bfd6" strokeWidth="3" strokeLinecap="round" fill="none" />}
        {kind === "rainbow" && <Sparkle x={x} y={219} r={6} />}
      </g>
    );
  };
  return <g>{one(84)}{one(116)}</g>;
}

function Top({ kind, color, skin, p }: { kind?: string; color: string; skin: string; p: Paint }) {
  const ink = line(color);
  const long = kind === "hoodie" || kind === "bajumelayu" || kind === "bajukurung";
  const school = kind === "tee" && color === "#ffffff";
  const cuff = kind === "hoodie" ? dark(color, 0.22) : kind === "bajukurung" ? "#fde68a" : kind === "jersey" ? "#1e3a8a" : undefined;
  return (
    <g>
      <Arms skin={skin} sleeve={color} long={long} cuff={cuff} p={p} />
      <path d={kind === "bajukurung" ? TUNIC : TORSO} fill={p("top")} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      {kind === "stripe" && <g clipPath={p("torso")} stroke="#fff" strokeWidth="6.5" fill="none" opacity=".92">{[143, 158, 173].map((y) => <path key={y} d={`M66 ${y}Q100 ${y + 7} 134 ${y}`} />)}</g>}
      {(kind === "stripe" || (kind === "tee" && !school)) && <path d="M82 124Q100 141 118 124" fill="none" stroke={dark(color, 0.25)} strokeWidth="4" strokeLinecap="round" />}
      {kind === "tee" && !school && <path d={starPath(100, 160, 13, 0.55)} fill="#fde68a" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />}
      {school && <g stroke="#a9a3c2" strokeWidth="1.8" strokeLinejoin="round"><path d="M80 122L100 132L88 143Z M120 122L100 132L112 143Z" fill="#fff" /><path d="M100 134L100 186" /><rect x="109" y="149" width="15" height="15" rx="3" fill="#fff" /><path d="M113 149L113 143" stroke="#2563eb" strokeWidth="2.5" /><g fill="#a9a3c2" stroke="none"><circle cx="96" cy="152" r="1.7" /><circle cx="96" cy="168" r="1.7" /></g></g>}
      {kind === "jersey" && <g><g clipPath={p("torso")} fill="#1e3a8a"><rect x="66" y="120" width="7" height="70" /><rect x="127" y="120" width="7" height="70" /></g><path d="M83 123L100 139L117 123" fill="none" stroke="#1e3a8a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /><text x="100" y="172" fontSize="27" fontWeight="900" textAnchor="middle" fill="#1e3a8a">10</text></g>}
      {kind === "hoodie" && <g strokeLinecap="round" strokeLinejoin="round"><path d="M72 124Q100 152 128 124L122 118L78 118Z" fill={dark(color, 0.22)} stroke={ink} strokeWidth="2" /><path d="M91 138L90 153M109 138L110 153" stroke="#fff" strokeWidth="3" /><path d="M83 164L117 164L123 181Q100 186 77 181Z" fill={light(color, 0.16)} stroke={ink} strokeWidth="1.8" /></g>}
      {kind === "bajumelayu" && <g><path d="M84 122Q100 137 116 122L116 130Q100 143 84 130Z" fill={dark(color, 0.18)} stroke={ink} strokeWidth="1.5" /><path d="M94 137L94 164L106 164L106 137" fill={dark(color, 0.08)} stroke={ink} strokeWidth="1.3" /><g fill="#fde047" stroke="#b45309" strokeWidth=".9"><circle cx="100" cy="143" r="2.6" /><circle cx="100" cy="151" r="2.6" /><circle cx="100" cy="159" r="2.6" /></g><path d="M112 152L125 152L125 165Q118 168 112 165Z" fill="none" stroke={ink} strokeWidth="1.5" /></g>}
      {kind === "bajukurung" && <g clipPath={p("tunic")}>{[[80, 146], [118, 152], [97, 168], [76, 184], [125, 186], [104, 194]].map(([x, y]) => <g key={`${x}-${y}`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x} cy={y - 4} r="2.9" fill="#fff" opacity=".92" transform={`rotate(${a} ${x} ${y})`} />)}<circle cx={x} cy={y} r="2.2" fill="#facc15" /></g>)}<path d="M58 199Q100 209 142 199" stroke="#fde68a" strokeWidth="4" fill="none" /><path d="M85 124Q100 139 115 124M100 132L100 144" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" /></g>}
    </g>
  );
}

const COSTUME_LEG: Record<string, string> = { superhero: "#1d4ed8", astronaut: "#eef2f7", knight: "#9aa9bd", dragon: "#22a552", scientist: "#334e8a", merdeka: "#1e3a8a" };
function CostumeLegs({ kind, color }: { kind: string; color: string }) {
  const c = COSTUME_LEG[kind] ?? color;
  return (
    <g>
      <path d="M69 176L131 176L131 217Q117 222 103 217L101 197L99 197L97 217Q83 222 69 217Z" fill={c} stroke={line(c)} strokeWidth="2" strokeLinejoin="round" />
      {kind === "astronaut" && <path d="M70 206Q83 210 96 206M104 206Q117 210 130 206" stroke="#f97316" strokeWidth="4" fill="none" />}
      {kind === "knight" && <g fill="#e2e8f0" stroke="#64748b" strokeWidth="1.8"><circle cx="83" cy="203" r="7" /><circle cx="117" cy="203" r="7" /></g>}
    </g>
  );
}

function Costume({ kind, color, skin, p }: { kind: string; color: string; skin: string; p: Paint }) {
  const body = (fill: string, c: string) => <path d={TORSO} fill={fill} stroke={line(c)} strokeWidth="2" strokeLinejoin="round" />;
  switch (kind) {
    case "superhero":
      return <g><Arms skin={skin} sleeve="#3b82f6" long cuff="#facc15" hand="#ef4444" p={p} />{body("#3b82f6", "#2563eb")}<path d="M68 172Q100 180 132 172L132 183Q100 191 68 183Z" fill="#dc2626" /><path d="M68 170Q100 178 132 170" stroke="#facc15" strokeWidth="6" fill="none" /><circle cx="100" cy="175" r="5" fill="#fef08a" stroke="#b45309" strokeWidth="1.5" /><path d="M83 136L117 136L119 148L100 166L81 148Z" fill="#dc2626" stroke="#fde047" strokeWidth="2.5" strokeLinejoin="round" /><path d={starPath(100, 148, 9.5)} fill="#fde047" /></g>;
    case "astronaut":
      return <g><Arms skin={skin} sleeve="#eef2f7" long cuff="#f97316" hand="#cbd5e1" p={p} />{body("#f8fafc", "#cbd5e1")}<path d="M69 178Q100 186 131 178" stroke="#94a3b8" strokeWidth="4" fill="none" /><rect x="82" y="146" width="36" height="24" rx="6" fill="#3b82f6" stroke="#1e40af" strokeWidth="2" /><rect x="87" y="151" width="14" height="8" rx="2" fill="#a5f3fc" /><circle cx="109" cy="155" r="3" fill="#f43f5e" /><circle cx="109" cy="163.5" r="2.5" fill="#facc15" /><path d="M88 164.500L101 164.5" stroke="#bfdbfe" strokeWidth="2.5" strokeLinecap="round" /></g>;
    case "knight":
      return <g><Arms skin={skin} sleeve="#b6c2d2" long cuff="#e2e8f0" hand="#94a3b8" p={p} />{body(p("steel"), "#94a3b8")}<path d="M85 142Q100 147 115 142L114 158Q111 168 100 173Q89 168 86 158Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" /><path d={starPath(100, 156, 9)} fill="#fde047" /><path d="M68 177Q100 185 132 177" stroke="#92400e" strokeWidth="6" fill="none" /><rect x="94" y="176" width="12" height="10" rx="2.5" fill={p("gold")} stroke="#92400e" strokeWidth="1.5" /><g fill={p("steel")} stroke="#64748b" strokeWidth="2"><ellipse cx="70" cy="137" rx="13" ry="11" transform="rotate(-25 70 137)" /><ellipse cx="130" cy="137" rx="13" ry="11" transform="rotate(25 130 137)" /></g></g>;
    case "dragon":
      return <g><Arms skin={skin} sleeve="#2fbf62" long hand="#22a552" p={p} />{body("#34c76a", "#16a34a")}<ellipse cx="100" cy="162" rx="22" ry="25" fill="#fef3c7" clipPath={p("torso")} /><g clipPath={p("torso")} stroke="#f5c65b" strokeWidth="2.5" fill="none"><path d="M80 151Q100 158 120 151M78 163Q100 170 122 163M81 175Q100 182 119 175" /></g></g>;
    case "scientist":
      return <g><Arms skin={skin} sleeve="#ffffff" long p={p} /><path d={TUNIC} fill="#fff" stroke="#a9a3c2" strokeWidth="2" strokeLinejoin="round" /><path d="M84 123L100 178L116 123Q100 130 84 123Z" fill="#7dd3fc" /><path d="M97 134L103 134L105 154L100 161L95 154Z" fill="#dc2626" /><path d="M84 123L77 143L100 178L123 143L116 123" fill="none" stroke="#a9a3c2" strokeWidth="2" strokeLinejoin="round" /><path d="M100 178L100 205" stroke="#a9a3c2" strokeWidth="2" /><path d="M111 176L128 176L129 190L112 190Z" fill="#f1f5f9" stroke="#a9a3c2" strokeWidth="1.6" /><path d="M116 176L116 170M121 176L121 171" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
        <g transform="translate(148 168)" strokeLinejoin="round"><path d="M-4 -20L-4 -9L-13 7Q-14 12 -9 12L9 12Q14 12 13 7L4 -9L4 -20Z" fill="#e0f2fe" stroke="#64748b" strokeWidth="2" /><path d="M-8 0L8 0L12 8Q12 10.5 9 10.500L-9 10.500Q-12 10.5 -12 8Z" fill="#4ade80" /><circle cx="-3" cy="5" r="2" fill="#dcfce7" /><circle cx="4" cy="3" r="1.5" fill="#dcfce7" /><circle cx="2" cy="-25" r="2.5" fill="#86efac" /><path d="M-6 -20L6 -20" stroke="#64748b" strokeWidth="3" strokeLinecap="round" /></g></g>;
    case "merdeka":
      return <g><Arms skin={skin} sleeve="#e11d2e" long cuff="#ffffff" p={p} />{body("#fff", "#dc2626")}<g clipPath={p("torso")}><g fill="#e11d2e">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x="66" y={124 + i * 14} width="68" height="7" />)}</g><rect x="66" y="118" width="40" height="41" fill="#1e3a8a" /></g><path d="M89 137A10 10 0 1 0 89 153A8 8 0 1 1 89 137Z" fill="#fde047" /><path d={starPath(95, 145, 7, 0.5, 14)} fill="#fde047" /><path d={TORSO} fill="none" stroke={line("#dc2626")} strokeWidth="2" /></g>;
    default:
      return <g><Arms skin={skin} sleeve={color} long p={p} />{body(color, color)}</g>;
  }
}

/** Costume helmets and hoods, drawn over the face and hair. */
function Headgear({ kind, p }: { kind: string | null; p: Paint }) {
  if (kind === "astronaut")
    return <g><circle cx="100" cy="74" r="65" fill={p("glass")} stroke="#e8eef6" strokeWidth="6" /><circle cx="100" cy="74" r="68.5" fill="none" stroke="#94a3b8" strokeWidth="1.8" /><path d="M50 56Q60 32 82 24" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".85" /><circle cx="47" cy="70" r="3.5" fill="#fff" opacity=".85" /><path d="M66 129Q100 147 134 129L137 138Q100 157 63 138Z" fill="#f97316" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" /><g fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2"><rect x="24" y="66" width="12" height="26" rx="5" /><rect x="164" y="66" width="12" height="26" rx="5" /></g></g>;
  if (kind === "knight")
    return <g strokeLinejoin="round"><path d="M98 14C90 -8 112 -28 140 -20C158 -14 164 4 158 16C146 2 124 0 108 14Z" fill="#ef4444" stroke="#8b1a2b" strokeWidth="2" /><path d="M112 4Q130 -10 150 -4" stroke="#fca5a5" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path fillRule="evenodd" d="M100 8C146 8 166 38 165 78L160 118Q132 138 100 138Q68 138 40 118L35 78C34 38 54 8 100 8ZM100 124C124 124 143 110 143 86L143 60Q100 48 57 60L57 86C57 110 76 124 100 124Z" fill={p("steel")} stroke="#5b6b82" strokeWidth="2.2" /><path d="M38 50Q100 22 162 50L160 66Q100 44 40 66Z" fill="#dfe7f0" stroke="#5b6b82" strokeWidth="2" /><path d="M66 50L72 48M82 46L90 45M110 45L118 46M128 48L134 50" stroke="#475569" strokeWidth="4" strokeLinecap="round" /><circle cx="42" cy="66" r="6" fill={p("gold")} stroke="#92400e" strokeWidth="1.5" /><circle cx="158" cy="66" r="6" fill={p("gold")} stroke="#92400e" strokeWidth="1.5" /></g>;
  if (kind === "dragon")
    return <g strokeLinejoin="round"><g fill="#fcd34d" stroke="#b45309" strokeWidth="2"><path d="M52 34C38 24 34 8 40 -8C50 4 62 10 72 16Z" /><path d="M148 34C162 24 166 8 160 -8C150 4 138 10 128 16Z" /></g><path d="M86 12L100 -16L114 12Z" fill="#fb923c" stroke="#b45309" strokeWidth="2" />
      <path fillRule="evenodd" d="M100 6C146 6 167 40 166 80C165 114 142 136 100 136C58 136 35 114 34 80C33 40 54 6 100 6ZM100 125C126 125 144 110 144 88C144 66 126 54 100 54C74 54 56 66 56 88C56 110 74 125 100 125Z" fill="#34c76a" stroke="#15703a" strokeWidth="2.2" /><path d="M54 30Q72 14 96 14" stroke="#a7f3c5" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".8" /><g><ellipse cx="66" cy="38" rx="11" ry="12" fill="#fff" stroke="#15703a" strokeWidth="2" /><ellipse cx="134" cy="38" rx="11" ry="12" fill="#fff" stroke="#15703a" strokeWidth="2" /><ellipse cx="68" cy="39" rx="5" ry="7" fill="#1f2937" /><ellipse cx="132" cy="39" rx="5" ry="7" fill="#1f2937" /><circle cx="70" cy="36" r="2" fill="#fff" /><circle cx="134" cy="36" r="2" fill="#fff" /></g><g fill="#15703a"><ellipse cx="94" cy="41" rx="2.5" ry="3.5" /><ellipse cx="106" cy="41" rx="2.5" ry="3.5" /></g><path d="M72 60L77 72L84 56ZM116 56L123 72L128 60Z" fill="#fff" stroke="#c9d6cd" strokeWidth="1.2" /></g>;
  return null;
}

function DragonBack() {
  return <g strokeLinejoin="round" stroke="#15703a" strokeWidth="2"><path d="M78 146C56 112 24 108 8 122Q22 128 20 144Q32 142 36 156Q48 152 56 166Z" fill="#fb923c" stroke="#b45309" /><path d="M122 146C144 112 176 108 192 122Q178 128 180 144Q168 142 164 156Q152 152 144 166Z" fill="#fb923c" stroke="#b45309" /><path d="M120 182C150 218 182 206 178 178L188 180L176 160L162 178L170 178C170 192 150 192 130 172Z" fill="#34c76a" /></g>;
}

function Ears({ base, skin, p }: { base: string; skin: string; p: Paint }) {
  const s = { fill: p("skin"), stroke: line(skin), strokeWidth: 2, strokeLinejoin: "round" as const };
  const pair = (el: ReactNode) => <g>{el}<g transform="translate(200 0) scale(-1 1)">{el}</g></g>;
  if (base === "cat") return pair(<g><path d="M49 66C42 38 44 12 52 5Q56 2 61 6C74 15 86 26 92 36Z" {...s} /><path d="M56 48C51 34 52 22 56 16C66 22 74 29 79 36Z" fill="#fda4b8" /></g>);
  if (base === "bunny") return pair(<g transform="rotate(-9 78 40)"><ellipse cx="78" cy="10" rx="14" ry="36" {...s} /><ellipse cx="78" cy="12" rx="7" ry="26" fill="#fda4b8" /></g>);
  if (base === "robot") return <g stroke="#64748b" strokeWidth="2"><path d="M100 34L100 14" strokeWidth="5" /><circle cx="100" cy="8" r="9" fill="#fb4d6d" stroke="#9f1239" /><circle cx="97" cy="5" r="2.8" fill="#fff" stroke="none" opacity=".85" />{pair(<rect x="37" y="66" width="15" height="30" rx="7" fill="#7c8ca5" />)}</g>;
  return pair(<g><circle cx="47" cy="89" r="9.5" {...s} /><path d="M43 86Q48 88 45 94" stroke={dark(skin, 0.3)} strokeWidth="2" fill="none" strokeLinecap="round" /></g>);
}

const IRIS: Record<string, string> = { kid: "#8a4b22", cat: "#2fae6a", bunny: "#9b5de5" };
function Face({ base, skin, brow, animate }: { base: string; skin: string; brow: string; animate: boolean }) {
  const blink = animate ? "avatar-blink" : undefined;
  if (base === "robot")
    return <g><rect x="60" y="62" width="80" height="50" rx="20" fill="#131c3a" stroke="#64748b" strokeWidth="2.5" /><path d="M70 73Q76 67 90 67" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity=".25" /><g className={blink}><rect x="72" y="75" width="14" height="19" rx="7" fill="#38e1f5" /><rect x="114" y="75" width="14" height="19" rx="7" fill="#38e1f5" /><circle cx="82" cy="81" r="2.8" fill="#fff" /><circle cx="124" cy="81" r="2.8" fill="#fff" /></g><path d="M91 97Q100 106 109 97" stroke="#38e1f5" strokeWidth="3.5" fill="none" strokeLinecap="round" /><g fill="#fb7198" opacity=".75"><ellipse cx="70" cy="100" rx="5" ry="3" /><ellipse cx="130" cy="100" rx="5" ry="3" /></g></g>;
  const animal = base === "cat" || base === "bunny";
  const iris = IRIS[base] ?? IRIS.kid;
  const ink = "#33203a";
  const eye = (x: number) => (
    <g key={x}>
      <ellipse cx={x} cy="88" rx="10" ry="12.5" fill={ink} />
      <ellipse cx={x} cy="92" rx="7.5" ry="7.5" fill={iris} />
      <ellipse cx={x} cy="95.5" rx="4.5" ry="3.2" fill={light(iris, 0.5)} opacity=".8" />
      <ellipse cx={x} cy="88" rx="4" ry="5.5" fill={ink} />
      <circle cx={x + 3.5} cy="82.5" r="3.9" fill="#fff" />
      <circle cx={x - 4} cy="93" r="1.9" fill="#fff" />
    </g>
  );
  return (
    <g strokeLinecap="round">
      <g fill="#ff6f8e" opacity=".42"><ellipse cx="65" cy="104" rx="9" ry="5.5" /><ellipse cx="135" cy="104" rx="9" ry="5.5" /></g>
      {animal && <g fill={light(skin, 0.6)}><ellipse cx="92" cy="107" rx="12" ry="9.5" /><ellipse cx="108" cy="107" rx="12" ry="9.5" /></g>}
      <g className={blink}>{eye(78)}{eye(122)}<path d="M67.5 84Q66 82 64.5 81.500M132.5 84Q134 82 135.5 81.5" stroke={ink} strokeWidth="2.8" /></g>
      <path d="M70 70Q77 65.5 85 68.500M130 70Q123 65.5 115 68.5" stroke={brow} strokeWidth="3.2" fill="none" />
      {animal ? (
        <g>
          <path d="M91 107Q92 119 100 119Q108 119 109 107Q104 111 100 106Q96 111 91 107Z" fill="#a62a49" />
          <path d="M95 116Q100 112 105 116Q103 119 100 119Q97 119 95 116Z" fill="#ff8fa3" />
          {base === "bunny" && <path d="M95.5 109.500L104.5 109.500L104 115Q102 116.5 100 115Q98 116.5 96 115ZM100 110L100 115" fill="#fff" stroke="#d6cfe0" strokeWidth="1" />}
          <path d="M89 106Q95 112 100 106Q105 112 111 106" stroke={ink} strokeWidth="2.2" fill="none" />
          <path d="M94.5 98Q100 95.5 105.5 98Q105 103 100 104.500Q95 103 94.5 98Z" fill="#ff7096" stroke="#a83a5c" strokeWidth="1.2" />
          {base === "cat" && <path d="M73 107L52 103M73 111L54 113M127 107L148 103M127 111L146 113" stroke={dark(skin, 0.5)} strokeWidth="1.7" />}
        </g>
      ) : (
        <g>
          <path d="M97.5 98.500Q100 100.5 102.5 98.5" stroke={dark(skin, 0.35)} strokeWidth="2.4" fill="none" />
          <path d="M89 105Q100 109 111 105Q110 118 100 118Q90 118 89 105Z" fill="#a62a49" stroke="#6d1a38" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M91.5 106.500Q100 109.5 108.5 106.500L108 109Q100 112 92 109Z" fill="#fff" />
          <path d="M94 115.500Q100 111.5 106 115.500Q103 117.5 100 117.500Q97 117.5 94 115.500Z" fill="#ff8fa3" />
        </g>
      )}
    </g>
  );
}

function HairBack({ kind, color, p }: { kind?: string; color: string; p: Paint }) {
  const s = { fill: dark(color, 0.18), stroke: line(color), strokeWidth: 2, strokeLinejoin: "round" as const };
  if (kind === "long") return <path d="M44 74C32 112 34 144 42 162Q52 170 62 164L138 164Q148 170 158 162C166 144 168 112 156 74Z" {...s} />;
  if (kind === "ponytail") return <g><path d="M136 42C166 20 196 52 185 96C181 114 172 124 160 128C166 108 162 82 140 66Z" {...s} fill={p("hair")} /><path d="M154 48C172 56 178 78 172 104" stroke={light(color, 0.4)} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".5" /></g>;
  return null;
}

function HairFront({ kind, color, tuft, p }: { kind?: string; color: string; tuft: boolean; p: Paint }) {
  const s = { fill: p("hair"), stroke: line(color), strokeWidth: 2, strokeLinejoin: "round" as const };
  const strand = { stroke: dark(color, 0.4), strokeWidth: 1.8, fill: "none", strokeLinecap: "round" as const, opacity: 0.6 };
  const shine = <path d="M58 46Q68 29 90 26M98 25.500L103 25.6" stroke={light(color, 0.6)} strokeWidth="5" strokeLinecap="round" fill="none" opacity=".5" />;
  switch (kind) {
    case "short":
      return <g>{tuft && <path d="M92 22C92 8 104 0 118 4C110 8 109 14 112 22Z" {...s} />}<path d="M46 88C36 44 60 17 100 17C142 17 164 46 154 88C152 76 148 68 141 61C129 63 116 57 108 47C103 58 84 66 64 61C54 67 49 77 46 88Z" {...s} /><path d="M108 47Q112 38 110 30M80 61Q90 55 94 46M130 60Q136 52 134 42" {...strand} />{shine}</g>;
    case "long":
      return <g><path d="M45 92C35 44 60 17 100 17C142 17 165 46 155 92C155 106 152 118 146 124C147 100 146 78 138 63C122 62 109 54 102 43C93 56 76 63 62 63C54 78 53 100 54 124C48 118 45 106 45 92Z" {...s} /><path d="M102 43Q104 32 100 24M74 60Q86 52 91 42M126 59Q118 50 115 40M50 96Q48 80 54 68M150 96Q152 80 146 68" {...strand} />{shine}</g>;
    case "ponytail":
      return <g><path d="M46 90C36 44 60 17 100 17C142 17 164 46 154 90C151 78 147 70 141 63C132 54 126 48 122 41C106 58 82 66 60 63C52 70 48 80 46 90Z" {...s} /><path d="M122 41Q112 32 98 30M76 62Q98 54 110 40M136 56Q138 46 132 38" {...strand} />{shine}<ellipse cx="147" cy="44" rx="7" ry="11" transform="rotate(-35 147 44)" fill="#ff6fa3" stroke="#a83a6c" strokeWidth="2" /></g>;
    case "curly": {
      const c = [[48, 88, 11], [44, 70, 14], [52, 49, 16], [69, 32, 17], [90, 23, 17], [112, 23, 17], [132, 32, 17], [148, 49, 16], [156, 70, 14], [152, 88, 11], [70, 52, 13], [90, 47, 14], [110, 47, 14], [130, 52, 13]];
      return <g><g fill={line(color)}>{c.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 2} />)}</g><g fill={p("hair")}>{c.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g><path d="M46 64Q54 62 55 71M62 34Q72 30 75 39M86 24Q96 22 97 32M112 24Q121 25 118 34M134 38Q143 40 139 49M150 66Q158 68 155 77M66 52Q74 50 75 58M106 46Q115 46 114 55" {...strand} /><path d="M50 44Q54 38 60 40M74 22Q80 17 86 19M104 14Q110 11 116 14" stroke={light(color, 0.6)} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".5" /></g>;
    }
    case "bun":
      return <g><circle cx="100" cy="4" r="20" {...s} /><path d="M88 8Q92 -8 106 -6Q116 0 108 10Q100 14 98 6" {...strand} /><path d="M87 -3Q91 -10 98 -11" stroke={light(color, 0.6)} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".5" /><path d="M46 90C36 44 60 19 100 19C140 19 164 44 154 90C152 78 149 70 143 63C124 62 108 54 100 42C92 54 76 62 57 63C51 70 48 78 46 90Z" {...s} /><path d="M100 42L100 28M74 59Q88 50 92 38M126 59Q112 50 108 38" {...strand} />{shine}<path d="M85 20Q100 27 115 20" stroke="#ff6fa3" strokeWidth="6" strokeLinecap="round" fill="none" /></g>;
    case "spiky":
      return <g><path d="M46 90L36 66L46 66L34 38L54 42L52 12L76 24L92 -10L108 20L134 2L136 28L164 22L154 48L170 54L156 68L154 90Q150 72 142 62L130 69L121 55L108 68L96 52L82 68L71 56L58 66Q49 76 46 90Z" {...s} strokeWidth="3" /><path d="M92 6L94 28M62 26L72 40M130 16L122 36M152 34L140 46M46 48L58 54" {...strand} /><path d="M62 38L76 34M84 28L98 24" stroke={light(color, 0.6)} strokeWidth="5" strokeLinecap="round" opacity=".5" /></g>;
    case "tudung":
      return <g><path fillRule="evenodd" d={`M100 16C147 16 163 50 159 88C158 106 154 120 150 134C136 150 119 156 100 156C81 156 64 150 50 134C46 120 42 106 41 88C37 50 53 16 100 16Z${FACE_HOLE}`} {...s} /><path d={FACE_HOLE} fill="none" stroke={dark(color, 0.28)} strokeWidth="4.5" /><path d="M58 108Q68 134 96 142M66 122Q80 146 112 150M142 108Q136 128 116 136" {...strand} strokeWidth="2.2" /><path d="M56 48Q68 28 92 25" stroke={light(color, 0.6)} strokeWidth="5" strokeLinecap="round" fill="none" opacity=".55" /><g><circle cx="126" cy="130" r="5" fill={p("gold")} stroke="#b45309" strokeWidth="1.2" /><circle cx="124.5" cy="128.5" r="1.5" fill="#fff" /></g></g>;
    default:
      return null;
  }
}

function Glasses({ kind, color }: { kind?: string; color: string }) {
  if (!kind) return null;
  const xs = [78, 122];
  const arms = (c: string) => <path d="M61 86L49 83M139 86L151 83" stroke={c} strokeWidth="3" strokeLinecap="round" />;
  const glare = <path d="M69 83L76 76M113 83L120 76" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />;
  if (kind === "round") return <g>{arms(color)}<path d="M94 86Q100 82 106 86" stroke={color} strokeWidth="3.2" fill="none" />{xs.map((x) => <circle key={x} cx={x} cy="88" r="17" fill="#e0f2fe" fillOpacity=".22" stroke={color} strokeWidth="3.2" />)}<path d="M66 82Q68 76 73 74M110 82Q112 76 117 74" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".8" /></g>;
  if (kind === "sun") return <g>{arms("#111827")}<path d="M92 82L108 82" stroke="#111827" strokeWidth="5" />{xs.map((x) => <path key={x} d={`M${x - 18} 75Q${x} 70 ${x + 18} 75Q${x + 19} 104 ${x} 104Q${x - 19} 104 ${x - 18} 75Z`} fill="#1b2036" stroke="#0b0f1d" strokeWidth="2.5" strokeLinejoin="round" />)}<path d="M67 88L77 78M72 92L85 79M111 88L121 78M116 92L129 79" stroke="#a5b4fc" strokeWidth="3" strokeLinecap="round" opacity=".55" /></g>;
  if (kind === "star") return <g>{arms("#d97706")}<path d="M94 86L106 86" stroke="#d97706" strokeWidth="4" />{xs.map((x) => <path key={x} d={starPath(x, 89, 22, 0.62)} fill="#fb7bb0" fillOpacity=".35" stroke="#b45309" strokeWidth="6.5" strokeLinejoin="round" />)}{xs.map((x) => <path key={x} d={starPath(x, 89, 22, 0.62)} fill="none" stroke={light(color, 0.25)} strokeWidth="3.5" strokeLinejoin="round" />)}{glare}</g>;
  if (kind === "goggles") return <g><path d="M47 82L153 82L153 93L47 93Z" fill="#475569" />{xs.map((x) => <rect key={x} x={x - 20} y="71" width="40" height="34" rx="15" fill="#a5f3fc" fillOpacity=".4" stroke={dark(color, 0.35)} strokeWidth="6.5" />)}{xs.map((x) => <rect key={x} x={x - 20} y="71" width="40" height="34" rx="15" fill="none" stroke={light(color, 0.2)} strokeWidth="3.5" />)}{glare}</g>;
  return null;
}

function Hat({ kind, color, p }: { kind: string; color: string; p: Paint }) {
  const s = { fill: p("hat"), stroke: line(color), strokeWidth: 2, strokeLinejoin: "round" as const };
  switch (kind) {
    case "cap":
      return <g><path d="M42 58C40 18 66 0 100 0C134 0 160 18 158 58Q100 36 42 58Z" {...s} /><path d="M100 0Q74 14 70 46M100 0Q126 14 130 46" stroke={dark(color, 0.28)} strokeWidth="2" fill="none" /><path d="M54 28Q62 12 80 7" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".4" /><circle cx="100" cy="0" r="5" fill={dark(color, 0.15)} stroke={line(color)} strokeWidth="1.5" /><path d={starPath(100, 27, 11, 0.55)} fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><path d="M46 52Q100 28 154 52C166 58 164 68 154 67Q100 48 46 67C36 68 34 58 46 52Z" fill={dark(color, 0.14)} stroke={line(color)} strokeWidth="2" /><path d="M56 55Q100 38 144 55" stroke={light(color, 0.4)} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".7" /></g>;
    case "songkok":
      return <g><path d="M42 58L51 6Q100 -8 149 6L158 58Q100 38 42 58Z" fill="#252838" stroke="#0b0d16" strokeWidth="2" strokeLinejoin="round" /><path d="M51 6Q100 18 149 6Q100 -8 51 6Z" fill="#3b4056" /><path d="M60 18L54 46" stroke="#8b93b3" strokeWidth="6" strokeLinecap="round" opacity=".45" /><path d="M43 53Q100 32 157 53" stroke="#4b5170" strokeWidth="2.5" fill="none" /></g>;
    case "beanie":
      return <g><circle cx="100" cy="-8" r="13" fill="#fff" stroke="#b9b4cc" strokeWidth="2" /><path d="M92 -10L96 -6M102 -14L104 -9M106 -4L110 -6" stroke="#cfc9e0" strokeWidth="2" strokeLinecap="round" /><path d="M42 54C42 18 66 2 100 2C134 2 158 18 158 54Z" {...s} /><path d="M46 34L58 26L70 34L82 26L94 34L106 26L118 34L130 26L142 34L154 27" stroke="#fff" strokeWidth="4" fill="none" strokeLinejoin="round" opacity=".85" /><path d="M44 42Q100 26 156 42Q164 50 158 61Q100 44 42 61Q36 50 44 42Z" fill={dark(color, 0.12)} stroke={line(color)} strokeWidth="2" /><path d="M56 42L55 54M70 39L69 51M85 37L85 49M100 36L100 48M115 37L115 49M130 39L131 51M144 42L145 54" stroke={dark(color, 0.32)} strokeWidth="2" strokeLinecap="round" /></g>;
    case "party":
      return <g><path d="M72 32L100 -20L128 32Q100 42 72 32Z" {...s} /><path d="M82 13Q98 20 107 -6M76 26Q112 32 119 14" stroke="#fff" strokeWidth="4.5" fill="none" opacity=".9" /><g fill="#ec4899"><circle cx="99" cy="4" r="3" /><circle cx="92" cy="22" r="3" /></g><circle cx="116" cy="27" r="3" fill="#2563eb" /><path d={starPath(100, -19, 10, 0.5, 7)} fill="#f472b6" stroke="#be185d" strokeWidth="1.5" strokeLinejoin="round" /><path d="M72 32Q100 42 128 32" stroke="#ec4899" strokeWidth="6" fill="none" strokeLinecap="round" /></g>;
    case "crown":
      return <g><path d="M58 42L50 6L76 21L100 -10L124 21L150 6L142 42Q100 30 58 42Z" {...s} stroke="#a3560a" /><path d="M66 32L61 16M80 27L98 2" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".55" /><path d="M58 42Q100 30 142 42L140 50Q100 38 60 50Z" fill={dark(color, 0.12)} stroke="#a3560a" strokeWidth="2" strokeLinejoin="round" /><g fill={light(color, 0.45)} stroke="#a3560a" strokeWidth="1.5"><circle cx="50" cy="5" r="5" /><circle cx="150" cy="5" r="5" /><circle cx="100" cy="-12" r="6" /></g><path d={starPath(100, 21, 10)} fill="#f43f5e" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="74" cy="33" r="4" fill="#38bdf8" stroke="#fff" strokeWidth="1.2" /><circle cx="126" cy="33" r="4" fill="#4ade80" stroke="#fff" strokeWidth="1.2" /></g>;
    case "wizard":
      return <g><path d="M54 42C72 22 80 -8 116 -27Q132 -28 138 -12Q124 -18 122 -8C126 12 136 28 146 42Z" {...s} /><path d="M54 42Q60 36 65 28Q100 20 137 27Q141 35 146 42Q100 52 54 42Z" fill={p("gold")} stroke="#a3560a" strokeWidth="1.5" /><path d="M26 46Q100 22 174 46C178 56 166 62 154 60Q100 48 46 60C34 62 22 56 26 46Z" {...s} /><path d={starPath(100, 11, 8)} fill="#fde047" /><path d={starPath(114, -9, 5)} fill="#fde047" /><Sparkle x={86} y={20} r={4} fill="#fff" /><Sparkle x={121} y={14} r={4} fill="#fff" /></g>;
    default:
      return null;
  }
}

const Cape = ({ fill, color }: { fill: string; color: string }) => <g><path d="M74 124C58 158 40 192 32 216Q52 230 68 220Q84 232 100 221Q116 232 132 220Q148 230 168 216C160 192 142 158 126 124Z" fill={fill} stroke={line(color)} strokeWidth="2" strokeLinejoin="round" /><path d="M62 164Q52 192 50 214M138 164Q148 192 150 214" stroke={dark(color, 0.4)} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".6" /></g>;

function AccessoryBack({ kind, color, p }: { kind?: string; color: string; p: Paint }) {
  switch (kind) {
    case "aura":
      return <g><circle cx="100" cy="118" r="98" fill={p("aura")} /><g fill="#fde047" opacity=".45">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M96 42L100 22L104 42Z" transform={`rotate(${i * 30} 100 118)`} />)}</g></g>;
    case "wings": {
      const feathers: [number, number, string][] = [[-26, 58, "#a78bfa"], [-8, 70, "#60a5fa"], [10, 76, "#4ade80"], [28, 84, "#fde047"], [46, 88, "#fb7185"]];
      const wing = <g>{feathers.map(([a, len, c]) => <g key={a} transform={`rotate(${a} 80 148)`}><ellipse cx={80 - len / 2} cy="148" rx={len / 2} ry="12" fill={c} stroke={line(c)} strokeWidth="2" /><path d={`M${88 - len} 145L${80 - len * 0.45} 145`} stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".6" /></g>)}</g>;
      return <g>{wing}<g transform="translate(200 0) scale(-1 1)">{wing}</g></g>;
    }
    case "cape":
      return <Cape fill={p("acc")} color={color} />;
    case "backpack":
      return <g stroke={line(color)} strokeWidth="2"><rect x="42" y="118" width="116" height="74" rx="24" fill={p("acc")} /><rect x="36" y="152" width="20" height="32" rx="8" fill={dark(color, 0.15)} /><rect x="144" y="152" width="20" height="32" rx="8" fill={dark(color, 0.15)} /></g>;
    default:
      return null;
  }
}

function AccessoryFront({ kind, color, p }: { kind?: string; color: string; p: Paint }) {
  const s = { fill: p("acc"), stroke: line(color), strokeWidth: 2, strokeLinejoin: "round" as const };
  switch (kind) {
    case "scarf":
      return <g><path d="M108 138L126 134L131 170Q121 175 112 171Z" {...s} /><path d="M111 157L129 154M112 164L130 161" stroke="#fff" strokeWidth="3" opacity=".85" /><path d="M66 121Q100 137 134 121Q142 130 134 139Q100 155 66 139Q58 130 66 121Z" {...s} /><path d="M76 126L73 141M88 130L87 146M112 130L113 146M124 126L127 141" stroke="#fff" strokeWidth="3.5" opacity=".85" /></g>;
    case "backpack":
      return <g fill="none" strokeLinecap="round"><path d="M79 126Q76 150 78 176M121 126Q124 150 122 176" stroke={line(color)} strokeWidth="10" /><path d="M79 126Q76 150 78 176M121 126Q124 150 122 176" stroke={light(color, 0.15)} strokeWidth="6.5" /><path d="M74 154L81 154M119 154L126 154" stroke="#fcd34d" strokeWidth="4" /></g>;
    case "cape":
      return <g><path d="M76 124Q100 140 124 124" stroke={dark(color, 0.1)} strokeWidth="7" fill="none" strokeLinecap="round" /><path d={starPath(100, 134, 10)} fill={p("gold")} stroke="#a3560a" strokeWidth="1.5" strokeLinejoin="round" /></g>;
    case "medal":
      return <g strokeLinejoin="round"><path d="M80 125L100 152L120 125" fill="none" stroke="#1e40af" strokeWidth="8" /><path d="M80 125L100 152L120 125" fill="none" stroke="#60a5fa" strokeWidth="3" /><circle cx="100" cy="161" r="14" fill={p("gold")} stroke="#a3560a" strokeWidth="2" /><path d="M100 150C102 155 109 158 108 164C107 169 104 171 100 171C96 171 92 169 92 164C92 161 95 160 95 157C97 158 100 155 100 150Z" fill="#ef4444" /><path d="M100 161C102 164 104 165 103 168Q100 171 97 168C96 165 99 164 100 161Z" fill="#fde047" /></g>;
    case "balloon":
      return <g><path d="M148 172Q168 120 172 44" stroke="#64748b" strokeWidth="1.8" fill="none" /><path d="M173 38L167 47L179 47Z" {...s} /><ellipse cx="173" cy="12" rx="22" ry="27" {...s} /><path d="M160 6Q162 -5 170 -8" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".7" /></g>;
    case "petcat":
      return (
        <g transform="translate(144 176)" strokeLinecap="round">
          <Limb d="M38 54Q54 50 49 34" w={6} fill={color} color={color} />
          <path d="M12 60C8 40 16 28 25 28C36 28 42 42 39 60Z" {...s} /><ellipse cx="25" cy="51" rx="7" ry="9" fill="#fff" opacity=".85" />
          <path d="M8 14L7 -3L20 5L30 5L43 -3L42 14Z" {...s} /><ellipse cx="25" cy="18" rx="20" ry="16" {...s} />
          <path d="M21 4L22 10M25 3L25 10M29 4L28 10" stroke={dark(color, 0.35)} strokeWidth="2" />
          <ellipse cx="25" cy="25" rx="8" ry="6" fill="#fff" opacity=".9" />
          <g className="avatar-blink"><ellipse cx="16.5" cy="18" rx="3.5" ry="4.5" fill="#33203a" /><ellipse cx="33.5" cy="18" rx="3.5" ry="4.5" fill="#33203a" /><circle cx="17.8" cy="16.3" r="1.4" fill="#fff" /><circle cx="34.8" cy="16.3" r="1.4" fill="#fff" /></g>
          <path d="M23 22L27 22L25 24.500Z" fill="#ff5c8a" /><path d="M21 26Q23 28.5 25 26Q27 28.5 29 26" stroke="#33203a" strokeWidth="1.5" fill="none" />
        </g>
      );
    case "aura":
      return <g>{[[24, 50, 10], [178, 64, 12], [22, 178, 12], [176, 196, 9], [40, 6, 7], [160, 0, 8]].map(([x, y, r]) => <path key={`${x}-${y}`} d={starPath(x, y, r, 0.3, 4)} fill="#fff7cc" stroke="#f59e0b" strokeWidth="1.5" strokeLinejoin="round" />)}</g>;
    default:
      return null;
  }
}
