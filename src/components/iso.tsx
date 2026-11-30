/**
 * Tiny isometric toolkit for hand-drawn SVG buildings.
 * World (x, y, z) → screen: sx = ox + (x − y), sy = oy + (x + y)/2 − z  (2:1 iso).
 * +x points to the lower-right, +y to the lower-left, z up.
 */
import type { ReactNode } from "react";

export type V3 = [number, number, number];

export function project(ox: number, oy: number, [x, y, z]: V3): [number, number] {
  return [ox + (x - y), oy + (x + y) / 2 - z];
}

export function poly(ox: number, oy: number, pts: V3[]): string {
  return pts.map((p) => project(ox, oy, p).map((n) => n.toFixed(1)).join(",")).join(" ");
}

interface BoxProps {
  x: number;
  y: number;
  a: number; // half-extent along +x
  b: number; // half-extent along +y
  h: number;
  z?: number;
  top: string;
  left: string;
  right: string;
  stroke?: string;
  children?: ReactNode;
}

/** An axis-aligned prism. Only the three faces facing the viewer are drawn. */
export function Box({ x, y, a, b, h, z = 0, top, left, right, stroke = "rgba(40,30,20,.35)" }: BoxProps) {
  const s = { stroke, strokeWidth: 1, strokeLinejoin: "round" as const };
  return (
    <g>
      <polygon points={poly(x, y, [[-a, b, z], [a, b, z], [a, b, z + h], [-a, b, z + h]])} fill={left} {...s} />
      <polygon points={poly(x, y, [[a, -b, z], [a, b, z], [a, b, z + h], [a, -b, z + h]])} fill={right} {...s} />
      <polygon points={poly(x, y, [[-a, -b, z + h], [a, -b, z + h], [a, b, z + h], [-a, b, z + h]])} fill={top} {...s} />
    </g>
  );
}

interface RoofProps {
  x: number;
  y: number;
  a: number;
  b: number;
  z: number; // eave height
  overhang?: number;
  rise: number;
  light: string;
  dark: string;
  rim: string;
}

/** Hip roof with upturned eave tips, in the style of a Chinese hall. */
export function HipRoof({ x, y, a, b, z, overhang = 14, rise, light, dark, rim }: RoofProps) {
  const A = a + overhang;
  const B = b + overhang;
  const rx = Math.max(4, a - b);
  const p = (v: V3) => project(x, y, v);
  const [lx, ly] = p([-A, B, z]);
  const [fx, fy] = p([A, B, z]);
  const [rx2, ry2] = p([A, -B, z]);
  const [r1x, r1y] = p([-rx, 0, z + rise]);
  const [r2x, r2y] = p([rx, 0, z + rise]);
  const curl = Math.max(8, rise * 0.35);
  return (
    <g strokeLinejoin="round">
      {/* back slope peeking above ridge */}
      <polygon points={poly(x, y, [[-A, -B, z], [A, -B, z], [rx, 0, z + rise], [-rx, 0, z + rise]])} fill={dark} opacity={0.9} />
      <polygon points={poly(x, y, [[-A, B, z], [A, B, z], [rx, 0, z + rise], [-rx, 0, z + rise]])} fill={light} stroke={dark} strokeWidth={1} />
      <polygon points={poly(x, y, [[A, -B, z], [A, B, z], [rx, 0, z + rise]])} fill={dark} stroke={dark} strokeWidth={1} />
      {/* tile lines */}
      {[0.25, 0.5, 0.75].map((t) => {
        const [ax, ay] = p([-A + 2 * A * t, B, z]);
        const [bx, by] = p([-rx + 2 * rx * t, 0, z + rise]);
        return <line key={t} x1={ax} y1={ay} x2={bx} y2={by} stroke={dark} strokeWidth={1.2} opacity={0.45} />;
      })}
      {/* eave rim */}
      <polyline points={`${lx},${ly} ${fx},${fy} ${rx2},${ry2}`} fill="none" stroke={rim} strokeWidth={3} strokeLinecap="round" />
      {/* upturned tips */}
      <path d={`M${lx},${ly} q-6,-2 -10,-${curl}`} stroke={rim} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d={`M${rx2},${ry2} q6,-2 10,-${curl}`} stroke={rim} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d={`M${fx},${fy} q0,2 2,-${curl * 0.8}`} stroke={rim} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* ridge with end ornaments */}
      <line x1={r1x} y1={r1y} x2={r2x} y2={r2y} stroke={rim} strokeWidth={4} strokeLinecap="round" />
      <path d={`M${r1x},${r1y} q-4,-4 -2,-10`} stroke={rim} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d={`M${r2x},${r2y} q4,-4 2,-10`} stroke={rim} strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Flat iso ellipse (a circle lying on the ground). */
export function IsoEllipse(props: { cx: number; cy: number; r: number } & React.SVGProps<SVGEllipseElement>) {
  const { cx, cy, r, ...rest } = props;
  return <ellipse cx={cx} cy={cy} rx={r * 1.414} ry={r * 0.707} {...rest} />;
}
