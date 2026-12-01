/** Trees, rocks, lanterns and the sect gate. Each item is depth-sorted with the places. */
import { INK } from "./Terrain";
import type { Pt } from "./geometry";

export type SceneryKind = "pine" | "round" | "blossom" | "bamboo" | "rock" | "lantern" | "gate";
export interface SceneryItem {
  kind: SceneryKind;
  at: Pt;
  s?: number;
}

export const SCENERY: SceneryItem[] = [
  // back rim
  { kind: "pine", at: [720, 720], s: 1.1 },
  { kind: "pine", at: [860, 660] },
  { kind: "round", at: [640, 790] },
  { kind: "pine", at: [1230, 610] },
  { kind: "blossom", at: [1310, 590], s: 0.9 },
  { kind: "blossom", at: [1770, 590], s: 0.9 },
  { kind: "pine", at: [1860, 630] },
  { kind: "pine", at: [2420, 720], s: 1.1 },
  { kind: "round", at: [2330, 640] },
  { kind: "bamboo", at: [2400, 860] },
  { kind: "pine", at: [2630, 900] },
  // sides and front
  { kind: "pine", at: [400, 1520] },
  { kind: "round", at: [560, 1590] },
  { kind: "blossom", at: [700, 1720] },
  { kind: "pine", at: [830, 1810] },
  { kind: "round", at: [1110, 1910] },
  { kind: "blossom", at: [1900, 1920] },
  { kind: "pine", at: [2360, 1760] },
  { kind: "round", at: [2510, 1620] },
  { kind: "pine", at: [2700, 1530] },
  { kind: "bamboo", at: [700, 1240] },
  { kind: "round", at: [1180, 880], s: 0.8 },
  // rocks
  { kind: "rock", at: [900, 1730] },
  { kind: "rock", at: [2070, 1890] },
  { kind: "rock", at: [2660, 1120] },
  { kind: "rock", at: [650, 1510] },
  // lanterns along the south path
  { kind: "lantern", at: [1480, 1610] },
  { kind: "lantern", at: [1600, 1610] },
  { kind: "lantern", at: [1490, 1800] },
  { kind: "lantern", at: [1620, 1800] },
  { kind: "gate", at: [1536, 1965] },
];

export function SceneryArt({ item, night }: { item: SceneryItem; night: boolean }) {
  const [x, y] = item.at;
  const s = item.s ?? 1;
  const t = `translate(${x} ${y}) scale(${s})`;
  switch (item.kind) {
    case "pine":
      return (
        <g transform={t}>
          <ellipse cx={0} cy={0} rx={48} ry={16} fill="#000" opacity={0.12} />
          <rect x={-8} y={-40} width={16} height={40} fill="#7a5032" stroke={INK} strokeWidth={4} />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${-70 + i * 14},${-30 - i * 46} Q0,${-120 - i * 46} ${70 - i * 14},${-30 - i * 46} Q0,${-12 - i * 46} ${-70 + i * 14},${-30 - i * 46} Z`}
              fill={["#2f7a4e", "#3a8c58", "#4a9e62"][i]}
              stroke={INK}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ))}
        </g>
      );
    case "round":
      return (
        <g transform={t}>
          <ellipse cx={0} cy={0} rx={50} ry={16} fill="#000" opacity={0.12} />
          <rect x={-8} y={-50} width={16} height={50} fill="#7a5032" stroke={INK} strokeWidth={4} />
          <path d="M-60,-70 C-80,-120 -30,-160 0,-140 C30,-170 85,-130 62,-80 C80,-40 30,-30 0,-44 C-30,-28 -80,-36 -60,-70 Z" fill="#5fae4e" stroke={INK} strokeWidth={4} />
          <path d="M-30,-110 q20,-16 40,-6" stroke="#8fd16f" strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
      );
    case "blossom":
      return (
        <g transform={t}>
          <ellipse cx={0} cy={0} rx={50} ry={16} fill="#000" opacity={0.12} />
          <path d="M-6,0 L-4,-50 L-30,-80 M-4,-50 L22,-86" stroke="#6b4426" strokeWidth={12} fill="none" strokeLinecap="round" />
          <path d="M-70,-90 C-90,-140 -30,-170 0,-150 C40,-180 95,-130 66,-90 C84,-50 30,-46 0,-60 C-40,-44 -90,-56 -70,-90 Z" fill="#f6a9c3" stroke={INK} strokeWidth={4} />
          {[[-30, -110], [20, -130], [40, -96], [-10, -84]].map(([px, py], i) => (
            <circle key={i} cx={px} cy={py} r={6} fill="#fff" opacity={0.85} />
          ))}
        </g>
      );
    case "bamboo":
      return (
        <g transform={t}>
          {[-24, -6, 12, 28].map((bx, i) => (
            <g key={i}>
              <rect x={bx - 5} y={-130 + i * 14} width={10} height={130 - i * 14} fill="#5aa84a" stroke={INK} strokeWidth={3} />
              <path d={`M${bx},${-110 + i * 14} q24,-8 34,4 q-18,6 -34,-4`} fill="#7cc35f" stroke={INK} strokeWidth={2} />
            </g>
          ))}
        </g>
      );
    case "rock":
      return (
        <g transform={t}>
          <path d="M-46,0 C-56,-30 -30,-52 -4,-48 C20,-62 52,-40 46,-12 C50,4 -40,8 -46,0 Z" fill="#b8b1a5" stroke={INK} strokeWidth={4} />
          <path d="M-24,-34 q14,-8 26,-4" stroke="#e2ddd2" strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    case "lantern":
      return (
        <g transform={t}>
          {night && <circle cx={0} cy={-52} r={40} fill="url(#lanternGlow)" />}
          <rect x={-8} y={-40} width={16} height={40} fill="#bdb5a6" stroke={INK} strokeWidth={3} />
          <rect x={-16} y={-62} width={32} height={24} rx={4} fill={night ? "#ffd27a" : "#e8dfcc"} stroke={INK} strokeWidth={3} />
          <path d="M-22,-62 L0,-80 L22,-62 Z" fill="#8c8577" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        </g>
      );
    case "gate":
      return (
        <g transform={t}>
          {[-90, 90].map((px) => (
            <rect key={px} x={px - 10} y={-170} width={20} height={170} fill="#c8402b" stroke={INK} strokeWidth={4} />
          ))}
          <rect x={-118} y={-176} width={236} height={22} fill="#9c2f1f" stroke={INK} strokeWidth={4} />
          <path d="M-140,-176 Q0,-214 140,-176 L124,-200 Q0,-236 -124,-200 Z" fill="#47a394" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <rect x={-40} y={-152} width={80} height={26} rx={3} fill="#2b2118" stroke="#e9c25a" strokeWidth={3} />
        </g>
      );
  }
}
