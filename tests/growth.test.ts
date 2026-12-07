import { describe, expect, it } from "vitest";
import catalog from "../src/art/catalog.json";
import { COMPANION_ANCHORS, anchorsFor } from "../src/components/companionAnchors";
import { COMPANIONS, WARDROBE } from "../src/game/rules";
import { chronicleText } from "../src/game/chronicle";

describe("companion growth (F4)", () => {
  it("sells three wardrobe items at 40 / 60 / 80 Scholar's Heart, each with a planned painted icon", () => {
    expect(WARDROBE.map((w) => [w.id, w.cost])).toEqual([
      ["scarf", 40],
      ["lantern", 60],
      ["straw-hat", 80],
    ]);
    for (const w of WARDROBE) expect(catalog.assets).toHaveProperty([`fox/wardrobe-${w.id}`]);
  });

  it("knows where the hat and scarf go on all 20 companion forms", () => {
    for (const kind of COMPANIONS)
      for (let s = 1; s <= 5; s++) {
        const a = COMPANION_ANCHORS[`${kind}-${s}` as keyof typeof COMPANION_ANCHORS];
        expect(a, `${kind}-${s}`).toBeDefined();
        for (const v of [...a.hat, ...a.neck]) expect(v).toBeGreaterThan(0), expect(v).toBeLessThan(1);
        expect(a.hat[1], `${kind}-${s}: hat above the neck`).toBeLessThan(a.neck[1]);
      }
    expect(anchorsFor("fox", 9)).toEqual(COMPANION_ANCHORS["fox-5"]);
  });

  it("writes new clothes into the chronicle", () => {
    expect(chronicleText({ kind: "wardrobe", date: "d", itemId: "straw-hat" }, { sect: "S", companion: "Mochi" }).en).toBe("Mochi got a Straw Hat.");
  });
});
