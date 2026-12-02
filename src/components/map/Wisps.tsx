import { useEffect, useRef } from "react";
import { pulse } from "../../fx/flight";
import type { Flow } from "../../fx/flows";
import { arcPath, type Pt } from "./geometry";
import { PLACE_BY_ID, placeCenter } from "./layout";

const DURATION = 1500;
const ORBS = 4;

/**
 * Reward wisps (proposal-v2 §4): glowing orbs travel in an arc from the place a
 * habit was logged at to the Mine or Array, then the building's badge pops.
 * Driven by one requestAnimationFrame loop writing transforms directly (no React
 * re-renders). With reduced motion the orbs are skipped and only the badge pops.
 */
export function Wisps({ flows, onDone }: { flows: Flow[]; onDone?: (id: number) => void }) {
  return (
    <g pointerEvents="none">
      {flows.map((f) => (
        <Wisp key={f.id} flow={f} onDone={onDone} />
      ))}
    </g>
  );
}

function Wisp({ flow, onDone }: { flow: Flow; onDone?: (id: number) => void }) {
  const orbs = useRef<(SVGGElement | null)[]>([]);
  const trail = useRef<SVGPathElement | null>(null);
  const a = placeCenter(PLACE_BY_ID[flow.from]);
  const b = placeCenter(PLACE_BY_ID[flow.to]);
  const { d } = arcPath(a, b);
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const c: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - dist * 0.35];

  useEffect(() => {
    const done = () => {
      pulse(document.querySelector(`[data-badge="${flow.to}"]`));
      onDone?.(flow.id);
    };
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const at = (t: number): Pt => {
      const u = 1 - t;
      return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
    };
    const frame = (now: number) => {
      const k = (now - t0) / DURATION;
      orbs.current.forEach((el, i) => {
        if (!el) return;
        const t = Math.min(1, Math.max(0, k * 1.25 - i * 0.08));
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const [x, y] = at(eased);
        el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(1 - i * 0.16).toFixed(2)})`);
        el.setAttribute("opacity", t <= 0 || t >= 1 ? "0" : "1");
      });
      trail.current?.setAttribute("opacity", String(Math.max(0, 0.55 * (1 - Math.abs(k - 0.5) * 2))));
      if (k < 1) raf = requestAnimationFrame(frame);
      else done();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // the flow never changes for a mounted wisp
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <g data-flow={`${flow.from}-${flow.to}`}>
      <path ref={trail} d={d} fill="none" stroke="#fff4b8" strokeWidth={10} strokeLinecap="round" strokeDasharray="4 26" opacity={0} />
      {Array.from({ length: ORBS }, (_, i) => (
        <g key={i} ref={(el) => (orbs.current[i] = el)} opacity={0}>
          <circle r={46} fill="url(#wispGlow)" />
          <circle r={11} fill="#fffdf0" />
        </g>
      ))}
    </g>
  );
}
