/**
 * The clickable isometric sect: one inline SVG, fixed hotspot coordinates,
 * building art that grows with level, and six decoration slots.
 * Doc §2: "背景图 + 固定坐标的可点击建筑区域 + 详情弹窗" — no engine, no free movement.
 */
import type { KeyboardEvent, ReactNode } from "react";
import { Box, HipRoof, IsoEllipse, poly } from "./iso";
import { Decoration } from "./Decorations";
import { BUILDING } from "../i18n";
import { SvgArt, hasArt } from "../art";
import type { BuildingType } from "../game/types";

export type Hotspot = BuildingType | "pet" | "garden";
export type TimeOfDay = "day" | "dusk" | "night";

export const SLOT_POS: Record<number, [number, number]> = {
  1: [395, 385],
  2: [610, 385],
  3: [500, 455],
  4: [335, 335],
  5: [665, 335],
  6: [500, 575],
};

const HOTSPOT_POS: Record<Hotspot, [number, number]> = {
  hall: [500, 300],
  mine: [262, 420],
  array: [738, 420],
  pet: [345, 548],
  garden: [655, 548],
};

export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

interface Props {
  levels: Record<BuildingType, number>;
  /** slot → decoration item id */
  decorations: Record<number, string>;
  pending?: Partial<Record<"mine" | "array", number>>;
  time?: TimeOfDay;
  onSelect?: (h: Hotspot) => void;
  /** Garden placement mode: highlight slots and make them clickable. */
  slotMode?: { selected: number | null; onPick: (slot: number) => void };
  compact?: boolean;
  title?: string;
}

const SKY: Record<TimeOfDay, [string, string, string]> = {
  day: ["#cfe6ea", "#eef3e6", "#f6f0de"],
  dusk: ["#f2b88f", "#f6d6b0", "#f4ead2"],
  night: ["#121a33", "#26305a", "#3c3f66"],
};

export function SectScene({ levels, decorations, pending = {}, time = "day", onSelect, slotMode, compact, title }: Props) {
  const night = time === "night";
  const interactive = !!onSelect && !slotMode;
  // Narrow screens get a tighter crop so text and hit areas stay large.
  const viewBox = compact ? "110 150 780 520" : "0 0 1000 700";

  /** Painted sprite when its file exists (anchored at the ground point), otherwise the SVG drawing. */
  const sprite = (key: string, x: number, y: number, width: number, fallback: ReactNode, level?: number) =>
    hasArt(key) ? (
      <g>
        <SvgArt id={key} x={x} y={y} width={width} dim={night} />
        {level !== undefined && <LevelPips x={x} y={y - 8} level={level} />}
      </g>
    ) : (
      fallback
    );

  const hot = (id: Hotspot, art: ReactNode, hitR: number) => {
    const [x, y] = HOTSPOT_POS[id];
    const label = BUILDING[id];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect?.(id);
      }
    };
    return (
      <g
        key={id}
        className={interactive ? "hotspot" : undefined}
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? `${label.en} (${label.zh})` : undefined}
        onClick={interactive ? () => onSelect?.(id) : undefined}
        onKeyDown={interactive ? onKey : undefined}
        // in garden placement mode, buildings must not block taps on the slots
        pointerEvents={interactive ? undefined : "none"}
        data-hotspot={id}
      >
        {/* generous invisible hit area (doc risk ②: small targets on mobile) */}
        <ellipse cx={x} cy={y - hitR * 0.35} rx={hitR} ry={hitR * 0.85} fill="transparent" />
        {art}
        <NamePlate x={x} y={y + 40} zh={label.zh} en={label.en} night={night} />
      </g>
    );
  };

  return (
    <svg viewBox={viewBox} className="block h-auto w-full select-none" role="img" aria-label={title ?? "Sect map (宗门)"}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKY[time][0]} />
          <stop offset="0.55" stopColor={SKY[time][1]} />
          <stop offset="1" stopColor={SKY[time][2]} />
        </linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#3b5a4c" : "#a9cf8f"} />
          <stop offset="1" stopColor={night ? "#2c4a3d" : "#86b873"} />
        </linearGradient>
        <linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#4b4458" : "#a08c74"} />
          <stop offset="1" stopColor={night ? "#2a2538" : "#6e5c4a"} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="glowJade">
          <stop offset="0" stopColor="#d8fff0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#5fe0b0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="glowGold">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f3c34a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lantern">
          <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width="1000" height="700" fill="url(#sky)" />
      <Celestial time={time} />
      <Mountains night={night} />
      <Clouds night={night} />

      {/* floating island */}
      <polygon points="70,420 500,635 930,420 930,470 500,700 70,470" fill="url(#cliff)" />
      <polygon points="70,420 500,205 930,420 500,635" fill="url(#grass)" stroke={night ? "#24392f" : "#6e9b5c"} strokeWidth="2" />
      <GroundDetails night={night} />

      {/* draw back-to-front so nearer art overlaps farther art */}
      {hot("hall", sprite(`buildings/hall-${levels.hall}`, 500, 348, 280, <Hall level={levels.hall} x={500} y={300} night={night} />, levels.hall), 120)}
      {[4, 5, 1, 2].map((s) => (
        <Slot key={s} slot={s} item={decorations[s]} slotMode={slotMode} dim={night} />
      ))}
      {hot("mine", sprite(`buildings/mine-${levels.mine}`, 262, 458, 210, <Mine level={levels.mine} x={262} y={420} />, levels.mine), 95)}
      {hot("array", sprite(`buildings/array-${levels.array}`, 738, 458, 220, <QiArray level={levels.array} x={738} y={420} />, levels.array), 95)}
      {[3].map((s) => (
        <Slot key={s} slot={s} item={decorations[s]} slotMode={slotMode} dim={night} />
      ))}
      {hot("pet", sprite("places/fox-den", 345, 584, 150, <PetLodge x={345} y={548} night={night} />), 75)}
      {hot("garden", sprite("places/garden-gate", 655, 584, 150, <GardenGate x={655} y={548} />), 75)}
      <Slot slot={6} item={decorations[6]} slotMode={slotMode} dim={night} />

      {Object.entries(decorations).some(([, id]) => id === "peach") && <Petals />}

      {(["mine", "array"] as const).map((b) =>
        (pending[b] ?? 0) > 0 ? <PendingBadge key={b} x={HOTSPOT_POS[b][0]} y={HOTSPOT_POS[b][1] - 150} amount={pending[b]!} kind={b} /> : null,
      )}
    </svg>
  );
}

// ---------------------------------------------------------------- scenery

function Celestial({ time }: { time: TimeOfDay }) {
  if (time === "night")
    return (
      <g>
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 137) % 1000} cy={(i * 53) % 220} r={i % 5 === 0 ? 1.8 : 1} fill="#fff" opacity={0.4 + (i % 3) * 0.2} className={i % 4 === 0 ? "twinkle" : undefined} />
        ))}
        <circle cx="840" cy="90" r="34" fill="#fbf3d5" />
        <circle cx="854" cy="80" r="30" fill="#26305a" opacity="0.25" />
      </g>
    );
  return <circle cx="820" cy="100" r={time === "dusk" ? 40 : 30} fill={time === "dusk" ? "#f08a5d" : "#fff6d8"} opacity={0.9} />;
}

function Mountains({ night }: { night: boolean }) {
  const far = night ? "#2f3760" : "#b9cfc8";
  const mid = night ? "#283052" : "#93b3a8";
  return (
    <g>
      <path d="M0,330 L80,220 L150,270 L240,150 L330,260 L420,200 L520,290 L610,170 L700,250 L780,190 L880,280 L1000,210 L1000,420 L0,420 Z" fill={far} opacity="0.8" />
      <path d="M0,380 L100,300 L190,350 L300,270 L400,360 L560,330 L680,280 L790,340 L900,300 L1000,360 L1000,440 L0,440 Z" fill={mid} opacity="0.75" />
    </g>
  );
}

function Clouds({ night }: { night: boolean }) {
  const c = night ? "#5a6390" : "#ffffff";
  const cloud = (x: number, y: number, s: number, k: string) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${s})`} opacity={night ? 0.35 : 0.85}>
      <ellipse cx="0" cy="0" rx="60" ry="16" fill={c} />
      <ellipse cx="-22" cy="-10" rx="26" ry="16" fill={c} />
      <ellipse cx="18" cy="-14" rx="30" ry="20" fill={c} />
    </g>
  );
  return (
    <g>
      <g className="drift-slow">{cloud(160, 120, 1, "a")}{cloud(620, 80, 0.8, "b")}</g>
      <g className="drift-fast">{cloud(420, 190, 0.7, "c")}{cloud(900, 160, 0.9, "d")}</g>
      {/* mist below the island */}
      {cloud(120, 520, 1.6, "e")}
      {cloud(880, 540, 1.5, "f")}
      {cloud(500, 690, 2.2, "g")}
    </g>
  );
}

function GroundDetails({ night }: { night: boolean }) {
  const path = night ? "#6b6a74" : "#e3d6b8";
  const edge = night ? "#55535e" : "#c9b994";
  return (
    <g>
      {/* stone paths: hall → courtyard → each building */}
      <polygon points="485,345 515,345 515,560 485,560" fill={path} stroke={edge} transform="skewY(0)" opacity="0.95" />
      <polygon points={`500,455 ${262 + 30},${420 + 10} ${262 + 40},${420 + 30} 500,480`} fill={path} stroke={edge} />
      <polygon points={`500,455 ${738 - 30},${420 + 10} ${738 - 40},${420 + 30} 500,480`} fill={path} stroke={edge} />
      <polygon points="500,520 360,560 380,575 500,545" fill={path} stroke={edge} />
      <polygon points="500,520 640,560 620,575 500,545" fill={path} stroke={edge} />
      {/* grass tufts */}
      {[
        [150, 420], [240, 360], [700, 300], [860, 410], [420, 600], [590, 610], [300, 480], [720, 500], [560, 260], [430, 260],
      ].map(([x, y], i) => (
        <path key={i} d={`M${x},${y} l-4,-9 M${x},${y} l0,-12 M${x},${y} l5,-9`} stroke={night ? "#4f7a63" : "#5f9550"} strokeWidth="2" strokeLinecap="round" />
      ))}
      {/* edge rocks */}
      {[[110, 438], [880, 445], [500, 628], [300, 545]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="12" ry="6" fill={night ? "#57536a" : "#b7a98f"} />
      ))}
    </g>
  );
}

function NamePlate({ x, y, zh, en, night }: { x: number; y: number; zh: string; en: string; night: boolean }) {
  // English is the main line, Chinese sits below in parentheses (HANDOFF C3).
  const w = Math.max(en.length * 9.4 + 24, (zh.length + 2) * 13 + 20);
  return (
    <g pointerEvents="none">
      <rect x={x - w / 2} y={y} width={w} height="42" rx="8" fill={night ? "rgba(23,20,17,.78)" : "rgba(251,248,241,.92)"} stroke={night ? "#c99a2e" : "#a5301f"} strokeWidth="1.5" />
      <text x={x} y={y + 20} textAnchor="middle" fontSize="17" fontWeight="700" fill={night ? "#f3d98b" : "#3a2a1c"} className="font-serif">
        {en}
      </text>
      <text x={x} y={y + 36} textAnchor="middle" fontSize="12" fill={night ? "#d8cfbf" : "#6b5b4a"} lang="zh">
        ({zh})
      </text>
    </g>
  );
}

function PendingBadge({ x, y, amount, kind }: { x: number; y: number; amount: number; kind: "mine" | "array" }) {
  const text = `+${amount}`;
  const w = 46 + text.length * 11;
  return (
    <g className="bob" pointerEvents="none" data-badge={kind}>
      <rect x={x - w / 2} y={y} width={w} height="34" rx="17" fill="#c8402b" stroke="#fff3c4" strokeWidth="2" />
      <text x={x - w / 2 + 20} y={y + 23} textAnchor="middle" fontSize="18">{kind === "mine" ? "💎" : "✨"}</text>
      <text x={x + 12} y={y + 23} textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">
        {text}
      </text>
      <path d={`M${x - 7},${y + 33} L${x},${y + 43} L${x + 7},${y + 33}`} fill="#c8402b" />
    </g>
  );
}

/** Falling peach petals across the island once a peach tree is planted. */
function Petals() {
  return (
    <g pointerEvents="none">
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse
          key={i}
          cx={120 + ((i * 71) % 760)}
          cy={200 + ((i * 37) % 260)}
          rx="5"
          ry="3"
          fill={i % 2 ? "#f7b6c8" : "#f39ab4"}
          className="petal"
          style={{ animationDelay: `${(i * 0.53) % 7}s`, transformBox: "fill-box" }}
        />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- buildings

const WALL = { top: "#efe3c7", left: "#f6ecd6", right: "#dccaa5" };
const RED = { top: "#b8432e", left: "#c8402b", right: "#9c2f1f" };

function Hall({ level, x, y, night }: { level: number; x: number; y: number; night: boolean }) {
  const gold = level >= 4;
  const roof = gold
    ? { light: "#e6b94a", dark: "#b8862a", rim: "#fff1c1" }
    : { light: "#3f7f7a", dark: "#2b5753", rim: "#e9c25a" };
  const podiumA = 70 + level * 8;
  return (
    <g>
      {gold && <circle cx={x} cy={y - 90} r="150" fill="url(#glowGold)" className="pulse" />}
      {/* stone podium with steps */}
      <Box x={x} y={y} a={podiumA} b={podiumA * 0.7} h={14} top="#d9cfbd" left="#c8bca6" right="#aa9d86" />
      <polygon points={poly(x, y, [[-14, podiumA * 0.7, 0], [14, podiumA * 0.7, 0], [14, podiumA * 0.7 + 20, 0], [-14, podiumA * 0.7 + 20, 0]])} fill="#cfc4ae" />
      {level >= 2 && (
        <>
          <Box x={x - 62} y={y + 18} a={26} b={22} h={30} z={14} {...WALL} />
          <HipRoof x={x - 62} y={y + 18} a={26} b={22} z={44} rise={20} overhang={10} {...roof} />
          <Box x={x + 66} y={y + 10} a={26} b={22} h={30} z={14} {...WALL} />
          <HipRoof x={x + 66} y={y + 10} a={26} b={22} z={44} rise={20} overhang={10} {...roof} />
        </>
      )}
      {/* main hall */}
      <Box x={x} y={y} a={52} b={36} h={52} z={14} {...WALL} />
      {/* red columns and door on front faces */}
      {[-40, -14, 14, 40].map((cx) => (
        <polygon key={cx} points={poly(x, y, [[cx - 3, 36, 14], [cx + 3, 36, 14], [cx + 3, 36, 66], [cx - 3, 36, 66]])} fill={RED.left} />
      ))}
      <polygon points={poly(x, y, [[-10, 36, 14], [10, 36, 14], [10, 36, 46], [-10, 36, 46]])} fill="#7a2a1c" />
      {[-30, 0, 30].map((cy) => (
        <polygon key={cy} points={poly(x, y, [[52, cy - 3, 14], [52, cy + 3, 14], [52, cy + 3, 66], [52, cy - 3, 66]])} fill={RED.right} />
      ))}
      <HipRoof x={x} y={y} a={52} b={36} z={66} rise={34} overhang={18} {...roof} />
      {level >= 3 && (
        <>
          <Box x={x} y={y} a={34} b={22} h={22} z={88} {...WALL} />
          <HipRoof x={x} y={y} a={34} b={22} z={110} rise={26} overhang={14} {...roof} />
        </>
      )}
      {level >= 4 && (
        <>
          <Box x={x} y={y} a={20} b={14} h={16} z={130} {...WALL} />
          <HipRoof x={x} y={y} a={20} b={14} z={146} rise={22} overhang={10} {...roof} />
          <circle cx={x} cy={y - 178} r="7" fill="#fff1c1" stroke="#b8862a" strokeWidth="2" />
        </>
      )}
      {/* plaque */}
      <rect x={x - 22} y={y - 42} width="44" height="16" rx="2" fill="#2b2118" stroke="#e9c25a" strokeWidth="1.5" />
      <text x={x} y={y - 30} textAnchor="middle" fontSize="11" fill="#f3d98b" className="font-serif" fontWeight="700">
        万道仙宗
      </text>
      {/* lanterns */}
      {[-46, 46].map((dx) => (
        <g key={dx}>
          {night && <circle cx={x + dx} cy={y + 10} r="22" fill="url(#lantern)" />}
          <ellipse cx={x + dx} cy={y + 10} rx="6" ry="8" fill="#d9472f" stroke="#7a2a1c" />
        </g>
      ))}
      <LevelPips x={x} y={y + 30} level={level} />
    </g>
  );
}

function Mine({ level, x, y }: { level: number; x: number; y: number }) {
  const crystals: [number, number, number][] = [
    [-34, 6, 26], [30, 4, 30], [-8, -18, 38], [12, 16, 22], [-48, -8, 20], [46, -10, 24], [0, 2, 46], [-22, 20, 18],
  ];
  const count = Math.min(crystals.length, 2 + level * 2);
  return (
    <g>
      {level >= 4 && <circle cx={x} cy={y - 50} r="110" fill="url(#glowJade)" className="pulse" />}
      {/* rocky mound */}
      <path d={`M${x - 80},${y + 10} L${x - 60},${y - 40} L${x - 20},${y - 70} L${x + 25},${y - 62} L${x + 70},${y - 30} L${x + 84},${y + 12} L${x},${y + 40} Z`} fill="#8d8174" stroke="#5e554b" strokeWidth="2" />
      <path d={`M${x - 20},${y - 70} L${x + 25},${y - 62} L${x + 70},${y - 30} L${x + 84},${y + 12} L${x},${y + 40} L${x + 10},${y - 20} Z`} fill="#6f655a" />
      {level >= 2 && (
        <g>
          {/* timber mine entrance */}
          <path d={`M${x - 34},${y + 18} L${x - 34},${y - 16} L${x - 4},${y - 22} L${x - 4},${y + 30}`} fill="#2b2118" />
          <path d={`M${x - 38},${y + 18} L${x - 38},${y - 18} L${x},${y - 26} L${x},${y + 32}`} fill="none" stroke="#8a5a32" strokeWidth="5" strokeLinejoin="round" />
        </g>
      )}
      {crystals.slice(0, count).map(([dx, dy, h], i) => (
        <Crystal key={i} x={x + dx} y={y + dy - 14} h={h * (0.8 + level * 0.1)} bright={level >= 3} />
      ))}
      {level >= 3 && (
        <g>
          {/* ore cart */}
          <Box x={x + 56} y={y + 34} a={14} b={10} h={12} top="#5b3a22" left="#8a5a32" right="#6b4426" />
          <circle cx={x + 52} cy={y + 50} r="4" fill="#2b2118" />
          <circle cx={x + 70} cy={y + 44} r="4" fill="#2b2118" />
          <polygon points={`${x + 52},${y + 28} ${x + 60},${y + 18} ${x + 68},${y + 26}`} fill="#7fe3c2" />
        </g>
      )}
      <LevelPips x={x} y={y + 30} level={level} />
    </g>
  );
}

function Crystal({ x, y, h, bright }: { x: number; y: number; h: number; bright: boolean }) {
  const w = h * 0.28;
  return (
    <g className={bright ? "shimmer" : undefined}>
      <polygon points={`${x},${y - h} ${x + w},${y - h * 0.7} ${x + w},${y} ${x},${y + w * 0.4} ${x - w},${y} ${x - w},${y - h * 0.7}`} fill="#58cfa6" stroke="#1d6a4a" strokeWidth="1.5" />
      <polygon points={`${x},${y - h} ${x + w},${y - h * 0.7} ${x + w},${y} ${x},${y + w * 0.4}`} fill="#2f9a6c" />
      <line x1={x - w * 0.5} y1={y - h * 0.6} x2={x - w * 0.5} y2={y - h * 0.2} stroke="#e8fff6" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

function QiArray({ level, x, y }: { level: number; x: number; y: number }) {
  const pillars = 2 + level * 2;
  const r = 58;
  return (
    <g>
      {level >= 4 && <circle cx={x} cy={y - 40} r="120" fill="url(#glowJade)" className="pulse" />}
      {/* stone disc with thickness */}
      <ellipse cx={x} cy={y + 8} rx={r * 1.414 + 6} ry={r * 0.707 + 3} fill="#9a917f" />
      <IsoEllipse cx={x} cy={y} r={r + 4} fill="#d8cdb6" stroke="#9a8d72" strokeWidth="2" />
      {/* rune rings: one per level, flowing */}
      {Array.from({ length: level }, (_, i) => (
        <IsoEllipse key={i} cx={x} cy={y} r={r - 8 - i * 11} fill="none" stroke={i % 2 ? "#c99a2e" : "#2f9a6c"} strokeWidth="2.5" strokeDasharray="10 7" className={i % 2 ? "flow-rev" : "flow"} />
      ))}
      {/* taiji-like center */}
      <IsoEllipse cx={x} cy={y} r={12} fill="#2b2118" />
      <IsoEllipse cx={x + 5} cy={y} r={5} fill="#f6ecd6" />
      {/* pillars around the edge, back ones first */}
      {Array.from({ length: pillars }, (_, i) => {
        const ang = (i / pillars) * Math.PI * 2;
        return { i, px: x + Math.cos(ang) * r * 1.414, py: y + Math.sin(ang) * r * 0.707 };
      })
        .sort((a, b) => a.py - b.py)
        .map(({ i, px, py }) => (
          <g key={i}>
            <rect x={px - 4} y={py - 30} width="8" height="30" fill="#c8bca6" stroke="#8a7d66" />
            <circle cx={px} cy={py - 36} r="6" fill="#7fe3c2" className="pulse" />
          </g>
        ))}
      {/* rising qi */}
      <circle cx={x} cy={y - 30 - level * 6} r={8 + level * 3} fill="url(#glowJade)" />
      {Array.from({ length: 2 + level }, (_, i) => (
        <circle key={i} cx={x - 30 + i * 22} cy={y - 10} r="3" fill="#bff5e2" className="rise" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
      <LevelPips x={x} y={y + 30} level={level} />
    </g>
  );
}

function PetLodge({ x, y, night }: { x: number; y: number; night: boolean }) {
  return (
    <g>
      <Box x={x} y={y} a={30} b={24} h={30} {...WALL} />
      <HipRoof x={x} y={y} a={30} b={24} z={30} rise={22} overhang={10} light="#9a5b3c" dark="#6e3f29" rim="#e9c25a" />
      {/* round door */}
      <ellipse cx={x - 12} cy={y + 14} rx="9" ry="12" fill="#3a2a1c" />
      {/* fox tail peeking out */}
      <path d={`M${x - 16},${y + 24} q-18,-4 -22,-22 q10,6 18,4 q-4,8 4,18 z`} fill="#f08a3c" stroke="#a5521f" strokeWidth="1.5" />
      <path d={`M${x - 36},${y + 4} q2,-6 4,-2 q-2,4 -4,2 z`} fill="#fff" />
      {night && <circle cx={x + 22} cy={y - 6} r="18" fill="url(#lantern)" />}
      <ellipse cx={x + 22} cy={y - 6} rx="5" ry="7" fill="#d9472f" />
    </g>
  );
}

function GardenGate({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {/* low fence on the iso ground */}
      <polygon points={poly(x, y, [[-34, -26, 0], [34, -26, 0], [34, 26, 0], [-34, 26, 0]])} fill="#9fcf86" stroke="#7a5a3a" strokeWidth="3" strokeDasharray="6 4" />
      {[[-20, 0], [10, -8], [18, 14], [-6, 16]].map(([dx, dy], i) => (
        <g key={i}>
          <line x1={x + dx} y1={y + dy} x2={x + dx} y2={y + dy - 12} stroke="#3e7a3a" strokeWidth="2" />
          <circle cx={x + dx} cy={y + dy - 14} r="4" fill={i % 2 ? "#f39ab4" : "#f6d35c"} />
        </g>
      ))}
      {/* moon gate */}
      <path d={`M${x - 30},${y - 2} L${x - 30},${y - 40} A30,30 0 0 1 ${x + 30},${y - 40} L${x + 30},${y - 2} L${x + 18},${y - 2} L${x + 18},${y - 38} A18,18 0 0 0 ${x - 18},${y - 38} L${x - 18},${y - 2} Z`} fill="#f6ecd6" stroke="#9c8b6e" strokeWidth="2" />
      <path d={`M${x - 36},${y - 66} L${x + 36},${y - 66}`} stroke="#3f7f7a" strokeWidth="8" strokeLinecap="round" />
    </g>
  );
}

function LevelPips({ x, y, level }: { x: number; y: number; level: number }) {
  return (
    <g pointerEvents="none">
      {[1, 2, 3, 4].map((i) => (
        <polygon
          key={i}
          points={`${x - 27 + i * 11},${y - 5} ${x - 22 + i * 11},${y} ${x - 27 + i * 11},${y + 5} ${x - 32 + i * 11},${y}`}
          fill={i <= level ? "#e9c25a" : "rgba(255,255,255,.55)"}
          stroke="#7a5a1c"
          strokeWidth="1"
        />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------- slots

function Slot({ slot, item, slotMode, dim }: { slot: number; item?: string; slotMode?: Props["slotMode"]; dim?: boolean }) {
  const [x, y] = SLOT_POS[slot];
  const selected = slotMode?.selected === slot;
  return (
    <g data-slot={slot}>
      {slotMode && (
        <g
          role="button"
          tabIndex={0}
          aria-label={`Spot ${slot} (位置 ${slot})`}
          className="hotspot"
          onClick={() => slotMode.onPick(slot)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && slotMode.onPick(slot)}
        >
          <ellipse cx={x} cy={y - 20} rx="48" ry="44" fill="transparent" />
          <polygon
            points={`${x - 40},${y} ${x},${y - 20} ${x + 40},${y} ${x},${y + 20}`}
            fill={selected ? "rgba(233,194,90,.55)" : item ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.45)"}
            stroke={selected ? "#c8402b" : "#7a5a3a"}
            strokeWidth={selected ? 3 : 2}
            strokeDasharray={item ? undefined : "6 5"}
          />
          <circle cx={x + 34} cy={y - 24} r="12" fill="#c8402b" />
          <text x={x + 34} y={y - 19} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">
            {slot}
          </text>
        </g>
      )}
      {item && (
        <g pointerEvents="none">
          <SvgArt id={`decorations/${item}`} x={x} y={y + 14} width={112} dim={dim} fallback={<Decoration itemId={item} x={x} y={y} />} />
        </g>
      )}
    </g>
  );
}
