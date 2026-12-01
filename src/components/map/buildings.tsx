/**
 * Hand-drawn SVG buildings (v1 placeholders) used by the world map until painted
 * art exists. Each draws around (x, y) in "small scene" units; map/PlaceArt.tsx
 * scales them into the world.
 */
import { Box, HipRoof, IsoEllipse, poly } from "../iso";

const WALL = { top: "#efe3c7", left: "#f6ecd6", right: "#dccaa5" };

const RED = { top: "#b8432e", left: "#c8402b", right: "#9c2f1f" };

export function Hall({ level, x, y, night }: { level: number; x: number; y: number; night: boolean }) {
  const gold = level >= 4;
  const roof = gold
    ? { light: "#e6b94a", dark: "#b8862a", rim: "#fff1c1" }
    : { light: "#3f7f7a", dark: "#2b5753", rim: "#e9c25a" };
  const podiumA = 70 + level * 8;
  return (
    <g>
      {gold && <circle cx={x} cy={y - 90} r="150" fill="url(#glowGold)" className="pulse" />}
      {/* stone podium with steps */}
      <Box x={x} y={y} a={podiumA} b={podiumA * 0.7} h={14} top="#d9cfbd" left="#c8bca6" right="#aa9d86" />
      <polygon points={poly(x, y, [[-14, podiumA * 0.7, 0], [14, podiumA * 0.7, 0], [14, podiumA * 0.7 + 20, 0], [-14, podiumA * 0.7 + 20, 0]])} fill="#cfc4ae" />
      {level >= 2 && (
        <>
          <Box x={x - 62} y={y + 18} a={26} b={22} h={30} z={14} {...WALL} />
          <HipRoof x={x - 62} y={y + 18} a={26} b={22} z={44} rise={20} overhang={10} {...roof} />
          <Box x={x + 66} y={y + 10} a={26} b={22} h={30} z={14} {...WALL} />
          <HipRoof x={x + 66} y={y + 10} a={26} b={22} z={44} rise={20} overhang={10} {...roof} />
        </>
      )}
      {/* main hall */}
      <Box x={x} y={y} a={52} b={36} h={52} z={14} {...WALL} />
      {/* red columns and door on front faces */}
      {[-40, -14, 14, 40].map((cx) => (
        <polygon key={cx} points={poly(x, y, [[cx - 3, 36, 14], [cx + 3, 36, 14], [cx + 3, 36, 66], [cx - 3, 36, 66]])} fill={RED.left} />
      ))}
      <polygon points={poly(x, y, [[-10, 36, 14], [10, 36, 14], [10, 36, 46], [-10, 36, 46]])} fill="#7a2a1c" />
      {[-30, 0, 30].map((cy) => (
        <polygon key={cy} points={poly(x, y, [[52, cy - 3, 14], [52, cy + 3, 14], [52, cy + 3, 66], [52, cy - 3, 66]])} fill={RED.right} />
      ))}
      <HipRoof x={x} y={y} a={52} b={36} z={66} rise={34} overhang={18} {...roof} />
      {level >= 3 && (
        <>
          <Box x={x} y={y} a={34} b={22} h={22} z={88} {...WALL} />
          <HipRoof x={x} y={y} a={34} b={22} z={110} rise={26} overhang={14} {...roof} />
        </>
      )}
      {level >= 4 && (
        <>
          <Box x={x} y={y} a={20} b={14} h={16} z={130} {...WALL} />
          <HipRoof x={x} y={y} a={20} b={14} z={146} rise={22} overhang={10} {...roof} />
          <circle cx={x} cy={y - 178} r="7" fill="#fff1c1" stroke="#b8862a" strokeWidth="2" />
        </>
      )}
      {/* plaque */}
      <rect x={x - 22} y={y - 42} width="44" height="16" rx="2" fill="#2b2118" stroke="#e9c25a" strokeWidth="1.5" />
      <text x={x} y={y - 30} textAnchor="middle" fontSize="11" fill="#f3d98b" className="font-serif" fontWeight="700">
        万道仙宗
      </text>
      {/* lanterns */}
      {[-46, 46].map((dx) => (
        <g key={dx}>
          {night && <circle cx={x + dx} cy={y + 10} r="22" fill="url(#lantern)" />}
          <ellipse cx={x + dx} cy={y + 10} rx="6" ry="8" fill="#d9472f" stroke="#7a2a1c" />
        </g>
      ))}
      <LevelPips x={x} y={y + 30} level={level} />
    </g>
  );
}

export function Mine({ level, x, y }: { level: number; x: number; y: number }) {
  const crystals: [number, number, number][] = [
    [-34, 6, 26], [30, 4, 30], [-8, -18, 38], [12, 16, 22], [-48, -8, 20], [46, -10, 24], [0, 2, 46], [-22, 20, 18],
  ];
  const count = Math.min(crystals.length, 2 + level * 2);
  return (
    <g>
      {level >= 4 && <circle cx={x} cy={y - 50} r="110" fill="url(#glowJade)" className="pulse" />}
      {/* rocky mound */}
      <path d={`M${x - 80},${y + 10} L${x - 60},${y - 40} L${x - 20},${y - 70} L${x + 25},${y - 62} L${x + 70},${y - 30} L${x + 84},${y + 12} L${x},${y + 40} Z`} fill="#8d8174" stroke="#5e554b" strokeWidth="2" />
      <path d={`M${x - 20},${y - 70} L${x + 25},${y - 62} L${x + 70},${y - 30} L${x + 84},${y + 12} L${x},${y + 40} L${x + 10},${y - 20} Z`} fill="#6f655a" />
      {level >= 2 && (
        <g>
          {/* timber mine entrance */}
          <path d={`M${x - 34},${y + 18} L${x - 34},${y - 16} L${x - 4},${y - 22} L${x - 4},${y + 30}`} fill="#2b2118" />
          <path d={`M${x - 38},${y + 18} L${x - 38},${y - 18} L${x},${y - 26} L${x},${y + 32}`} fill="none" stroke="#8a5a32" strokeWidth="5" strokeLinejoin="round" />
        </g>
      )}
      {crystals.slice(0, count).map(([dx, dy, h], i) => (
        <Crystal key={i} x={x + dx} y={y + dy - 14} h={h * (0.8 + level * 0.1)} bright={level >= 3} />
      ))}
      {level >= 3 && (
        <g>
          {/* ore cart */}
          <Box x={x + 56} y={y + 34} a={14} b={10} h={12} top="#5b3a22" left="#8a5a32" right="#6b4426" />
          <circle cx={x + 52} cy={y + 50} r="4" fill="#2b2118" />
          <circle cx={x + 70} cy={y + 44} r="4" fill="#2b2118" />
          <polygon points={`${x + 52},${y + 28} ${x + 60},${y + 18} ${x + 68},${y + 26}`} fill="#7fe3c2" />
        </g>
      )}
      <LevelPips x={x} y={y + 30} level={level} />
    </g>
  );
}

export function Crystal({ x, y, h, bright }: { x: number; y: number; h: number; bright: boolean }) {
  const w = h * 0.28;
  return (
    <g className={bright ? "shimmer" : undefined}>
      <polygon points={`${x},${y - h} ${x + w},${y - h * 0.7} ${x + w},${y} ${x},${y + w * 0.4} ${x - w},${y} ${x - w},${y - h * 0.7}`} fill="#58cfa6" stroke="#1d6a4a" strokeWidth="1.5" />
      <polygon points={`${x},${y - h} ${x + w},${y - h * 0.7} ${x + w},${y} ${x},${y + w * 0.4}`} fill="#2f9a6c" />
      <line x1={x - w * 0.5} y1={y - h * 0.6} x2={x - w * 0.5} y2={y - h * 0.2} stroke="#e8fff6" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

export function QiArray({ level, x, y }: { level: number; x: number; y: number }) {
  const pillars = 2 + level * 2;
  const r = 58;
  return (
    <g>
      {level >= 4 && <circle cx={x} cy={y - 40} r="120" fill="url(#glowJade)" className="pulse" />}
      {/* stone disc with thickness */}
      <ellipse cx={x} cy={y + 8} rx={r * 1.414 + 6} ry={r * 0.707 + 3} fill="#9a917f" />
      <IsoEllipse cx={x} cy={y} r={r + 4} fill="#d8cdb6" stroke="#9a8d72" strokeWidth="2" />
      {/* rune rings: one per level, flowing */}
      {Array.from({ length: level }, (_, i) => (
        <IsoEllipse key={i} cx={x} cy={y} r={r - 8 - i * 11} fill="none" stroke={i % 2 ? "#c99a2e" : "#2f9a6c"} strokeWidth="2.5" strokeDasharray="10 7" className={i % 2 ? "flow-rev" : "flow"} />
      ))}
      {/* taiji-like center */}
      <IsoEllipse cx={x} cy={y} r={12} fill="#2b2118" />
      <IsoEllipse cx={x + 5} cy={y} r={5} fill="#f6ecd6" />
      {/* pillars around the edge, back ones first */}
      {Array.from({ length: pillars }, (_, i) => {
        const ang = (i / pillars) * Math.PI * 2;
        return { i, px: x + Math.cos(ang) * r * 1.414, py: y + Math.sin(ang) * r * 0.707 };
      })
        .sort((a, b) => a.py - b.py)
        .map(({ i, px, py }) => (
          <g key={i}>
            <rect x={px - 4} y={py - 30} width="8" height="30" fill="#c8bca6" stroke="#8a7d66" />
            <circle cx={px} cy={py - 36} r="6" fill="#7fe3c2" className="pulse" />
          </g>
        ))}
      {/* rising qi */}
      <circle cx={x} cy={y - 30 - level * 6} r={8 + level * 3} fill="url(#glowJade)" />
      {Array.from({ length: 2 + level }, (_, i) => (
        <circle key={i} cx={x - 30 + i * 22} cy={y - 10} r="3" fill="#bff5e2" className="rise" style={{ animationDelay: `${i * 0.6}s` }} />
      ))}
      <LevelPips x={x} y={y + 30} level={level} />
    </g>
  );
}

export function PetLodge({ x, y, night }: { x: number; y: number; night: boolean }) {
  return (
    <g>
      <Box x={x} y={y} a={30} b={24} h={30} {...WALL} />
      <HipRoof x={x} y={y} a={30} b={24} z={30} rise={22} overhang={10} light="#9a5b3c" dark="#6e3f29" rim="#e9c25a" />
      {/* round door */}
      <ellipse cx={x - 12} cy={y + 14} rx="9" ry="12" fill="#3a2a1c" />
      {/* fox tail peeking out */}
      <path d={`M${x - 16},${y + 24} q-18,-4 -22,-22 q10,6 18,4 q-4,8 4,18 z`} fill="#f08a3c" stroke="#a5521f" strokeWidth="1.5" />
      <path d={`M${x - 36},${y + 4} q2,-6 4,-2 q-2,4 -4,2 z`} fill="#fff" />
      {night && <circle cx={x + 22} cy={y - 6} r="18" fill="url(#lantern)" />}
      <ellipse cx={x + 22} cy={y - 6} rx="5" ry="7" fill="#d9472f" />
    </g>
  );
}

export function GardenGate({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {/* low fence on the iso ground */}
      <polygon points={poly(x, y, [[-34, -26, 0], [34, -26, 0], [34, 26, 0], [-34, 26, 0]])} fill="#9fcf86" stroke="#7a5a3a" strokeWidth="3" strokeDasharray="6 4" />
      {[[-20, 0], [10, -8], [18, 14], [-6, 16]].map(([dx, dy], i) => (
        <g key={i}>
          <line x1={x + dx} y1={y + dy} x2={x + dx} y2={y + dy - 12} stroke="#3e7a3a" strokeWidth="2" />
          <circle cx={x + dx} cy={y + dy - 14} r="4" fill={i % 2 ? "#f39ab4" : "#f6d35c"} />
        </g>
      ))}
      {/* moon gate */}
      <path d={`M${x - 30},${y - 2} L${x - 30},${y - 40} A30,30 0 0 1 ${x + 30},${y - 40} L${x + 30},${y - 2} L${x + 18},${y - 2} L${x + 18},${y - 38} A18,18 0 0 0 ${x - 18},${y - 38} L${x - 18},${y - 2} Z`} fill="#f6ecd6" stroke="#9c8b6e" strokeWidth="2" />
      <path d={`M${x - 36},${y - 66} L${x + 36},${y - 66}`} stroke="#3f7f7a" strokeWidth="8" strokeLinecap="round" />
    </g>
  );
}

export function LevelPips({ x, y, level }: { x: number; y: number; level: number }) {
  return (
    <g pointerEvents="none">
      {[1, 2, 3, 4].map((i) => (
        <polygon
          key={i}
          points={`${x - 27 + i * 11},${y - 5} ${x - 22 + i * 11},${y} ${x - 27 + i * 11},${y + 5} ${x - 32 + i * 11},${y}`}
          fill={i <= level ? "#e9c25a" : "rgba(255,255,255,.55)"}
          stroke="#7a5a1c"
          strokeWidth="1"
        />
      ))}
    </g>
  );
}
