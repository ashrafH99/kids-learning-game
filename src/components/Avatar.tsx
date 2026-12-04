"use client";
import type { AvatarConfig } from "@/lib/types";
import { SHOP_ITEMS, SKIN_TONES } from "@/lib/shopCatalog";

/**
 * Modular layered 2D avatar. Each slot is drawn as an independent SVG layer,
 * so any combination of base, hair, clothes and accessories composes without
 * pre-rendered images. New items only need a new `art` key handled below.
 */
const byId = new Map(SHOP_ITEMS.map((i) => [i.id, i]));
const art = (id: string | null) => (id ? byId.get(id) : undefined);
const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

export default function Avatar({ config, size = 160, className = "", animate = false }: { config: AvatarConfig; size?: number; className?: string; animate?: boolean }) {
  const skin = config.base === "robot" ? "#cbd5e1" : SKIN_TONES[config.skin] ?? SKIN_TONES[0];
  const hairC = config.hairColor;
  const hair = art(config.hair);
  const top = art(config.top);
  const bottom = art(config.bottom);
  const shoes = art(config.shoes);
  const hat = art(config.hat);
  const glasses = art(config.glasses);
  const acc = art(config.accessory);
  const costume = art(config.costume);
  const hideHair = costume?.art === "astronaut" || costume?.art === "knight" || costume?.art === "dragon";

  return (
    <svg viewBox="0 -30 200 280" width={size} height={size * 1.4} className={`${className} ${animate ? "animate-bob" : ""}`} role="img" aria-label="avatar">
      {/* ground shadow */}
      <ellipse cx="100" cy="238" rx="52" ry="7" fill="rgba(0,0,0,.12)" />
      {/* back accessories */}
      {acc?.art === "aura" && <circle cx="100" cy="130" r="98" fill="url(#aura)" />}
      {acc?.art === "wings" && (
        <g opacity=".95">
          <path d="M62 135 C10 90 0 160 30 185 C40 170 55 160 64 150Z" fill="url(#rainbow)" />
          <path d="M138 135 C190 90 200 160 170 185 C160 170 145 160 136 150Z" fill="url(#rainbow)" />
        </g>
      )}
      {acc?.art === "cape" && <path d="M66 122 L134 122 L152 222 L48 222Z" fill={acc.color} />}
      {acc?.art === "backpack" && <rect x="56" y="124" width="88" height="62" rx="16" fill={acc.color} />}
      {costume?.art === "superhero" && <path d="M66 122 L134 122 L150 220 L50 220Z" fill="#dc2626" />}
      {costume?.art === "dragon" && <path d="M138 190 Q185 200 178 160 Q175 150 168 158 Q170 185 132 178Z" fill="#15803d" />}
      {/* back hair */}
      {!hideHair && hair?.art === "long" && <path d="M52 78 Q50 150 70 150 L130 150 Q150 150 148 78Z" fill={hairC} />}
      {!hideHair && hair?.art === "ponytail" && <path d="M140 60 Q178 70 162 130 Q150 110 140 95Z" fill={hairC} />}
      {!hideHair && hair?.art === "tudung" && <path d="M48 80 Q46 150 62 158 L138 158 Q154 150 152 80Z" fill={hair.color} />}
      {/* defs */}
      <defs>
        <radialGradient id="aura"><stop offset="40%" stopColor="#fde68a" stopOpacity=".9" /><stop offset="100%" stopColor="#facc15" stopOpacity="0" /></radialGradient>
        <linearGradient id="rainbow" x1="0" x2="1"><stop offset="0" stopColor="#f43f5e" /><stop offset=".3" stopColor="#facc15" /><stop offset=".6" stopColor="#22c55e" /><stop offset="1" stopColor="#6366f1" /></linearGradient>
      </defs>

      {/* legs */}
      <rect x="76" y="176" width="20" height="46" rx="8" fill={skin} />
      <rect x="104" y="176" width="20" height="46" rx="8" fill={skin} />
      {/* bottoms */}
      {!costume && <Bottom kind={bottom?.art} color={bottom?.color || "#1e3a8a"} />}
      {/* shoes */}
      <Shoes kind={shoes?.art} color={shoes?.color || "#334155"} />
      {/* torso + arms */}
      {!costume ? <Top kind={top?.art} color={top?.color || "#ffffff"} skin={skin} /> : <Costume kind={costume.art} color={costume.color} skin={skin} />}
      {/* neck + head */}
      <rect x="90" y="112" width="20" height="14" fill={config.base === "robot" ? "#94a3b8" : shade(skin, -15)} />
      <Ears base={config.base} skin={skin} />
      {config.base === "robot" ? <rect x="56" y="36" width="88" height="82" rx="24" fill={skin} stroke="#94a3b8" strokeWidth="3" /> : <circle cx="100" cy="78" r="44" fill={skin} />}
      <Face base={config.base} />
      {/* front hair */}
      {!hideHair && <HairFront kind={hair?.art} color={hair?.art === "tudung" ? hair.color : hairC} />}
      {/* glasses */}
      <Glasses kind={glasses?.art} color={glasses?.color || "#111"} />
      {/* hat */}
      <Hat kind={hat?.art} color={hat?.color || "#ef4444"} />
      {/* front accessories */}
      {acc?.art === "scarf" && <g><path d="M74 118 Q100 132 126 118 L126 130 Q100 142 74 130Z" fill={acc.color} /><rect x="112" y="126" width="12" height="30" rx="4" fill={acc.color} /></g>}
      {acc?.art === "backpack" && <g stroke={shade(acc.color, -40)} strokeWidth="5"><line x1="74" y1="124" x2="74" y2="170" /><line x1="126" y1="124" x2="126" y2="170" /></g>}
      {acc?.art === "medal" && <g><path d="M90 118 L100 140 L110 118" fill="none" stroke="#2563eb" strokeWidth="5" /><circle cx="100" cy="146" r="10" fill="#f59e0b" stroke="#b45309" strokeWidth="2" /><text x="100" y="151" fontSize="12" textAnchor="middle">🔥</text></g>}
      {acc?.art === "balloon" && <g><line x1="152" y1="165" x2="170" y2="60" stroke="#64748b" strokeWidth="1.5" /><ellipse cx="172" cy="40" rx="18" ry="22" fill={acc.color} /><path d="M168 60 L176 60 L172 66Z" fill={acc.color} /></g>}
      {acc?.art === "petcat" && <g transform="translate(150 190)"><ellipse cx="18" cy="30" rx="18" ry="14" fill={acc.color} /><circle cx="18" cy="12" r="13" fill={acc.color} /><path d="M7 4 L9 -8 L16 2Z M29 4 L27 -8 L20 2Z" fill={acc.color} /><circle cx="13" cy="11" r="2" fill="#111" /><circle cx="23" cy="11" r="2" fill="#111" /><path d="M16 16 Q18 18 20 16" stroke="#111" fill="none" /></g>}
      {acc?.art === "aura" && <g fill="#facc15">{[[30, 60], [170, 70], [40, 200], [165, 190]].map(([x, y], i) => <text key={i} x={x} y={y} fontSize="16">✨</text>)}</g>}
    </svg>
  );
}

function Bottom({ kind, color }: { kind?: string; color: string }) {
  switch (kind) {
    case "shorts":
      return <path d="M72 168 L128 168 L128 196 L104 196 L100 182 L96 196 L72 196Z" fill={color} />;
    case "skirt":
      return <path d="M72 166 L128 166 L140 204 L60 204Z" fill={color} />;
    case "sampin":
      return <g><rect x="74" y="166" width="52" height="52" rx="6" fill="#1e293b" /><path d="M70 166 L130 166 L134 196 L66 196Z" fill={color} /><path d="M70 176 L130 176 M68 186 L132 186" stroke="#fde047" strokeWidth="2" strokeDasharray="4 3" /></g>;
    default:
      return <g fill={color}><rect x="74" y="166" width="24" height="54" rx="6" /><rect x="102" y="166" width="24" height="54" rx="6" /><rect x="74" y="166" width="52" height="16" rx="4" /></g>;
  }
}

function Shoes({ kind, color }: { kind?: string; color: string }) {
  if (kind === "sandals") return <g fill={color}><ellipse cx="84" cy="224" rx="14" ry="5" /><ellipse cx="116" cy="224" rx="14" ry="5" /></g>;
  if (kind === "boots") return <g fill={color}><rect x="72" y="200" width="26" height="26" rx="6" /><rect x="102" y="200" width="26" height="26" rx="6" /></g>;
  const fill = kind === "rainbow" ? "url(#rainbow)" : color;
  return (
    <g>
      <ellipse cx="84" cy="222" rx="16" ry="9" fill={fill} stroke="#334155" strokeWidth="2" />
      <ellipse cx="116" cy="222" rx="16" ry="9" fill={fill} stroke="#334155" strokeWidth="2" />
      {kind === "sneakers" && <path d="M74 220 L94 220 M106 220 L126 220" stroke="#fff" strokeWidth="3" />}
    </g>
  );
}

function Top({ kind, color, skin }: { kind?: string; color: string; skin: string }) {
  const sleeve = kind === "hoodie" || kind === "bajumelayu" || kind === "bajukurung" ? 168 : 146;
  return (
    <g>
      <rect x="44" y="122" width="18" height={sleeve - 122} rx="9" fill={color} />
      <rect x="138" y="122" width="18" height={sleeve - 122} rx="9" fill={color} />
      <rect x="45" y={sleeve - 4} width="16" height={176 - sleeve} rx="8" fill={skin} />
      <rect x="139" y={sleeve - 4} width="16" height={176 - sleeve} rx="8" fill={skin} />
      <circle cx="53" cy="176" r="9" fill={skin} />
      <circle cx="147" cy="176" r="9" fill={skin} />
      <path d={kind === "bajukurung" ? "M62 118 L138 118 L146 196 L54 196Z" : "M62 118 L138 118 L138 176 L62 176Z"} fill={color} stroke={shade(color, -30)} strokeWidth="2" />
      {kind === "stripe" && <g stroke="#fff" strokeWidth="5" opacity=".8"><line x1="62" y1="136" x2="138" y2="136" /><line x1="62" y1="152" x2="138" y2="152" /><line x1="62" y1="168" x2="138" y2="168" /></g>}
      {kind === "jersey" && <text x="100" y="160" fontSize="28" fontWeight="900" textAnchor="middle" fill="#1e3a8a">10</text>}
      {kind === "hoodie" && <g><path d="M80 118 Q100 138 120 118" fill="none" stroke={shade(color, -40)} strokeWidth="4" /><rect x="80" y="150" width="40" height="18" rx="6" fill={shade(color, -20)} /></g>}
      {kind === "bajumelayu" && <g fill="#fde047"><circle cx="100" cy="130" r="2.5" /><circle cx="100" cy="140" r="2.5" /><circle cx="100" cy="150" r="2.5" /></g>}
      {kind === "bajukurung" && <g fill="#fff" opacity=".7">{[[78, 140], [118, 150], [92, 170], [128, 180], [70, 182]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" />)}</g>}
      {kind === "tee" && color === "#ffffff" && <path d="M90 118 L100 130 L110 118" fill="none" stroke="#94a3b8" strokeWidth="2" />}
    </g>
  );
}

function Costume({ kind, color, skin }: { kind: string; color: string; skin: string }) {
  const arms = (c: string) => (
    <g>
      <rect x="44" y="122" width="18" height="50" rx="9" fill={c} />
      <rect x="138" y="122" width="18" height="50" rx="9" fill={c} />
      <circle cx="53" cy="176" r="9" fill={kind === "knight" || kind === "astronaut" ? "#e2e8f0" : skin} />
      <circle cx="147" cy="176" r="9" fill={kind === "knight" || kind === "astronaut" ? "#e2e8f0" : skin} />
    </g>
  );
  const legs = (c: string) => <g fill={c}><rect x="74" y="166" width="24" height="54" rx="6" /><rect x="102" y="166" width="24" height="54" rx="6" /></g>;
  switch (kind) {
    case "superhero":
      return <g>{legs("#1d4ed8")}{arms("#2563eb")}<rect x="62" y="118" width="76" height="58" rx="8" fill="#2563eb" /><path d="M86 132 L114 132 L100 160Z" fill="#facc15" /><rect x="62" y="166" width="76" height="8" fill="#facc15" /></g>;
    case "astronaut":
      return <g>{legs("#e5e7eb")}{arms("#e5e7eb")}<rect x="62" y="118" width="76" height="58" rx="12" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" /><rect x="84" y="134" width="32" height="20" rx="4" fill="#3b82f6" /><circle cx="100" cy="78" r="54" fill="#bfdbfe" opacity=".35" stroke="#e2e8f0" strokeWidth="6" /></g>;
    case "knight":
      return <g>{legs("#94a3b8")}{arms("#94a3b8")}<rect x="62" y="118" width="76" height="58" rx="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="3" /><path d="M100 124 L100 170 M82 146 L118 146" stroke="#dc2626" strokeWidth="6" /><path d="M56 30 Q100 0 144 30 L144 70 L56 70Z" fill="#94a3b8" /><rect x="70" y="62" width="60" height="6" fill="#475569" /></g>;
    case "dragon":
      return <g>{legs("#16a34a")}{arms("#16a34a")}<rect x="62" y="118" width="76" height="58" rx="14" fill="#22c55e" /><ellipse cx="100" cy="150" rx="22" ry="24" fill="#fde68a" /><path d="M56 50 Q100 -6 144 50 L148 34 L136 38 L132 20 L120 30 L112 10 L100 26 L88 10 L80 30 L68 20 L64 38 L52 34Z" fill="#16a34a" /></g>;
    case "scientist":
      return <g>{legs("#1e3a8a")}{arms("#f8fafc")}<path d="M60 118 L140 118 L144 206 L56 206Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><path d="M100 118 L100 206" stroke="#cbd5e1" strokeWidth="2" /><rect x="110" y="134" width="14" height="16" rx="2" fill="#bae6fd" /><text x="117" y="146" fontSize="10" textAnchor="middle">🧪</text></g>;
    case "merdeka":
      return <g>{legs("#1e3a8a")}{arms("#dc2626")}<rect x="62" y="118" width="76" height="58" rx="8" fill="#fff" /><g fill="#dc2626">{[0, 1, 2, 3].map((i) => <rect key={i} x="62" y={124 + i * 14} width="76" height="7" />)}</g><rect x="62" y="118" width="36" height="30" fill="#1e3a8a" /><text x="80" y="140" fontSize="16" textAnchor="middle" fill="#facc15">☪</text></g>;
    default:
      return <g>{legs(color)}{arms(color)}<rect x="62" y="118" width="76" height="58" rx="8" fill={color} /></g>;
  }
}

function Ears({ base, skin }: { base: string; skin: string }) {
  if (base === "cat") return <g fill={skin} stroke={shade(skin, -40)} strokeWidth="2"><path d="M62 52 L66 14 L94 40Z" /><path d="M138 52 L134 14 L106 40Z" /><path d="M68 44 L70 24 L86 40Z" fill="#fda4af" stroke="none" /><path d="M132 44 L130 24 L114 40Z" fill="#fda4af" stroke="none" /></g>;
  if (base === "bunny") return <g fill={skin} stroke={shade(skin, -40)} strokeWidth="2"><ellipse cx="80" cy="22" rx="11" ry="32" /><ellipse cx="120" cy="22" rx="11" ry="32" /><ellipse cx="80" cy="24" rx="5" ry="22" fill="#fda4af" stroke="none" /><ellipse cx="120" cy="24" rx="5" ry="22" fill="#fda4af" stroke="none" /></g>;
  if (base === "robot") return <g><line x1="100" y1="36" x2="100" y2="16" stroke="#64748b" strokeWidth="4" /><circle cx="100" cy="13" r="7" fill="#f43f5e" /><rect x="46" y="66" width="10" height="24" rx="4" fill="#94a3b8" /><rect x="144" y="66" width="10" height="24" rx="4" fill="#94a3b8" /></g>;
  return <g fill={skin}><circle cx="56" cy="82" r="9" /><circle cx="144" cy="82" r="9" /></g>;
}

function Face({ base }: { base: string }) {
  if (base === "robot")
    return <g><rect x="68" y="62" width="64" height="34" rx="10" fill="#0f172a" /><rect x="78" y="72" width="14" height="10" rx="3" fill="#22d3ee" /><rect x="108" y="72" width="14" height="10" rx="3" fill="#22d3ee" /><path d="M88 89 Q100 94 112 89" stroke="#22d3ee" strokeWidth="3" fill="none" /></g>;
  return (
    <g>
      <ellipse cx="82" cy="82" rx="6" ry="7.5" fill="#1f2937" />
      <ellipse cx="118" cy="82" rx="6" ry="7.5" fill="#1f2937" />
      <circle cx="84" cy="79" r="2.2" fill="#fff" />
      <circle cx="120" cy="79" r="2.2" fill="#fff" />
      <ellipse cx="72" cy="96" rx="8" ry="5" fill="#fb7185" opacity=".45" />
      <ellipse cx="128" cy="96" rx="8" ry="5" fill="#fb7185" opacity=".45" />
      <path d="M90 100 Q100 110 110 100" stroke="#7f1d1d" strokeWidth="3" fill="none" strokeLinecap="round" />
      {base === "cat" && <g stroke="#475569" strokeWidth="1.5"><line x1="60" y1="94" x2="76" y2="96" /><line x1="60" y1="100" x2="76" y2="99" /><line x1="140" y1="94" x2="124" y2="96" /><line x1="140" y1="100" x2="124" y2="99" /><path d="M97 92 L103 92 L100 96Z" fill="#f472b6" /></g>}
      {base === "bunny" && <path d="M97 92 L103 92 L100 96Z" fill="#f472b6" />}
    </g>
  );
}

function HairFront({ kind, color }: { kind?: string; color: string }) {
  switch (kind) {
    case "short":
      return <path d="M56 72 Q58 30 100 30 Q142 30 144 72 Q130 52 100 54 Q72 52 56 72Z" fill={color} />;
    case "long":
    case "ponytail":
      return <path d="M54 80 Q52 30 100 30 Q148 30 146 80 Q138 54 116 50 Q100 62 84 50 Q62 54 54 80Z" fill={color} />;
    case "curly":
      return <g fill={color}>{[[62, 60], [74, 42], [92, 34], [110, 34], [128, 42], [140, 60], [58, 78], [142, 78]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="14" />)}</g>;
    case "bun":
      return <g fill={color}><circle cx="100" cy="24" r="16" /><path d="M56 72 Q58 32 100 32 Q142 32 144 72 Q128 52 100 52 Q72 52 56 72Z" /></g>;
    case "spiky":
      return <path d="M54 74 L58 40 L70 50 L74 22 L88 42 L100 14 L112 42 L126 22 L130 50 L142 40 L146 74 Q130 54 100 54 Q70 54 54 74Z" fill={color} />;
    case "tudung":
      return <path d="M52 86 Q48 26 100 26 Q152 26 148 86 Q146 58 128 46 Q100 38 72 46 Q54 58 52 86Z M52 86 Q56 124 100 128 Q144 124 148 86 L152 112 Q140 140 100 142 Q60 140 48 112Z" fill={color} />;
    default:
      return null;
  }
}

function Glasses({ kind, color }: { kind?: string; color: string }) {
  if (!kind) return null;
  if (kind === "round") return <g fill="none" stroke={color} strokeWidth="3"><circle cx="82" cy="82" r="12" /><circle cx="118" cy="82" r="12" /><line x1="94" y1="82" x2="106" y2="82" /></g>;
  if (kind === "sun") return <g fill="#111827"><rect x="66" y="72" width="30" height="20" rx="8" /><rect x="104" y="72" width="30" height="20" rx="8" /><rect x="94" y="78" width="12" height="4" /></g>;
  if (kind === "star") return <g fill={color} stroke="#b45309" strokeWidth="1.5">{[82, 118].map((x) => <path key={x} d={`M${x} 66 L${x + 5} 77 L${x + 16} 78 L${x + 8} 86 L${x + 10} 98 L${x} 91 L${x - 10} 98 L${x - 8} 86 L${x - 16} 78 L${x - 5} 77Z`} />)}</g>;
  if (kind === "goggles") return <g><rect x="54" y="74" width="92" height="8" fill="#334155" /><rect x="66" y="70" width="30" height="22" rx="10" fill="#67e8f9" opacity=".8" stroke={color} strokeWidth="3" /><rect x="104" y="70" width="30" height="22" rx="10" fill="#67e8f9" opacity=".8" stroke={color} strokeWidth="3" /></g>;
  return null;
}

function Hat({ kind, color }: { kind?: string; color: string }) {
  switch (kind) {
    case "cap":
      return <g><path d="M56 56 Q60 22 100 22 Q140 22 144 56Z" fill={color} /><path d="M56 56 L30 62 Q40 52 60 50Z" fill={shade(color, -30)} /><circle cx="100" cy="22" r="4" fill={shade(color, -30)} /></g>;
    case "songkok":
      return <g><path d="M60 54 L64 24 L136 24 L140 54Z" fill={color} /><rect x="60" y="50" width="80" height="5" fill="#374151" /></g>;
    case "beanie":
      return <g><path d="M54 60 Q56 16 100 16 Q144 16 146 60Z" fill={color} /><rect x="52" y="52" width="96" height="12" rx="6" fill={shade(color, -25)} /><circle cx="100" cy="14" r="8" fill="#fff" /></g>;
    case "party":
      return <g><path d="M80 40 L100 -2 L120 40Z" fill={color} /><circle cx="100" cy="-2" r="6" fill="#ec4899" /><path d="M86 28 L114 28" stroke="#fff" strokeWidth="3" /></g>;
    case "crown":
      return <path d="M66 44 L68 12 L84 28 L100 6 L116 28 L132 12 L134 44Z" fill={color} stroke="#b45309" strokeWidth="2" />;
    case "wizard":
      return <g><ellipse cx="100" cy="44" rx="58" ry="10" fill={color} /><path d="M68 44 L104 -24 L132 44Z" fill={color} /><text x="96" y="30" fontSize="16" fill="#facc15">★</text><text x="110" y="10" fontSize="10" fill="#facc15">✦</text></g>;
    default:
      return null;
  }
}
