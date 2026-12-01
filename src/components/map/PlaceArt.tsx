/**
 * SVG placeholder art for every place, drawn around a local ground anchor (0, 0)
 * at a "natural" width, then scaled to the place's width by <PlaceSprite>.
 * Painted art (src/assets/art/places/*, buildings/*) replaces these automatically.
 */
import type { ReactNode } from "react";
import { Box, HipRoof, IsoEllipse, poly } from "../iso";
import { GardenGate, Hall, Mine, PetLodge, QiArray } from "./buildings";
import { INK } from "./Terrain";
import type { PlaceId } from "./layout";

const WALL = { top: "#f2e6cc", left: "#f8eedb", right: "#ddcaa6", stroke: INK };
const JADE = { light: "#47a394", dark: "#2c6b62", rim: "#e9c25a" };
const INDIGO = { light: "#6c74b8", dark: "#454b86", rim: "#f3d98b" };
const GOLD = { light: "#e8bf55", dark: "#b88a2c", rim: "#fff1c1" };
const RUST = { light: "#c9694a", dark: "#94452f", rim: "#e9c25a" };

/** A pavilion: walls + hip roof; `tiers` stacks smaller floors. Anchor = front corner of the footprint. */
function Pavilion({ a, b, h, tiers = 1, roof = JADE, open = false }: { a: number; b: number; h: number; tiers?: number; roof?: typeof JADE; open?: boolean }) {
  const y0 = -(a + b) / 2;
  const floors: ReactNode[] = [];
  let z = 0;
  for (let i = 0; i < tiers; i++) {
    const k = 1 - i * 0.22;
    const fa = a * k;
    const fb = b * k;
    const fh = i === 0 ? h : h * 0.55;
    floors.push(
      <g key={i}>
        {open && i === 0 ? (
          [-1, 1].flatMap((sx) =>
            [-1, 1].map((sy) => (
              <polygon key={`${sx}${sy}`} points={poly(0, y0, [[sx * fa * 0.85 - 3, sy * fb * 0.85, z], [sx * fa * 0.85 + 3, sy * fb * 0.85, z], [sx * fa * 0.85 + 3, sy * fb * 0.85, z + fh], [sx * fa * 0.85 - 3, sy * fb * 0.85, z + fh]])} fill="#c8402b" stroke={INK} strokeWidth={1.5} />
            )),
          )
        ) : (
          <Box x={0} y={y0} a={fa} b={fb} h={fh} z={z} {...WALL} />
        )}
        {!open && (
          <>
            {/* red pillars and a door on the front faces */}
            {[-0.7, 0.7].map((f) => (
              <polygon key={f} points={poly(0, y0, [[fa * f - 3, fb, z], [fa * f + 3, fb, z], [fa * f + 3, fb, z + fh], [fa * f - 3, fb, z + fh]])} fill="#c8402b" />
            ))}
            {i === 0 && <polygon points={poly(0, y0, [[-fa * 0.22, fb, z], [fa * 0.22, fb, z], [fa * 0.22, fb, z + fh * 0.7], [-fa * 0.22, fb, z + fh * 0.7]])} fill="#6e3424" stroke={INK} strokeWidth={1.5} />}
            {i > 0 && <polygon points={poly(0, y0, [[-fa * 0.3, fb, z + fh * 0.25], [fa * 0.3, fb, z + fh * 0.25], [fa * 0.3, fb, z + fh * 0.75], [-fa * 0.3, fb, z + fh * 0.75]])} fill="#ffd98a" stroke={INK} strokeWidth={1.5} />}
          </>
        )}
        <HipRoof x={0} y={y0} a={fa} b={fb} z={z + fh} rise={fh * 0.55 + 8} overhang={10 + 6 * k} {...roof} />
      </g>,
    );
    z += fh + fh * 0.45;
  }
  return <g>{floors}</g>;
}

function Lantern({ x, y, glow }: { x: number; y: number; glow?: boolean }) {
  return (
    <g>
      {glow && <circle cx={x} cy={y} r={16} fill="url(#lanternGlow)" />}
      <ellipse cx={x} cy={y} rx={6} ry={8} fill="#e0482f" stroke={INK} strokeWidth={1.5} />
    </g>
  );
}

function Kitchen({ night }: { night: boolean }) {
  return (
    <g>
      <IsoEllipse cx={0} cy={-30} r={60} fill="#d9c8a5" stroke={INK} strokeWidth={2} />
      <Pavilion a={48} b={36} h={44} roof={RUST} />
      {/* chimney with steam */}
      <rect x={24} y={-140} width={14} height={34} fill="#a08878" stroke={INK} strokeWidth={2} />
      <path d="M31,-146 q-10,-14 0,-26 q10,-12 0,-26" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.9} className="float" />
      <Lantern x={-52} y={-60} glow={night} />
    </g>
  );
}

function Well() {
  return (
    <g>
      <IsoEllipse cx={0} cy={-24} r={34} fill="#bfb6a6" stroke={INK} strokeWidth={3} />
      <IsoEllipse cx={0} cy={-30} r={30} fill="#2f9a8e" stroke="#46c1b2" strokeWidth={5} />
      <IsoEllipse cx={0} cy={-31} r={18} fill="#7fdbe0" />
      {[-34, 34].map((x) => (
        <rect key={x} x={x - 4} y={-110} width={8} height={84} fill="#c8402b" stroke={INK} strokeWidth={2} />
      ))}
      <path d="M-56,-110 L0,-140 L56,-110 L46,-100 L0,-124 L-46,-100 Z" fill={JADE.light} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <line x1={0} y1={-104} x2={0} y2={-60} stroke="#6b4426" strokeWidth={2} />
      <rect x={-8} y={-62} width={16} height={14} fill="#9a6a42" stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Martial() {
  return (
    <g>
      <polygon points={poly(0, -70, [[-80, -50, 0], [80, -50, 0], [80, 50, 0], [-80, 50, 0]])} fill="#e7cf9c" stroke={INK} strokeWidth={3} />
      {[
        [-50, -80],
        [0, -62],
        [50, -80],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 5} y={y - 54} width={10} height={54} fill="#9a6a42" stroke={INK} strokeWidth={2} />
          <rect x={x - 22} y={y - 44} width={44} height={8} rx={4} fill="#9a6a42" stroke={INK} strokeWidth={2} />
          <circle cx={x} cy={y - 60} r={9} fill="#c49a6c" stroke={INK} strokeWidth={2} />
        </g>
      ))}
      <rect x={70} y={-170} width={6} height={120} fill="#6b4426" />
      <path d="M76,-168 L120,-156 L76,-142 Z" fill="#c8402b" stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Terrace({ night }: { night: boolean }) {
  return (
    <g>
      <polygon points={poly(0, -60, [[-70, -45, 0], [70, -45, 0], [70, 45, 0], [-70, 45, 0]])} fill="#c98d5a" stroke={INK} strokeWidth={3} />
      {[-60, -30, 0, 30, 60].map((x) => (
        <line key={x} x1={x} y1={-28 + Math.abs(x) * 0.0} x2={x} y2={-44} stroke="#8a5a32" strokeWidth={4} />
      ))}
      <Pavilion a={36} b={28} h={46} open roof={JADE} />
      <Lantern x={58} y={-40} glow={night} />
    </g>
  );
}

function Moon({ night }: { night: boolean }) {
  return (
    <g>
      <Pavilion a={46} b={36} h={44} tiers={2} roof={INDIGO} />
      <path d="M-6,-166 a14,14 0 1,0 18,-14 a10,10 0 1,1 -18,14 Z" fill="#f3d98b" stroke={INK} strokeWidth={2} />
      <Lantern x={-56} y={-58} glow={night} />
      <Lantern x={60} y={-58} glow={night} />
    </g>
  );
}

function Scripture() {
  return (
    <g>
      <Pavilion a={48} b={40} h={50} tiers={3} roof={JADE} />
    </g>
  );
}

function Training() {
  // altar + incense burner in the centre of the code-drawn plaza
  return (
    <g>
      <polygon points={poly(0, -70, [[-36, -36, 0], [36, -36, 0], [36, 36, 0], [-36, 36, 0]])} fill="#d9cfbd" stroke={INK} strokeWidth={3} />
      <path d="M-30,-104 Q0,-90 30,-104 L24,-74 Q0,-64 -24,-74 Z" fill="#a67c3a" stroke={INK} strokeWidth={3} />
      <rect x={-8} y={-118} width={16} height={16} rx={3} fill="#a67c3a" stroke={INK} strokeWidth={2} />
      <path d="M0,-124 q-14,-24 0,-44 q14,-20 0,-44" stroke="#e9e1ff" strokeWidth={7} fill="none" strokeLinecap="round" className="float" opacity={0.9} />
      {[-118, 118].map((x) => (
        <g key={x}>
          <rect x={x - 3} y={-150} width={6} height={110} fill="#6b4426" stroke={INK} strokeWidth={1.5} />
          <path d={`M${x + 3},-148 L${x + 34},-140 L${x + 3},-116 Z`} fill="#c8402b" stroke={INK} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
}

function Pier({ night }: { night: boolean }) {
  return (
    <g>
      <polygon points="-90,-20 70,-80 110,-60 -50,0" fill="#c98d5a" stroke={INK} strokeWidth={3} />
      {[-70, -20, 30, 80].map((x, i) => (
        <rect key={x} x={x - 4} y={-58 - i * 16} width={8} height={40} fill="#c8402b" stroke={INK} strokeWidth={2} />
      ))}
      <Lantern x={84} y={-128} glow={night} />
      {/* flying boat */}
      <g className="bob">
        <path d="M-20,-120 Q40,-96 120,-130 L100,-100 Q40,-80 -6,-98 Z" fill="#9a6a42" stroke={INK} strokeWidth={3} />
        <rect x={44} y={-210} width={6} height={98} fill="#6b4426" />
        <path d="M50,-206 Q96,-170 50,-124 Z" fill="#f4ecd8" stroke={INK} strokeWidth={3} />
        <path d="M120,-130 q16,-10 10,-26" stroke={INK} strokeWidth={4} fill="none" />
      </g>
    </g>
  );
}

function Stele() {
  return (
    <g>
      <IsoEllipse cx={0} cy={-18} r={30} fill="#a9a191" stroke={INK} strokeWidth={3} />
      <path d="M-26,-30 L-26,-170 Q0,-196 26,-170 L26,-30 Z" fill="#cfc8b9" stroke={INK} strokeWidth={4} />
      <path d="M-16,-150 L16,-150 M-16,-130 L16,-130 M-16,-110 L16,-110" stroke="#9a9283" strokeWidth={4} />
      <rect x={-10} y={-14} width={20} height={10} fill="#a67c3a" stroke={INK} strokeWidth={2} />
    </g>
  );
}

function Treasure() {
  return <Pavilion a={44} b={34} h={44} roof={GOLD} />;
}

function Lotus() {
  return (
    <g>
      {[
        [-60, -40],
        [30, -24],
        [70, -60],
        [-10, -70],
      ].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={22} ry={10} fill="#5aa84a" stroke={INK} strokeWidth={2} />
          <path d={`M${x - 8},${y - 4} L${x},${y - 20} L${x + 8},${y - 4} Z`} fill={i % 2 ? "#f7b6c8" : "#fff"} stroke={INK} strokeWidth={1.5} />
        </g>
      ))}
      <path d="M-110,-20 Q-40,-90 30,-120" stroke="#c8402b" strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Summit() {
  return <Pavilion a={28} b={24} h={40} tiers={5} roof={JADE} />;
}

/** Natural width of each placeholder, so <PlaceSprite> can scale it to the layout width. */
const NATURAL: Partial<Record<PlaceId, { w: number; dy: number }>> = {
  hall: { w: 280, dy: 66 },
  mine: { w: 180, dy: 40 },
  array: { w: 200, dy: 54 },
  fox: { w: 130, dy: 30 },
  garden: { w: 130, dy: 30 },
  kitchen: { w: 190, dy: 0 },
  well: { w: 130, dy: 0 },
  martial: { w: 220, dy: 0 },
  terrace: { w: 170, dy: 0 },
  moon: { w: 180, dy: 0 },
  scripture: { w: 190, dy: 0 },
  training: { w: 280, dy: 0 },
  pier: { w: 220, dy: 0 },
  stele: { w: 90, dy: 0 },
  treasure: { w: 170, dy: 0 },
  lotus: { w: 230, dy: 0 },
  summit: { w: 120, dy: 0 },
};

export function PlaceFallback({ id, level, width, night }: { id: PlaceId; level: number; width: number; night: boolean }) {
  const nat = NATURAL[id] ?? { w: 200, dy: 0 };
  const s = width / nat.w;
  let art: ReactNode;
  switch (id) {
    case "hall":
      art = <Hall level={level} x={0} y={-nat.dy} night={night} />;
      break;
    case "mine":
      art = <Mine level={level} x={0} y={-nat.dy} />;
      break;
    case "array":
      art = <QiArray level={level} x={0} y={-nat.dy} />;
      break;
    case "fox":
      art = <PetLodge x={0} y={-nat.dy} night={night} />;
      break;
    case "garden":
      art = <GardenGate x={0} y={-nat.dy} />;
      break;
    case "kitchen":
      art = <Kitchen night={night} />;
      break;
    case "well":
      art = <Well />;
      break;
    case "martial":
      art = <Martial />;
      break;
    case "terrace":
      art = <Terrace night={night} />;
      break;
    case "moon":
      art = <Moon night={night} />;
      break;
    case "scripture":
      art = <Scripture />;
      break;
    case "training":
      art = <Training />;
      break;
    case "pier":
      art = <Pier night={night} />;
      break;
    case "stele":
      art = <Stele />;
      break;
    case "treasure":
      art = <Treasure />;
      break;
    case "lotus":
      art = <Lotus />;
      break;
    case "summit":
      art = <Summit />;
      break;
  }
  return <g transform={`scale(${s.toFixed(3)})`}>{art}</g>;
}
