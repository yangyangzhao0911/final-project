/**
 * Layout reference for the painted island (docs/map-layout-reference.png).
 * Open `#/map-reference` and screenshot the 1536 × 1024 frame. It shows the
 * code-drawn terrain plus every building footprint, numbered, so an artist can
 * paint `map/island-base` with empty clearings in exactly these places.
 */
import { Terrain } from "../components/map/Terrain";
import { ISLAND_ART_BOX, PLACES, SLOTS } from "../components/map/layout";

export function MapReferencePage() {
  const b = ISLAND_ART_BOX;
  return (
    <div style={{ background: "#cfeaf2", width: 1536, height: 1024 }}>
      <svg id="map-reference" viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} width={1536} height={1024}>
        <defs>
          <radialGradient id="lanternGlow">
            <stop offset="0" stopColor="#ffe9b0" />
            <stop offset="1" stopColor="#ffa040" stopOpacity="0" />
          </radialGradient>
        </defs>
        <Terrain night={false} />
        {PLACES.map((p, i) => {
          const [x, y] = p.anchor;
          const rx = p.width * 0.46;
          const ry = p.width * 0.23;
          return (
            <g key={p.id}>
              <ellipse cx={x} cy={y - ry} rx={rx} ry={ry} fill="rgba(255,255,255,.55)" stroke="#c8402b" strokeWidth={6} strokeDasharray="22 14" />
              <circle cx={x} cy={y - ry} r={34} fill="#c8402b" />
              <text x={x} y={y - ry + 12} textAnchor="middle" fontSize="34" fontWeight="800" fill="#fff">
                {i + 1}
              </text>
              <text x={x} y={y + 30} textAnchor="middle" fontSize="30" fontWeight="700" fill="#3b2a20">
                {p.name.en}
              </text>
            </g>
          );
        })}
        {Object.entries(SLOTS).map(([s, [x, y]]) => (
          <g key={s}>
            <polygon points={`${x - 70},${y} ${x},${y - 35} ${x + 70},${y} ${x},${y + 35}`} fill="rgba(255,255,255,.5)" stroke="#2f7a4e" strokeWidth={5} strokeDasharray="14 10" />
            <text x={x} y={y + 11} textAnchor="middle" fontSize="30" fontWeight="800" fill="#2f7a4e">
              D{s}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
