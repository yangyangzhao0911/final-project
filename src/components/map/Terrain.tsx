/**
 * Code-drawn terrain for the world map (placeholder until `map/island-base` art
 * exists): a floating island with rock strata, a raised hall terrace, a rock
 * pillar, a knoll, a moat around the central plaza, a stream and waterfall,
 * stone paths, bridges and stairs. Cartoon style: bold outlines, flat-ish fills.
 */
import { memo } from "react";
import { BRIDGES, ISLAND, PATHS, TERRAIN } from "./layout";
import { blobOutline, convexHull, ellipsePts, polyPoints, rand, shift, smoothClosed, smoothOpen, type Pt } from "./geometry";

export const INK = "#3b2a20";
const C = {
  grassA: "#a6d97f",
  grassB: "#7fc160",
  grassRim: "#4f8d3c",
  grassLight: "#bfe69a",
  rock1: "#c9a684",
  rock2: "#a07f62",
  rock3: "#735b4c",
  stoneTop: "#ece2cc",
  stoneLine: "#c8b694",
  wall1: "#bdb19c",
  wall2: "#978a76",
  waterA: "#7fdbe0",
  waterB: "#41b6c8",
  waterEdge: "#2b8798",
  shimmer: "#d6fbfb",
  path: "#f1e5c9",
  pathEdge: "#c3a97f",
  wood: "#9a6a42",
  red: "#c8402b",
};

export function islandOutline(): Pt[] {
  return blobOutline(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, ISLAND.exp, ISLAND.wobble, 80);
}

/** A convex shape extruded downward: side band (clipped strata lines) + top. */
function Extruded({
  id,
  top,
  h,
  side,
  side2,
  topFill,
  topStroke = INK,
  lines = 2,
}: {
  id: string;
  top: Pt[];
  h: number;
  side: string;
  side2: string;
  topFill: string;
  topStroke?: string;
  lines?: number;
}) {
  const hull = convexHull([...top, ...shift(top, 0, h)]);
  return (
    <g>
      <defs>
        <clipPath id={`clip-${id}`}>
          <polygon points={polyPoints(hull)} />
        </clipPath>
        <linearGradient id={`side-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={side} />
          <stop offset="1" stopColor={side2} />
        </linearGradient>
      </defs>
      <polygon points={polyPoints(hull)} fill={`url(#side-${id})`} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <g clipPath={`url(#clip-${id})`} opacity={0.35}>
        {Array.from({ length: lines }, (_, i) => (
          <path key={i} d={smoothClosed(shift(top, 0, (h * (i + 1)) / (lines + 1)))} fill="none" stroke={INK} strokeWidth={3} />
        ))}
      </g>
      <path d={smoothClosed(top)} fill={topFill} stroke={topStroke} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
}

function Underside({ outline }: { outline: Pt[] }) {
  const n = outline.length;
  const front = outline.slice(0, n / 2 + 1); // t: 0 → π (right tip → bottom → left tip)
  const depth = (i: number) => {
    const t = (i / n) * Math.PI * 2;
    const s = Math.max(0, Math.sin(t));
    return 60 + 200 * s ** 1.4 + 30 * rand(i) * s; // keeps the whole island inside ISLAND_ART_BOX
  };
  const under = front.map(([x, y], i) => [ISLAND.cx + (x - ISLAND.cx) * (1 - 0.18 * Math.sin((i / n) * Math.PI * 2)), y + depth(i)] as Pt);
  const body = [...front, ...under.slice().reverse()];
  const band = (f: number) =>
    smoothOpen(front.map(([x, y], i) => [ISLAND.cx + (x - ISLAND.cx) * (1 - 0.18 * f * Math.sin((i / n) * Math.PI * 2)), y + depth(i) * f] as Pt));
  return (
    <g>
      <defs>
        <linearGradient id="rockGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.rock1} />
          <stop offset="0.45" stopColor={C.rock2} />
          <stop offset="1" stopColor={C.rock3} />
        </linearGradient>
      </defs>
      <path d={smoothClosed(body, 0.35)} fill="url(#rockGrad)" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d={band(0.22)} fill="none" stroke="#8a6b52" strokeWidth={10} opacity={0.7} />
      <path d={band(0.22)} fill="none" stroke={INK} strokeWidth={3} opacity={0.5} />
      <path d={band(0.52)} fill="none" stroke={INK} strokeWidth={3} opacity={0.35} />
      {/* hanging roots and moss */}
      {front
        .filter((_, i) => i % 5 === 2)
        .map(([x, y], i) => (
          <path key={i} d={`M${x},${y + 8} q${8 - 16 * rand(i + 9)},${40 + 50 * rand(i)} ${-4 + 8 * rand(i + 3)},${70 + 70 * rand(i + 5)}`} stroke="#4f8d3c" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.85} />
        ))}
    </g>
  );
}

function Waterfall() {
  const [x, y] = TERRAIN.stream[TERRAIN.stream.length - 1];
  return (
    <g>
      <path d={`M${x - 26},${y - 6} C${x - 30},${y + 100} ${x - 40},${y + 180} ${x - 50},${y + 260} L${x + 14},${y + 260} C${x + 16},${y + 180} ${x + 24},${y + 100} ${x + 26},${y - 6} Z`} fill={C.waterA} stroke={C.waterEdge} strokeWidth={4} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${x - 16 + i * 14},${y} C${x - 18 + i * 14},${y + 100} ${x - 26 + i * 12},${y + 180} ${x - 32 + i * 12},${y + 255}`} stroke={C.shimmer} strokeWidth={5} fill="none" strokeDasharray="30 26" className="flow" opacity={0.9} />
      ))}
      <Cloud x={x - 20} y={y + 280} s={1.0} />
    </g>
  );
}

export function Cloud({ x, y, s = 1, tint = "#ffffff", shade = "#d9d2f0" }: { x: number; y: number; s?: number; tint?: string; shade?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-150,30 C-170,-10 -120,-40 -90,-25 C-80,-70 -10,-80 10,-40 C30,-75 100,-70 105,-25 C150,-35 175,10 150,32 Z"
        fill={tint}
        stroke="#b6a8d8"
        strokeWidth={4}
      />
      <path d="M-140,28 C-100,40 90,42 146,28" fill="none" stroke={shade} strokeWidth={14} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

function Water({ points, id }: { points: Pt[]; id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`water-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.waterA} />
          <stop offset="1" stopColor={C.waterB} />
        </linearGradient>
      </defs>
      <path d={smoothClosed(points, 0.3)} fill={`url(#water-${id})`} stroke={C.waterEdge} strokeWidth={5} />
    </g>
  );
}

function Shimmer({ cx, cy, w, n = 4, seed = 1 }: { cx: number; cy: number; w: number; n?: number; seed?: number }) {
  return (
    <g stroke={C.shimmer} strokeWidth={5} strokeLinecap="round" opacity={0.85} className="shimmer">
      {Array.from({ length: n }, (_, i) => {
        const x = cx + (rand(seed + i) - 0.5) * w;
        const y = cy + (rand(seed + i * 3) - 0.5) * w * 0.4;
        return <line key={i} x1={x - 22} y1={y} x2={x + 22} y2={y} />;
      })}
    </g>
  );
}

function Paths() {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {PATHS.map((p, i) => (
        <path key={`e${i}`} d={smoothOpen(p)} stroke={C.pathEdge} strokeWidth={62} />
      ))}
      {PATHS.map((p, i) => (
        <path key={`p${i}`} d={smoothOpen(p)} stroke={C.path} strokeWidth={48} />
      ))}
      {PATHS.map((p, i) => (
        <path key={`s${i}`} d={smoothOpen(p)} stroke={C.stoneLine} strokeWidth={48} strokeDasharray="4 34" opacity={0.7} />
      ))}
    </g>
  );
}

function Bridge({ at: [x, y], angle, length }: { at: Pt; angle: number; length: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={`M${-length / 2},-26 Q0,-44 ${length / 2},-26 L${length / 2},26 Q0,8 ${-length / 2},26 Z`} fill="#c98d5a" stroke={INK} strokeWidth={4} />
      {[-0.3, 0, 0.3].map((f) => (
        <line key={f} x1={(length / 2) * f * 2} y1={-30} x2={(length / 2) * f * 2} y2={22} stroke="#8a5a32" strokeWidth={3} opacity={0.6} />
      ))}
      <path d={`M${-length / 2},-30 Q0,-50 ${length / 2},-30`} fill="none" stroke={C.red} strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

function Stairs({ from, to, width, steps }: { from: Pt; to: Pt; width: number; steps: number }) {
  const lines = Array.from({ length: steps }, (_, i) => {
    const f = i / (steps - 1);
    const x = from[0] + (to[0] - from[0]) * f;
    const y = from[1] + (to[1] - from[1]) * f;
    return { x, y, w: width * (0.92 + 0.08 * f) };
  });
  const a = lines[0];
  const b = lines[lines.length - 1];
  return (
    <g>
      <polygon
        points={polyPoints([
          [a.x - a.w / 2, a.y],
          [a.x + a.w / 2, a.y],
          [b.x + b.w / 2, b.y],
          [b.x - b.w / 2, b.y],
        ])}
        fill={C.stoneTop}
        stroke={INK}
        strokeWidth={5}
      />
      {lines.slice(1, -1).map((l, i) => (
        <line key={i} x1={l.x - l.w / 2 + 4} y1={l.y} x2={l.x + l.w / 2 - 4} y2={l.y} stroke={C.stoneLine} strokeWidth={4} />
      ))}
    </g>
  );
}

function PillarStairs() {
  const { cx, cy, rx, h } = TERRAIN.scripturePillar;
  // a zig-zag stair carved into the pillar's front face
  const pts: Pt[] = [
    [cx - 120, cy + h + 40],
    [cx - 40, cy + h - 20],
    [cx - 150, cy + h - 90],
    [cx - 60, cy + h - 160],
    [cx - rx * 0.4, cy + 40],
  ];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${pts.map((p) => p.join(",")).join(" L")}`} stroke={INK} strokeWidth={40} />
      <path d={`M${pts.map((p) => p.join(",")).join(" L")}`} stroke={C.stoneTop} strokeWidth={30} />
      <path d={`M${pts.map((p) => p.join(",")).join(" L")}`} stroke={C.stoneLine} strokeWidth={30} strokeDasharray="3 13" />
    </g>
  );
}

/** Rounded iso square (superellipse with exponent < 2). */
function roundedDiamond(cx: number, cy: number, hw: number, hh: number): Pt[] {
  return blobOutline(cx, cy, hw, hh, 1.35, 0, 48);
}

function GrassTexture({ outline }: { outline: Pt[] }) {
  // soft lighter patches + little tufts, deterministic
  const xs = outline.map((p) => p[0]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  return (
    <g>
      {Array.from({ length: 16 }, (_, i) => {
        const x = minX + 200 + rand(i + 40) * (maxX - minX - 400);
        const y = ISLAND.cy - 480 + rand(i + 80) * 980;
        return <ellipse key={i} cx={x} cy={y} rx={120 + rand(i) * 120} ry={50 + rand(i + 1) * 40} fill={C.grassLight} opacity={0.35} />;
      })}
      {Array.from({ length: 60 }, (_, i) => {
        const x = minX + 120 + rand(i + 200) * (maxX - minX - 240);
        const y = ISLAND.cy - 560 + rand(i + 300) * 1150;
        return <path key={`t${i}`} d={`M${x},${y} l-8,-18 M${x},${y} l0,-24 M${x},${y} l9,-18`} stroke={C.grassRim} strokeWidth={5} strokeLinecap="round" opacity={0.7} />;
      })}
    </g>
  );
}

/** Everything that sits under the buildings, in back-to-front order. */
export const Terrain = memo(function Terrain({ night }: { night: boolean }) {
  const outline = islandOutline();
  const t = TERRAIN;
  const hallTop = roundedDiamond(t.hallTerrace.cx, t.hallTerrace.cy, t.hallTerrace.hw, t.hallTerrace.hh);
  const pillarTop = ellipsePts(t.scripturePillar.cx, t.scripturePillar.cy, t.scripturePillar.rx, t.scripturePillar.ry);
  const knollTop = ellipsePts(t.foxKnoll.cx, t.foxKnoll.cy, t.foxKnoll.rx, t.foxKnoll.ry);
  const spireTop = ellipsePts(t.summitSpire.cx, t.summitSpire.cy, t.summitSpire.rx, t.summitSpire.ry);
  const moatOuter = roundedDiamond(t.plaza.cx, t.plaza.cy, t.moatOuter.hw, t.moatOuter.hh);
  const moatInner = roundedDiamond(t.plaza.cx, t.plaza.cy - 12, t.moatInner.hw, t.moatInner.hh);
  const plazaTop = roundedDiamond(t.plaza.cx, t.plaza.cy - 12 - t.plaza.h, t.plaza.hw, t.plaza.hh);
  const pond = ellipsePts(t.lotusPond.cx, t.lotusPond.cy, t.lotusPond.rx, t.lotusPond.ry);

  return (
    <g>
      {/* cloud sea behind and under the island */}
      <Cloud x={480} y={1880} s={2.4} />
      <Cloud x={2620} y={1860} s={2.3} />
      <Underside outline={outline} />
      <Waterfall />
      <defs>
        <radialGradient id="grassGrad" cx="0.45" cy="0.35" r="0.8">
          <stop offset="0" stopColor={C.grassA} />
          <stop offset="1" stopColor={C.grassB} />
        </radialGradient>
      </defs>
      <path d={smoothClosed(outline)} fill="url(#grassGrad)" stroke={C.grassRim} strokeWidth={14} strokeLinejoin="round" />
      <path d={smoothClosed(outline)} fill="none" stroke={INK} strokeWidth={5} />
      <GrassTexture outline={outline} />

      {/* back: summit spire, hall terrace, scripture pillar, fox knoll */}
      <Extruded id="spire" top={spireTop} h={t.summitSpire.h} side={C.rock1} side2={C.rock3} topFill={C.grassA} lines={3} />
      <Paths />
      <Extruded id="knoll" top={knollTop} h={t.foxKnoll.h} side="#b98d63" side2="#8a6747" topFill={C.grassA} lines={1} />
      <Extruded id="hall" top={hallTop} h={t.hallTerrace.h} side={C.wall1} side2={C.wall2} topFill={C.stoneTop} lines={2} />
      <path d={smoothClosed(roundedDiamond(t.hallTerrace.cx, t.hallTerrace.cy, t.hallTerrace.hw - 40, t.hallTerrace.hh - 20))} fill="none" stroke={C.stoneLine} strokeWidth={4} />
      <Extruded id="pillar" top={pillarTop} h={t.scripturePillar.h} side={C.rock1} side2={C.rock3} topFill={C.grassA} lines={3} />
      <PillarStairs />
      <Stairs from={[t.hallTerrace.cx, t.hallTerrace.cy + t.hallTerrace.hh - 4]} to={[t.hallTerrace.cx, t.hallTerrace.cy + t.hallTerrace.hh + t.hallTerrace.h + 6]} width={170} steps={6} />

      {/* moat, inner rim and plaza */}
      <Water points={moatOuter} id="moat" />
      <Shimmer cx={t.plaza.cx - 300} cy={t.plaza.cy + 60} w={140} seed={3} />
      <Shimmer cx={t.plaza.cx + 300} cy={t.plaza.cy - 60} w={140} seed={7} />
      <Extruded id="rim" top={moatInner} h={14} side="#b98d63" side2="#8a6747" topFill={C.grassA} lines={0} />
      <Extruded id="plaza" top={plazaTop} h={t.plaza.h} side={C.wall1} side2={C.wall2} topFill={C.stoneTop} lines={1} />
      <g opacity={0.6} stroke={C.stoneLine} strokeWidth={4}>
        {[-0.5, 0, 0.5].map((f) => (
          <g key={f}>
            <line x1={t.plaza.cx - t.plaza.hw * (1 - Math.abs(f)) + 30} y1={t.plaza.cy - 30 + f * t.plaza.hh} x2={t.plaza.cx + t.plaza.hw * (1 - Math.abs(f)) - 30} y2={t.plaza.cy - 30 + f * t.plaza.hh} />
          </g>
        ))}
      </g>

      {/* stream to the waterfall, lotus pond */}
      <path d={smoothOpen(t.stream)} fill="none" stroke={C.waterEdge} strokeWidth={66} strokeLinecap="round" />
      <path d={smoothOpen(t.stream)} fill="none" stroke={C.waterA} strokeWidth={54} strokeLinecap="round" />
      <path d={smoothOpen(t.stream)} fill="none" stroke={C.shimmer} strokeWidth={6} strokeDasharray="26 40" className="flow" opacity={0.9} />
      <Water points={pond} id="pond" />
      <Shimmer cx={t.lotusPond.cx} cy={t.lotusPond.cy} w={200} seed={11} />

      {BRIDGES.map((b, i) => (
        <Bridge key={i} {...b} />
      ))}

      {/* cloud sea in front of the island's underside */}
      <Cloud x={980} y={2150} s={2.0} />
      <Cloud x={2140} y={2160} s={1.9} />
      <Cloud x={1560} y={2240} s={1.5} />
      {night && <rect x={-200} y={-200} width={3500} height={2800} fill="#162047" opacity={0} />}
    </g>
  );
});
