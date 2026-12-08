/**
 * The living map (owner request): little sect disciples walking the stone paths,
 * and small ambient effects on the places — kitchen steam, incense, a sparkling
 * well, flowing Qi, glinting crystals, lake ripples, waterfall mist, butterflies.
 *
 * Everything is decorative (pointer-events: none). Each walker moves itself with
 * requestAnimationFrame, writing its transform directly (no React re-renders);
 * the rest is CSS. With reduced motion the walkers stand still and the CSS
 * effects stop (global rule in index.css). Not drawn on still (background) maps.
 */
import { useEffect, useRef } from "react";
import { SvgArt, hasArt } from "../../art";
import type { BuildingType } from "../../game/types";
import type { Pt } from "./geometry";
import { PATHS, PLACE_BY_ID, type PlaceId } from "./layout";

const INK = "#3b2a20";

// ---------------------------------------------------------------- disciples

type Look = { robe: string; sash: string; carry: "scroll" | "bucket" | "broom" | "none" | "lantern" };

const LOOKS: Look[] = [
  { robe: "#2f9a6c", sash: "#e9c25a", carry: "scroll" },
  { robe: "#fbf7ee", sash: "#c8402b", carry: "bucket" },
  { robe: "#7fb7d9", sash: "#fbf7ee", carry: "none" },
  { robe: "#f0b89a", sash: "#2f9a6c", carry: "broom" },
  { robe: "#fbf7ee", sash: "#2f9a6c", carry: "scroll" },
  { robe: "#2f9a6c", sash: "#c8402b", carry: "none" },
  { robe: "#c9a0dc", sash: "#e9c25a", carry: "bucket" },
];

/** A chibi disciple in sect robes, feet at (0,0), about 76 units tall, facing right. */
function Disciple({ look }: { look: Look }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={0} cy={0} rx={17} ry={5} fill="rgba(0,0,0,.18)" stroke="none" />
      {/* robe */}
      <path d="M-12,-44 Q-15,-22 -18,-2 L18,-2 Q15,-22 12,-44 Z" fill={look.robe} stroke={INK} strokeWidth={3} />
      <path d="M-12,-44 L0,-30 L12,-44" fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />
      <rect x={-14} y={-31} width={28} height={6} rx={2} fill={look.sash} stroke={INK} strokeWidth={2} />
      {/* sleeves / hands */}
      <ellipse cx={-15} cy={-30} rx={6} ry={9} fill={look.robe} stroke={INK} strokeWidth={2.5} />
      <ellipse cx={15} cy={-30} rx={6} ry={9} fill={look.robe} stroke={INK} strokeWidth={2.5} />
      {look.carry === "scroll" && <rect x={14} y={-31} width={16} height={7} rx={3} fill="#f4e7c9" stroke={INK} strokeWidth={2} transform="rotate(-20 22 -27)" />}
      {look.carry === "bucket" && (
        <g>
          <path d="M18,-26 Q24,-34 30,-26" fill="none" stroke={INK} strokeWidth={2} />
          <path d="M17,-26 L31,-26 L29,-14 L19,-14 Z" fill="#a06a3c" stroke={INK} strokeWidth={2} />
        </g>
      )}
      {look.carry === "broom" && (
        <g>
          <line x1={20} y1={-44} x2={26} y2={-4} stroke="#8a5a35" strokeWidth={3} />
          <path d="M22,-8 L32,-2 L18,0 Z" fill="#e6c477" stroke={INK} strokeWidth={1.5} />
        </g>
      )}
      {look.carry === "lantern" && (
        <g>
          <line x1={18} y1={-32} x2={30} y2={-46} stroke="#8a5a35" strokeWidth={2.5} />
          <circle cx={31} cy={-34} r={22} fill="url(#discipleLantern)" className="flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          <ellipse cx={31} cy={-37} rx={6} ry={7} fill="#ffcf5a" stroke={INK} strokeWidth={2} />
        </g>
      )}
      {/* head */}
      <circle cx={0} cy={-56} r={13} fill="#f6dcc0" stroke={INK} strokeWidth={3} />
      <path d="M-13,-57 Q-12,-71 0,-70 Q12,-71 13,-57 Q6,-63 0,-62 Q-6,-63 -13,-57 Z" fill="#2f241c" stroke={INK} strokeWidth={2} />
      <circle cx={0} cy={-73} r={6} fill="#2f241c" stroke={INK} strokeWidth={2} />
      <line x1={-8} y1={-75} x2={8} y2={-71} stroke="#5fe0b0" strokeWidth={2.5} />
      <circle cx={4} cy={-55} r={1.8} fill={INK} stroke="none" />
      <circle cx={10} cy={-55} r={1.8} fill={INK} stroke="none" />
      <circle cx={2} cy={-50} r={2.4} fill="#f3a6a6" stroke="none" opacity={0.7} />
    </g>
  );
}

/**
 * Who walks where: an index into PATHS, plus the depth (a y value) the walker is drawn
 * at among the y-sorted places, so a path that runs behind a building (the Cloud-Viewing
 * Terrace, the back of the Spirit Kitchen) goes behind it instead of over its roof.
 */
const WALKS: { path: number; z: number; night?: boolean; upTo?: number }[] = [
  { path: 0, z: 1440, night: true }, // plaza → mine → Moonrest Pavilion
  { path: 1, z: 1310 }, // plaza → array → pier (behind the terrace)
  { path: 3, z: 1930, night: true, upTo: 3 }, // plaza → towards the stele (stops before its name plaque)
  { path: 5, z: 1800 }, // martial plaza → garden
  { path: 8, z: 1250, night: true }, // plaza → Companion Lodge
  { path: 10, z: 1250, night: true }, // plaza → Scripture Pavilion
  { path: 7, z: 1310 }, // mine path → kitchen (into its back door)
];

/**
 * The disciples out today, or tonight: fewer, each carrying a lantern, and only on
 * paths that never pass behind a building (their light is drawn above everything).
 * `art` is the painted sprite (A8, art-guide §6); until it exists the SVG `look` is drawn.
 */
export function walkers(night: boolean) {
  const out = WALKS.map((w, i) => ({
    ...w,
    i,
    pts: PATHS[w.path].slice(0, w.upTo),
    look: night ? { ...LOOKS[i], carry: "lantern" as const } : LOOKS[i],
    art: `map/disciple-${i + 1}`,
  })).filter((w) => !night || w.night);
  return night ? out.map((w, k) => ({ ...w, art: `map/disciple-night-${k + 1}` })) : out;
}

/** Painted disciples are 88 units wide, standing on their bottom centre (art-guide §6, A8). */
const DISCIPLE_W = 88;
/** Where a painted night disciple's lantern is: 75 % across, 50 % down its square (art-guide §6). */
const LANTERN_AT: Pt = [(0.75 - 0.5) * DISCIPLE_W, -0.5 * DISCIPLE_W];

/** A painted disciple if there is one, otherwise the SVG chibi. */
function DiscipleSprite({ art, look }: { art: string; look: Look }) {
  if (!hasArt(art)) return <Disciple look={look} />;
  return (
    <g>
      <ellipse cx={0} cy={0} rx={18} ry={5} fill="rgba(0,0,0,.18)" />
      <SvgArt id={art} x={0} y={0} width={DISCIPLE_W} />
    </g>
  );
}

function polyline(pts: Pt[]) {
  const segs = pts.slice(1).map((p, i) => {
    const a = pts[i];
    return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
  });
  const total = segs.reduce((s, x) => s + x.len, 0);
  const at = (d: number): { p: Pt; dx: number } => {
    let rest = Math.max(0, Math.min(total, d));
    for (const s of segs) {
      if (rest <= s.len) {
        const t = s.len ? rest / s.len : 0;
        return { p: [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], dx: s.b[0] - s.a[0] };
      }
      rest -= s.len;
    }
    const last = segs[segs.length - 1];
    return { p: last.b, dx: last.b[0] - last.a[0] };
  };
  return { total, at };
}

/**
 * One disciple strolling back and forth along a stone path, pausing at each end.
 * Moves by writing its transform each frame (no React re-renders); with reduced
 * motion it just stands on its path.
 */
export function Walker({ pts, i, look, art, glows }: { pts: Pt[]; i: number; look: Look; art: string; glows?: Map<number, SVGGElement> }) {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => {
    const line = polyline(pts);
    const speed = 26 + (i % 3) * 6;
    const pause = 1.6 + (i % 4) * 0.7;
    const leg = line.total / speed; // seconds to walk one way
    const cycle = 2 * (leg + pause);
    const offset = ((i * 0.37) % 1) * cycle;
    const place = (t: number) => {
      let k = (t / 1000 + offset) % cycle;
      let d: number;
      let dir = 1;
      let moving = true;
      if (k < leg) d = k * speed;
      else if ((k -= leg) < pause) (d = line.total), (moving = false);
      else if ((k -= pause) < leg) (d = line.total - k * speed), (dir = -1);
      else (d = 0), (moving = false), (dir = -1);
      const { p, dx } = line.at(d);
      const facing = Math.sign(dx * dir) || 1;
      const bob = moving ? -Math.abs(Math.sin(t / 140)) * 4 : 0;
      const tilt = moving ? Math.sin(t / 140) * 3 : 0;
      const transform = `translate(${p[0].toFixed(1)} ${(p[1] + bob).toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${facing} 1)`;
      ref.current?.setAttribute("transform", transform);
      glows?.get(i)?.setAttribute("transform", transform);
    };
    // reduced motion: stand still on the path — also when the setting is switched while the map is open
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const frame = (t: number) => {
      place(t);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce?.matches) place(12_000);
      else raf = requestAnimationFrame(frame);
    };
    start();
    reduce?.addEventListener?.("change", start);
    return () => {
      cancelAnimationFrame(raf);
      reduce?.removeEventListener?.("change", start);
    };
  }, [pts, i, glows]);
  return (
    <g ref={ref} pointerEvents="none" data-disciple={i} transform={`translate(${pts[0][0]} ${pts[0][1]})`}>
      <DiscipleSprite art={art} look={look} />
    </g>
  );
}

// ---------------------------------------------------------------- place ambience

/** A point inside a place's square sprite, given as fractions (0–1) of its box. */
function spot(id: PlaceId, fx: number, fy: number): Pt {
  const p = PLACE_BY_ID[id];
  return [p.anchor[0] + (fx - 0.5) * p.width, p.anchor[1] - (1 - fy) * p.width];
}

function Twinkle({ at, r, delay = 0, color = "#fff6c2" }: { at: Pt; r: number; delay?: number; color?: string }) {
  const [x, y] = at;
  return (
    <path
      className="twinkle"
      style={{ animationDelay: `${delay}s` }}
      d={`M${x},${y - r} L${x + r * 0.25},${y - r * 0.25} L${x + r},${y} L${x + r * 0.25},${y + r * 0.25} L${x},${y + r} L${x - r * 0.25},${y + r * 0.25} L${x - r},${y} L${x - r * 0.25},${y - r * 0.25} Z`}
      fill={color}
    />
  );
}

function Puffs({ at, n = 3, r = 10, color = "rgba(255,255,255,.75)", className = "steam", spread = 8 }: { at: Pt; n?: number; r?: number; color?: string; className?: string; spread?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <circle
          key={i}
          className={className}
          cx={at[0] + (i - (n - 1) / 2) * spread}
          cy={at[1]}
          r={r}
          fill={color}
          style={{ animationDelay: `${(i * 2.6) / n}s`, transformBox: "fill-box", transformOrigin: "50% 50%" }}
        />
      ))}
    </g>
  );
}

function Butterfly({ at, delay, color }: { at: Pt; delay: number; color: string }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <g className="flutter-path" style={{ animationDelay: `${delay}s` }}>
        <g className="flutter-wings" style={{ animationDelay: `${delay}s`, transformBox: "fill-box", transformOrigin: "50% 50%" }}>
          <path d="M0,0 C-12,-14 -22,-4 -14,4 C-10,8 -4,4 0,0 Z" fill={color} stroke={INK} strokeWidth={1.5} />
          <path d="M0,0 C12,-14 22,-4 14,4 C10,8 4,4 0,0 Z" fill={color} stroke={INK} strokeWidth={1.5} />
          <line x1={0} y1={-4} x2={0} y2={6} stroke={INK} strokeWidth={2} />
        </g>
      </g>
    </g>
  );
}

/**
 * Small looping effects around the places (steam, smoke, ripples, mist, butterflies).
 * Locked places (under clouds) stay quiet. The light sources are in PlaceGlow.
 */
export function PlaceAmbience({ night, locked }: { night: boolean; locked: (id: PlaceId) => boolean }) {
  return (
    <g pointerEvents="none" data-ambience="base">
      {/* Spirit Kitchen: steam from the pot */}
      <Puffs at={spot("kitchen", 0.4, 0.665)} n={3} r={8} className="steam-sm" spread={7} />

      {/* Training Grounds: incense smoke curls up from the censer */}
      {[0, 2.5].map((d) => {
        const [x, y] = spot("training", 0.47, 0.6);
        return <path key={d} className="smoke" style={{ animationDelay: `${d}s` }} d={`M${x},${y} q-8,-16 0,-32 q8,-16 0,-32`} fill="none" stroke="rgba(255,255,255,.7)" strokeWidth={5} strokeLinecap="round" />;
      })}

      {/* Jade Spring Well: the bamboo spout drips into its basin */}
      <circle cx={spot("well", 0.275, 0.76)[0]} cy={spot("well", 0.275, 0.76)[1]} r={3} fill="#bff3ff" className="drip" />

      {/* Lotus Lake: ripples (once its clouds have parted) */}
      {!locked("lotus") &&
        ([
          [0.45, 0.67],
          [0.6, 0.74],
          [0.63, 0.63],
        ] as const).map(([fx, fy], i) => {
          const [x, y] = spot("lotus", fx, fy);
          return <ellipse key={i} cx={x} cy={y} rx={22} ry={7} fill="none" stroke="rgba(255,255,255,.8)" strokeWidth={3} className="ripple" style={{ animationDelay: `${i * 1.1}s`, transformBox: "fill-box", transformOrigin: "50% 50%" }} />;
        })}

      {/* the waterfall: streaks of falling water, and mist where it meets the clouds */}
      <g data-waterfall>
        {[
          [1452, 0],
          [1470, 0.7],
          [1490, 1.4],
        ].map(([x, d]) => (
          <line key={x} x1={x} y1={1990} x2={x + 4} y2={2120} stroke="rgba(255,255,255,.7)" strokeWidth={4} strokeLinecap="round" strokeDasharray="26 70" className="fall" style={{ animationDelay: `-${d}s` }} />
        ))}
      </g>
      <Puffs at={[1476, 2132]} n={4} r={16} color="url(#puff)" className="mist" spread={24} />

      {/* Spirit Garden: butterflies by day */}
      {!night && (
        <>
          <Butterfly at={spot("garden", 0.24, 0.42)} delay={0} color="#f7b6c8" />
          <Butterfly at={spot("garden", 0.8, 0.62)} delay={1.3} color="#ffe27a" />
        </>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- place glow

/** Places with a light source of their own (PlaceGlow). */
export const GLOW_PLACES: PlaceId[] = ["kitchen", "well", "mine", "array"];

/** Where the crystals are on each Mine level's art (fractions of the sprite; checked by Codex's QA, PR #9). */
const MINE_CRYSTALS: Record<number, [number, number][]> = {
  1: [[0.46, 0.48], [0.224, 0.68], [0.724, 0.675]],
  2: [[0.47, 0.44], [0.41, 0.51], [0.225, 0.645], [0.73, 0.635]],
  3: [[0.45, 0.34], [0.36, 0.45], [0.225, 0.55], [0.74, 0.545]],
  4: [[0.45, 0.2], [0.295, 0.225], [0.575, 0.16], [0.217, 0.52], [0.74, 0.515]],
};

type Box = [number, number, number, number];
/**
 * The painted rune ring on each Qi Array level (centre and radii as fractions of the sprite),
 * and the pillars standing over it, where the flowing light is hidden.
 */
const QI_RING: Record<number, { c: [number, number]; r: [number, number]; pillars: Box[] }> = {
  1: { c: [0.5, 0.775], r: [0.33, 0.11], pillars: [[0.09, 0.53, 0.21, 0.74], [0.74, 0.52, 0.875, 0.71]] },
  2: { c: [0.497, 0.733], r: [0.32, 0.113], pillars: [[0.1, 0.436, 0.22, 0.69], [0.74, 0.436, 0.875, 0.684], [0.113, 0.7, 0.224, 0.9], [0.77, 0.7, 0.89, 0.9]] },
  3: {
    c: [0.493, 0.715],
    r: [0.305, 0.133],
    pillars: [[0.1, 0.406, 0.215, 0.654], [0.45, 0.406, 0.553, 0.576], [0.75, 0.406, 0.866, 0.65], [0.124, 0.686, 0.215, 0.888], [0.45, 0.8, 0.553, 1], [0.78, 0.686, 0.872, 0.888]],
  },
  4: {
    c: [0.5, 0.692],
    r: [0.274, 0.11],
    pillars: [
      [0.172, 0.387, 0.27, 0.582], [0.452, 0.387, 0.55, 0.582], [0.725, 0.387, 0.823, 0.582], [0.08, 0.543, 0.152, 0.693],
      [0.842, 0.543, 0.92, 0.693], [0.133, 0.693, 0.23, 0.862], [0.445, 0.777, 0.55, 0.953], [0.758, 0.693, 0.855, 0.862],
    ],
  },
};

/**
 * A place's own light: the stove fire, light on the well water, glinting mine crystals,
 * light flowing round the Qi Array's rune ring. By day it is drawn with the place (so
 * disciples walking in front cover it); at night above the night shade, so it shines.
 */
export function PlaceGlow({ id, levels, night }: { id: PlaceId; levels: Record<BuildingType, number>; night: boolean }) {
  if (id === "kitchen") {
    const [x, y] = spot("kitchen", 0.41, 0.83);
    return <circle pointerEvents="none" cx={x} cy={y} r={night ? 30 : 20} fill="url(#emberGlow)" className="flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />;
  }
  if (id === "well") {
    const [x, y] = spot("well", 0.49, 0.69);
    return (
      <g pointerEvents="none">
        <ellipse cx={x} cy={y} rx={PLACE_BY_ID.well.width * 0.15} ry={PLACE_BY_ID.well.width * 0.035} fill="url(#wellGlow)" className="shimmer" />
        <Twinkle at={spot("well", 0.41, 0.69)} r={7} />
        <Twinkle at={spot("well", 0.57, 0.7)} r={6} delay={0.8} />
        <Twinkle at={spot("well", 0.5, 0.675)} r={5} delay={1.6} />
      </g>
    );
  }
  if (id === "mine") {
    const level = Math.min(4, Math.max(1, levels.mine));
    return (
      <g pointerEvents="none" data-glow="mine">
        {MINE_CRYSTALS[level].map(([fx, fy], i) => (
          <Twinkle key={i} at={spot("mine", fx, fy)} r={11} delay={i * 0.7} color="#eafff3" />
        ))}
      </g>
    );
  }
  if (id === "array") {
    const level = Math.min(4, Math.max(1, levels.array));
    const { c, r, pillars } = QI_RING[level];
    const w = PLACE_BY_ID.array.width;
    const [ax, ay] = spot("array", c[0], c[1]);
    const [x0, y0] = spot("array", 0, 0);
    const mask = `qiRingMask${level}`;
    return (
      <g pointerEvents="none" data-glow="array">
        <mask id={mask} maskUnits="userSpaceOnUse" x={x0} y={y0} width={w} height={w}>
          <rect x={x0} y={y0} width={w} height={w} fill="#fff" />
          {pillars.map(([a, b, cc, d], i) => (
            <rect key={i} x={x0 + a * w} y={y0 + b * w} width={(cc - a) * w} height={(d - b) * w} fill="#000" />
          ))}
        </mask>
        <ellipse cx={ax} cy={ay} rx={w * r[0]} ry={w * r[1]} fill="none" stroke="#9ff5da" strokeWidth={6} strokeDasharray="18 30" className="qi-flow" opacity={0.85} mask={`url(#${mask})`} />
        <Puffs at={[ax, ay - 10]} n={3} r={6} color="rgba(190,255,230,.95)" className="qi-rise" spread={30} />
      </g>
    );
  }
  return null;
}

/** Each night walker's lantern light, drawn above the night shade; the walker moves it along with itself. */
export function WalkerGlows({ night, registry }: { night: boolean; registry: Map<number, SVGGElement> }) {
  if (!night) return null;
  return (
    <g pointerEvents="none" data-walker-glows>
      {walkers(night).map((w) => {
        // the lantern: on the painted sprite (art-guide §6) or the SVG chibi's hand
        const painted = hasArt(w.art);
        const [lx, ly] = painted ? LANTERN_AT : [31, -36];
        return (
          <g
            key={w.i}
            ref={(el) => {
              if (el) registry.set(w.i, el);
              else registry.delete(w.i);
            }}
            transform={`translate(${w.pts[0][0]} ${w.pts[0][1]})`}
          >
            {/* the painted lantern already glows: a soft halo around it, not a hot spot over the face */}
            <circle cx={lx} cy={ly} r={painted ? 44 : 40} fill={painted ? "url(#lanternHalo)" : "url(#discipleLantern)"} className="flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          </g>
        );
      })}
    </g>
  );
}

/** Gradients the ambience uses (put once inside <defs>). */
export function MapLifeDefs() {
  return (
    <>
      <radialGradient id="emberGlow">
        <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="puff">
        <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
        <stop offset="0.6" stopColor="#fff" stopOpacity="0.6" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lanternHalo">
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.28" />
        <stop offset="0.45" stopColor="#ffd27a" stopOpacity="0.32" />
        <stop offset="1" stopColor="#ffcf5a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="discipleLantern">
        <stop offset="0" stopColor="#fff2b0" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffcf5a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="wellGlow">
        <stop offset="0" stopColor="#e8fffb" stopOpacity="0.9" />
        <stop offset="1" stopColor="#7fe0d0" stopOpacity="0" />
      </radialGradient>
    </>
  );
}
