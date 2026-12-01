import { describe, expect, it } from "vitest";
import catalog from "../src/art/catalog.json";
import { ISLAND, ISLAND_ART_BOX, PLACES, SLOTS, SLOT_WIDTH, WORLD } from "../src/components/map/layout";
import { blobOutline, pointInPolygon, type Pt } from "../src/components/map/geometry";
import { CATEGORIES } from "../src/game/rules";

const island = blobOutline(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, ISLAND.exp, ISLAND.wobble, 120);

/** Ground footprint as an ellipse around the anchor (front edge of the sprite). */
function footprint([x, y]: Pt, width: number) {
  return { cx: x, cy: y - width * 0.2, rx: width * 0.42, ry: width * 0.2 };
}
function overlap(a: ReturnType<typeof footprint>, b: ReturnType<typeof footprint>) {
  // treat ellipses as overlapping if centres are inside the summed radii (in each one's scale)
  const dx = (a.cx - b.cx) / (a.rx + b.rx);
  const dy = (a.cy - b.cy) / (a.ry + b.ry);
  return dx * dx + dy * dy < 1;
}

describe("world map layout", () => {
  it("has unique places with both languages", () => {
    const ids = PLACES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PLACES) {
      expect(p.name.en.trim()).not.toBe("");
      expect(p.name.zh.trim()).not.toBe("");
    }
  });

  it("gives every habit exactly one place", () => {
    for (const c of CATEGORIES) expect(PLACES.filter((p) => p.habit === c).map((p) => p.id)).toHaveLength(1);
  });

  it("uses art keys that exist in the art catalog", () => {
    for (const p of PLACES) {
      const keys = p.art.startsWith("buildings/") ? [1, 2, 3, 4].map((l) => `${p.art}-${l}`) : [p.art];
      for (const k of keys) expect(catalog.assets, `${p.id}: ${k}`).toHaveProperty([k]);
    }
  });

  it("puts places and decoration slots on the island (the pier hangs over the edge; the summit stands on its spire)", () => {
    for (const p of PLACES.filter((p) => p.id !== "pier" && p.id !== "summit")) {
      expect(pointInPolygon(p.anchor, island), `${p.id} is off the island`).toBe(true);
    }
    for (const [s, at] of Object.entries(SLOTS)) expect(pointInPolygon(at, island), `slot ${s} is off the island`).toBe(true);
  });

  it("keeps footprints from overlapping", () => {
    const things = [
      ...PLACES.filter((p) => p.id !== "training").map((p) => ({ name: p.id, f: footprint(p.anchor, p.width) })),
      ...Object.entries(SLOTS).map(([s, at]) => ({ name: `slot${s}`, f: footprint(at, SLOT_WIDTH) })),
    ];
    for (let i = 0; i < things.length; i++)
      for (let j = i + 1; j < things.length; j++) {
        expect(overlap(things[i].f, things[j].f), `${things[i].name} overlaps ${things[j].name}`).toBe(false);
      }
  });

  it("frames the island-base art at 3:2 inside the world", () => {
    expect(ISLAND_ART_BOX.w / ISLAND_ART_BOX.h).toBeCloseTo(1.5, 5);
    expect(ISLAND_ART_BOX.x).toBeGreaterThanOrEqual(0);
    expect(ISLAND_ART_BOX.x + ISLAND_ART_BOX.w).toBeLessThanOrEqual(WORLD.w);
    for (const p of PLACES) {
      expect(p.anchor[1]).toBeGreaterThan(ISLAND_ART_BOX.y);
      expect(p.anchor[1]).toBeLessThan(ISLAND_ART_BOX.y + ISLAND_ART_BOX.h);
    }
  });
});
