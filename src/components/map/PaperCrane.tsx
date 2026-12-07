import { useEffect, useRef } from "react";
import type { Pt } from "./geometry";

const INK = "#3b2a20";

/** An origami paper crane in the map's ink style, centred on (0,0), about 100 units wide, facing right. */
export function PaperCraneShape({ tint = "#fde4ea" }: { tint?: string }) {
  return (
    <g strokeLinejoin="round" stroke={INK} strokeWidth={3.5}>
      <path d="M-20,8 L-46,-14 L-30,10 Z" fill="#ffffff" />
      <path d="M-6,2 L-44,-34 L-26,6 Z" fill="#ffffff" />
      <path d="M-24,8 L0,-4 L26,8 L0,18 Z" fill="#fffaf3" />
      <path d="M6,2 L40,-40 L24,6 Z" fill={tint} />
      <path d="M18,6 L38,-22 L34,6 Z" fill="#ffffff" />
      <path d="M38,-22 L50,-18 L38,-16 Z" fill="#c8402b" strokeWidth={2.5} />
    </g>
  );
}

/** Cranes received today, perched by the Companion Lodge (up to three). */
/** Perch spots relative to the companion's spot: [dx, dy, scale]. */
export const PERCH_SPOTS: [number, number, number][] = [
  [-300, -40, 0.75],
  [-350, -8, 0.66],
  [-258, -78, 0.62],
];

export function PerchedCranes({ at, count }: { at: Pt; count: number }) {
  const spots = PERCH_SPOTS;
  return (
    <g pointerEvents="none" data-perched-cranes={count}>
      {spots.slice(0, Math.min(3, count)).map(([dx, dy, s], i) => (
        <g key={i} className="bob" style={{ animationDelay: `${i * 0.4}s`, transformBox: "fill-box" }}>
          <ellipse cx={at[0] + dx} cy={at[1] + dy + 16 * s} rx={30 * s} ry={7 * s} fill="rgba(0,0,0,.16)" />
          <g transform={`translate(${at[0] + dx} ${at[1] + dy}) scale(${i % 2 ? -s : s} ${s})`}>
            <PaperCraneShape />
          </g>
        </g>
      ))}
    </g>
  );
}

/**
 * A paper crane flying in an arc from `from` to `to` (world units), wings beating,
 * then calling onDone. With reduced motion it lands at once.
 */
export function CraneFlight({ from, to, onDone }: { from: Pt; to: Pt; onDone: () => void }) {
  const el = useRef<SVGGElement | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      done.current();
      return;
    }
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const c: Pt = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - dist * 0.28];
    const at = (t: number): Pt => {
      const u = 1 - t;
      return [u * u * from[0] + 2 * u * t * c[0] + t * t * to[0], u * u * from[1] + 2 * u * t * c[1] + t * t * to[1]];
    };
    const left = to[0] < from[0];
    const DURATION = 2600;
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const k = Math.min(1, (now - t0) / DURATION);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const [x, y] = at(e);
      const flap = 1 - 0.55 * Math.abs(Math.sin(now / 110));
      const s = 2.7 - 1.95 * k; // big in the sky, perch-sized when it lands
      el.current?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(left ? -s : s).toFixed(3)} ${(s * flap).toFixed(3)})`);
      if (k < 1) raf = requestAnimationFrame(frame);
      else done.current();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // a flight never changes once it starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <g pointerEvents="none" data-crane-flight>
      <g ref={el} transform={`translate(${from[0]} ${from[1]})`}>
        <circle r={70} fill="url(#wispGlow)" opacity={0.85} />
        <PaperCraneShape />
      </g>
    </g>
  );
}
