import { useEffect, useState } from "react";

/** A puffy bank of cloud (white with a soft blue underside), drawn to fill its box. */
function CloudBank({ flip }: { flip?: boolean }) {
  const puffs: [number, number, number][] = [
    [80, 110, 120],
    [210, 60, 110],
    [330, 140, 130],
    [120, 260, 140],
    [280, 300, 120],
    [400, 240, 110],
    [60, 420, 130],
    [220, 470, 140],
    [380, 420, 120],
    [130, 620, 130],
    [300, 650, 140],
    [440, 580, 100],
    [60, 800, 120],
    [230, 830, 130],
    [400, 780, 110],
    [470, 360, 90],
    [480, 120, 80],
    [490, 720, 90],
  ];
  return (
    <svg viewBox="0 0 520 900" preserveAspectRatio="none" className="h-full w-full" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <rect x="0" y="0" width="420" height="900" fill="#f3f7fb" />
      {puffs.map(([x, y, r], i) => (
        <circle key={`s${i}`} cx={x + 6} cy={y + 14} r={r} fill="#cfe0ef" />
      ))}
      {puffs.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fbfdff" />
      ))}
    </svg>
  );
}

/**
 * Clouds that part when a scene opens (proposal-v2 §3.4). Purely decorative:
 * it never blocks taps and removes itself when done. Reduced motion → instant.
 */
export function CloudWipe() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 950);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[45] overflow-hidden" aria-hidden data-cloud-wipe>
      <div className="cloud-veil absolute inset-0 bg-[#f3f7fb]/70" />
      <div className="cloud-part-l absolute inset-y-[-5%] left-[-8%] w-[66%]">
        <CloudBank />
      </div>
      <div className="cloud-part-r absolute inset-y-[-5%] right-[-8%] w-[66%]">
        <CloudBank flip />
      </div>
    </div>
  );
}
