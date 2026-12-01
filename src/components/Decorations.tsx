/** Hand-drawn SVG garden decorations. (x, y) is the ground anchor point. */
import { IsoEllipse } from "./iso";
import { artUrl } from "../art";

export function Decoration({ itemId, x, y }: { itemId: string; x: number; y: number }) {
  switch (itemId) {
    case "bamboo":
      return (
        <g>
          <IsoEllipse cx={x} cy={y} r={20} fill="rgba(40,70,30,.25)" />
          {[[-14, 62], [-4, 80], [8, 70], [16, 54]].map(([dx, h], i) => (
            <g key={i}>
              <line x1={x + dx} y1={y + 2} x2={x + dx} y2={y - h} stroke="#4f9a4a" strokeWidth="5" strokeLinecap="round" />
              {[0.3, 0.55, 0.8].map((t) => (
                <line key={t} x1={x + dx - 3} y1={y - h * t} x2={x + dx + 3} y2={y - h * t} stroke="#2f6a2c" strokeWidth="2" />
              ))}
              <path d={`M${x + dx},${y - h * 0.8} q12,-4 18,4 q-10,2 -18,-4`} fill="#6dbb5c" />
              <path d={`M${x + dx},${y - h * 0.55} q-12,-6 -18,2 q10,2 18,-2`} fill="#6dbb5c" />
            </g>
          ))}
        </g>
      );
    case "peach":
      return (
        <g>
          <IsoEllipse cx={x} cy={y} r={24} fill="rgba(40,70,30,.25)" />
          <path d={`M${x - 4},${y + 2} L${x - 3},${y - 34} L${x - 14},${y - 52} M${x - 3},${y - 34} L${x + 10},${y - 56}`} stroke="#6b4426" strokeWidth="6" strokeLinecap="round" fill="none" />
          {[[-22, -58, 20], [8, -70, 24], [22, -52, 18], [-6, -82, 18], [-26, -76, 14]].map(([dx, dy, r], i) => (
            <circle key={i} cx={x + dx} cy={y + dy} r={r} fill={i % 2 ? "#f7b6c8" : "#f39ab4"} />
          ))}
          {[[-16, -64], [12, -76], [20, -50], [-2, -90], [0, -58]].map(([dx, dy], i) => (
            <circle key={i} cx={x + dx} cy={y + dy} r="3" fill="#fff" opacity="0.85" />
          ))}
        </g>
      );
    case "peony":
      return (
        <g>
          <ellipse cx={x} cy={y + 6} rx="44" ry="20" fill="#7a5a3a" />
          <ellipse cx={x} cy={y} rx="42" ry="18" fill="#5b3a22" />
          {[[-24, -4], [-6, -10], [14, -6], [28, 2], [-12, 6], [6, 6]].map(([dx, dy], i) => (
            <g key={i}>
              <circle cx={x + dx - 6} cy={y + dy - 2} r="7" fill="#3e7a3a" />
              <circle cx={x + dx} cy={y + dy - 10} r="9" fill={["#d9476a", "#f39ab4", "#c8402b"][i % 3]} />
              <circle cx={x + dx} cy={y + dy - 10} r="4" fill="#f6d35c" />
            </g>
          ))}
        </g>
      );
    case "spring":
      return (
        <g>
          <ellipse cx={x} cy={y + 4} rx="52" ry="24" fill="#9a917f" />
          <ellipse cx={x} cy={y} rx="46" ry="20" fill="#5fb6c8" />
          <ellipse cx={x - 6} cy={y - 2} rx="30" ry="11" fill="#8fd6e2" className="shimmer" />
          <ellipse cx={x + 14} cy={y + 4} rx="10" ry="4" fill="#5aa84a" />
          <circle cx={x + 14} cy={y + 2} r="3" fill="#f7b6c8" />
          {[[-44, -4], [40, -8], [30, 14], [-30, 14]].map(([dx, dy], i) => (
            <ellipse key={i} cx={x + dx} cy={y + dy} rx="9" ry="6" fill="#b7a98f" stroke="#8a7d66" />
          ))}
          <circle cx={x} cy={y - 26} r="16" fill="url(#glowJade)" />
        </g>
      );
    default:
      return null;
  }
}

/** Standalone icon version for shop cards. */
export function DecorationIcon({ itemId, size = 96 }: { itemId: string; size?: number }) {
  const url = artUrl(`decorations/${itemId}`);
  if (url) return <img src={url} width={size} height={size} alt="" style={{ objectFit: "contain" }} draggable={false} />;
  return (
    <svg viewBox="-60 -110 120 140" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id="glowJade">
          <stop offset="0" stopColor="#d8fff0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#5fe0b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Decoration itemId={itemId} x={0} y={0} />
    </svg>
  );
}
