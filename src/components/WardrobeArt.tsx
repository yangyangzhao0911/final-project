/**
 * The three wardrobe items, drawn in SVG in the map's cartoon ink style so they
 * fit all four companions (painted shop icons can come later: fox/wardrobe-*).
 * Everything is in a 100 × 100 box that matches a companion's 512 × 512 square.
 */
import { hasArt } from "../art";
import type { CompanionId } from "../game/types";
import { anchorsFor } from "./companionAnchors";

const INK = "#3b2a20";

function StrawHat({ x, y, w }: { x: number; y: number; w: number }) {
  const W = w * 1.15;
  const s = W * 0.028;
  return (
    <g data-worn="straw-hat">
      <path
        d={`M${x - W / 2},${y + W * 0.05} Q${x},${y + W * 0.17} ${x + W / 2},${y + W * 0.05} L${x + W * 0.07},${y - W * 0.3} Q${x},${y - W * 0.36} ${x - W * 0.07},${y - W * 0.3} Z`}
        fill="#e6c477"
        stroke={INK}
        strokeWidth={s}
        strokeLinejoin="round"
      />
      {[-0.28, -0.12, 0.04, 0.2].map((t, i) => (
        <path key={i} d={`M${x - W * (0.38 - i * 0.07)},${y + W * (0.04 - i * 0.075)} Q${x},${y + W * (0.12 - i * 0.08)} ${x + W * (0.38 - i * 0.07)},${y + W * (0.04 - i * 0.075)}`} fill="none" stroke="#b8913f" strokeWidth={s * 0.6} opacity={0.8} data-t={t} />
      ))}
      <circle cx={x} cy={y - W * 0.32} r={W * 0.035} fill="#c8402b" stroke={INK} strokeWidth={s * 0.6} />
    </g>
  );
}

function Scarf({ x, y, w }: { x: number; y: number; w: number }) {
  const N = w;
  const s = N * 0.03;
  return (
    <g data-worn="scarf">
      <path
        d={`M${x - N / 2},${y - N * 0.06} Q${x},${y + N * 0.2} ${x + N / 2},${y - N * 0.06} L${x + N / 2},${y + N * 0.1} Q${x},${y + N * 0.38} ${x - N / 2},${y + N * 0.1} Z`}
        fill="#d0402c"
        stroke={INK}
        strokeWidth={s}
        strokeLinejoin="round"
      />
      <path d={`M${x + N * 0.14},${y + N * 0.2} L${x + N * 0.2},${y + N * 0.62} L${x + N * 0.36},${y + N * 0.57} L${x + N * 0.3},${y + N * 0.16} Z`} fill="#b3321f" stroke={INK} strokeWidth={s} strokeLinejoin="round" />
      {[-0.3, -0.1, 0.1, 0.3].map((t) => (
        <circle key={t} cx={x + N * t} cy={y + N * (0.13 + 0.12 * (1 - Math.abs(t) * 2.5))} r={N * 0.025} fill="#f3d98b" />
      ))}
    </g>
  );
}

function Lantern({ x, y, w }: { x: number; y: number; w: number }) {
  const L = w * 0.42;
  const s = L * 0.05;
  return (
    <g data-worn="lantern" className="bob" style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }}>
      <circle cx={x} cy={y} r={L * 0.95} fill="url(#lanternWardrobeGlow)" />
      <line x1={x} y1={y - L * 0.9} x2={x} y2={y - L * 0.55} stroke={INK} strokeWidth={s * 0.7} />
      <rect x={x - L * 0.22} y={y - L * 0.6} width={L * 0.44} height={L * 0.12} rx={L * 0.03} fill="#e9c25a" stroke={INK} strokeWidth={s * 0.6} />
      <ellipse cx={x} cy={y} rx={L * 0.42} ry={L * 0.5} fill="#d9412b" stroke={INK} strokeWidth={s} />
      {[-0.22, 0, 0.22].map((t) => (
        <path key={t} d={`M${x + L * t},${y - L * 0.48} Q${x + L * t * 1.6},${y} ${x + L * t},${y + L * 0.48}`} fill="none" stroke="#8f2316" strokeWidth={s * 0.5} opacity={0.7} />
      ))}
      <rect x={x - L * 0.22} y={y + L * 0.46} width={L * 0.44} height={L * 0.12} rx={L * 0.03} fill="#e9c25a" stroke={INK} strokeWidth={s * 0.6} />
      <line x1={x} y1={y + L * 0.58} x2={x} y2={y + L * 0.9} stroke="#e9c25a" strokeWidth={s * 1.1} />
    </g>
  );
}

/** Worn items for one companion form, in its 100 × 100 box. Nothing when there's no painted form. */
export function WardrobeLayer({ kind, stage, worn }: { kind: CompanionId; stage: number; worn?: string[] }) {
  if (!worn?.length || !hasArt(`companions/${kind}-${Math.min(5, Math.max(1, stage))}`)) return null;
  const a = anchorsFor(kind, stage);
  const [hx, hy, hw] = a.hat.map((v) => v * 100) as [number, number, number];
  const [nx, ny, nw] = a.neck.map((v) => v * 100) as [number, number, number];
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id="lanternWardrobeGlow">
          <stop offset="0" stopColor="#fff2b0" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffcf5a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {worn.includes("scarf") && <Scarf x={nx} y={ny} w={nw} />}
      {worn.includes("straw-hat") && <StrawHat x={hx} y={hy} w={hw} />}
      {worn.includes("lantern") && <Lantern x={Math.min(92, hx + hw * 0.95)} y={Math.max(10, hy - 4)} w={hw} />}
    </g>
  );
}

/** A single item on its own (shop card fallback when there's no painted icon). */
export function WardrobeIcon({ id, size = 72 }: { id: string; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <defs>
        <radialGradient id="lanternWardrobeGlow">
          <stop offset="0" stopColor="#fff2b0" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffcf5a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {id === "straw-hat" && <StrawHat x={50} y={62} w={72} />}
      {id === "scarf" && <Scarf x={50} y={32} w={74} />}
      {id === "lantern" && <Lantern x={50} y={50} w={150} />}
    </svg>
  );
}
