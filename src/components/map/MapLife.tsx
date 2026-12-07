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
const WALKS: { path: number; z: number; night?: boolean }[] = [
  { path: 0, z: 1440, night: true }, // plaza → mine → Moonrest Pavilion
  { path: 1, z: 1310 }, // plaza → array → pier (behind the terrace)
  { path: 3, z: 1930, night: true }, // plaza → south gate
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
  const out = WALKS.map((w, i) => ({ ...w, i, look: night ? { ...LOOKS[i], carry: "lantern" as const } : LOOKS[i], art: `map/disciple-${i + 1}` })).filter((w) => !night || w.night);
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
export function Walker({ path, i, look, art, glows }: { path: number; i: number; look: Look; art: string; glows?: Map<number, SVGGElement> }) {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => {
    const line = polyline(PATHS[path]);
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
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      place(12_000);
      return;
    }
    let raf = 0;
    const frame = (t: number) => {
      place(t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [path, i, glows]);
  return (
    <g ref={ref} pointerEvents="none" data-disciple={path} transform={`translate(${PATHS[path][0][0]} ${PATHS[path][0][1]})`}>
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
 * Small looping effects on the places. Locked places (under clouds) stay quiet.
 * `base` goes under the night shade (steam, ripples, mist…); `glow` holds the light
 * sources (fire, the well, crystals, the Qi ring) and is drawn above it, so they shine at night.
 */
export function PlaceAmbience({ levels, night, locked, layer }: { levels: Record<BuildingType, number>; night: boolean; locked: (id: PlaceId) => boolean; layer: "base" | "glow" }) {
  if (layer === "glow") {
    const mine = PLACE_BY_ID.mine;
    const array = PLACE_BY_ID.array;
    const [ax, ay] = spot("array", 0.5, 0.77);
    const crystals: [number, number][] = levels.mine >= 3 ? [[0.48, 0.24], [0.76, 0.54], [0.2, 0.5], [0.3, 0.7]] : [[0.46, 0.49], [0.23, 0.69], [0.73, 0.69]];
    return (
      <g pointerEvents="none" data-ambience="glow">
        {/* Spirit Kitchen: the stove's fire flickers */}
        <circle cx={spot("kitchen", 0.41, 0.83)[0]} cy={spot("kitchen", 0.41, 0.83)[1]} r={night ? 30 : 20} fill="url(#emberGlow)" className="flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />

        {/* Jade Spring Well: light dances on the water */}
        <ellipse cx={spot("well", 0.49, 0.69)[0]} cy={spot("well", 0.49, 0.69)[1]} rx={PLACE_BY_ID.well.width * 0.15} ry={PLACE_BY_ID.well.width * 0.035} fill="url(#wellGlow)" className="shimmer" />
        <Twinkle at={spot("well", 0.41, 0.69)} r={7} />
        <Twinkle at={spot("well", 0.57, 0.7)} r={6} delay={0.8} />
        <Twinkle at={spot("well", 0.5, 0.675)} r={5} delay={1.6} />

        {/* Spirit Stone Mine: crystals glint */}
        {crystals.map(([fx, fy], i) => (
          <Twinkle key={i} at={[mine.anchor[0] + (fx - 0.5) * mine.width, mine.anchor[1] - (1 - fy) * mine.width]} r={11} delay={i * 0.7} color="#eafff3" />
        ))}

        {/* Qi Gathering Array: light flows around the rune circle, motes rise */}
        <ellipse cx={ax} cy={ay} rx={array.width * 0.38} ry={array.width * 0.155} fill="none" stroke="#9ff5da" strokeWidth={6} strokeDasharray="18 30" className="qi-flow" opacity={0.85} />
        <Puffs at={[ax, ay - 10]} n={3} r={6} color="rgba(190,255,230,.95)" className="qi-rise" spread={30} />
      </g>
    );
  }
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

/** Each night walker's lantern light, drawn above the night shade; the walker moves it along with itself. */
export function WalkerGlows({ night, registry }: { night: boolean; registry: Map<number, SVGGElement> }) {
  if (!night) return null;
  return (
    <g pointerEvents="none" data-walker-glows>
      {walkers(night).map((w) => {
        // the lantern: on the painted sprite (art-guide §6) or the SVG chibi's hand
        const [lx, ly] = hasArt(w.art) ? LANTERN_AT : [31, -36];
        return (
          <g
            key={w.i}
            ref={(el) => {
              if (el) registry.set(w.i, el);
              else registry.delete(w.i);
            }}
            transform={`translate(${PATHS[w.path][0][0]} ${PATHS[w.path][0][1]})`}
          >
            <circle cx={lx} cy={ly} r={40} fill="url(#discipleLantern)" className="flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />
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
