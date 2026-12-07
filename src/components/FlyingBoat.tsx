import { useEffect, useState } from "react";

const INK = "#3b2a20";

/** The flying ferry: a wooden boat with a cream sail and pennants, about 220 × 160. */
export function BoatShape() {
  return (
    <svg viewBox="0 0 220 160" className="h-full w-full overflow-visible" aria-hidden>
      <g strokeLinejoin="round" stroke={INK} strokeWidth={4}>
        <path d="M104,18 L104,104" strokeWidth={5} />
        <path d="M108,22 Q170,50 160,100 L108,100 Z" fill="#fbf3df" />
        <path d="M100,30 Q60,60 66,100 L100,100 Z" fill="#f4e7c9" />
        <path d="M104,18 L130,10 L104,4 Z" fill="#c8402b" strokeWidth={3} />
        <path d="M18,104 L202,104 Q196,134 160,140 L60,140 Q24,134 18,104 Z" fill="#9c6436" />
        <path d="M30,114 L190,114" stroke="#e9c25a" strokeWidth={4} />
        <path d="M202,104 Q214,96 212,84 Q206,92 196,96" fill="#c8402b" strokeWidth={3} />
        <circle cx="72" cy="124" r="5" fill="#e9c25a" strokeWidth={2.5} />
        <circle cx="110" cy="124" r="5" fill="#e9c25a" strokeWidth={2.5} />
        <circle cx="148" cy="124" r="5" fill="#e9c25a" strokeWidth={2.5} />
      </g>
    </svg>
  );
}

/** Puffy cloud for the voyage overlay. */
function Puff({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 200 80" className={className} style={style} aria-hidden>
      <g fill="#fbfdff" stroke="#cfe0ef" strokeWidth="3">
        <circle cx="50" cy="50" r="28" />
        <circle cx="90" cy="36" r="34" />
        <circle cx="135" cy="48" r="28" />
        <rect x="40" y="50" width="110" height="28" rx="14" />
      </g>
    </svg>
  );
}

/**
 * The trip to a friend's sect (F8): the ferry sails across a sea of clouds, then
 * the view fades to their island. Decorative, never blocks input, removes itself.
 * Reduced motion: a short fade.
 */
export function BoatVoyage({ to }: { to: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 2100);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="voyage pointer-events-none fixed inset-0 z-[45] overflow-hidden bg-[linear-gradient(180deg,#f4c89a_0%,#f7dfc4_45%,#dfeaf5_100%)]" aria-hidden data-voyage>
      <Puff className="voyage-cloud absolute left-[-10%] top-[58%] w-[60%] opacity-90" />
      <Puff className="voyage-cloud absolute right-[-12%] top-[70%] w-[70%]" style={{ animationDelay: "0.2s" }} />
      <Puff className="voyage-cloud absolute left-[20%] top-[20%] w-[30%] opacity-70" style={{ animationDelay: "0.4s" }} />
      <div className="voyage-boat absolute top-[34%] h-[min(32vw,160px)] w-[min(44vw,220px)]">
        <div className="bob h-full w-full">
          <BoatShape />
        </div>
      </div>
      <div className="absolute inset-x-0 top-[62%] text-center font-serif text-lg font-bold text-ink-900 drop-shadow-sm">
        ⛵ {to}
      </div>
    </div>
  );
}
