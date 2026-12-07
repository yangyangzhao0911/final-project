import { describe, expect, it } from "vitest";
import catalog from "../src/art/catalog.json";
import { PLACES, PLACE_BY_ID } from "../src/components/map/layout";
import { SCENES, habitPlace, isPlaceId, isPracticePlace, legacyTarget, placePath, unlockLevel } from "../src/components/map/places";
import { CATEGORIES, MAX_LEVEL } from "../src/game/rules";
import { SECT_RANKS } from "../src/i18n";
import { rewardMessage } from "../src/state/useSaveRecord";

describe("place pages (V5)", () => {
  it("gives every place on the map exactly one scene", () => {
    expect(Object.keys(SCENES).sort()).toEqual(PLACES.map((p) => p.id).sort());
  });

  it("uses scene art keys that exist in the art catalog", () => {
    for (const [id, s] of Object.entries(SCENES)) {
      if (s.art) expect(catalog.assets, `${id}: ${s.art}`).toHaveProperty([s.art]);
    }
  });

  it("opens each habit's own place on its habit, and only there", () => {
    for (const p of PLACES) {
      expect(SCENES[p.id].kind === "habit", p.id).toBe(!!p.habit);
    }
    for (const c of CATEGORIES) expect(PLACE_BY_ID[habitPlace(c)].habit).toBe(c);
  });

  it("finishes tutorial step 1 on the Training Grounds or any habit place, nowhere else", () => {
    expect(isPracticePlace("training")).toBe(true);
    for (const c of CATEGORIES) expect(isPracticePlace(habitPlace(c))).toBe(true);
    for (const id of ["hall", "mine", "array", "fox", "garden", "pier", "stele", "nowhere", ""]) expect(isPracticePlace(id), id).toBe(false);
  });

  it("only treats real place ids as places", () => {
    expect(isPlaceId("well")).toBe(true);
    expect(isPlaceId("toString")).toBe(false);
    expect(isPlaceId(undefined)).toBe(false);
  });

  it("keeps the extras behind the clouds and everything else open from day one", () => {
    expect(unlockLevel("treasure")).toBe(2);
    expect(unlockLevel("lotus")).toBe(3);
    expect(unlockLevel("summit")).toBe(4);
    const open = PLACES.filter((p) => unlockLevel(p.id) === 0).map((p) => p.id);
    for (const id of ["training", "hall", "mine", "array", "fox", "garden", "pier", "stele"]) expect(open).toContain(id);
    expect(SCENES.treasure.kind).toBe("fate");
    expect(SCENES.lotus.kind).toBe("missions");
    expect(SCENES.summit.kind).toBe("summit");
  });

  it("redirects the old tab links to their places", () => {
    expect(legacyTarget("/practice", null)).toBe(placePath("training"));
    expect(legacyTarget("/practice", "water")).toBe("/place/well");
    expect(legacyTarget("/practice", "sleep")).toBe("/place/moon");
    expect(legacyTarget("/practice", "bogus")).toBe("/place/training");
    expect(legacyTarget("/pet", null)).toBe("/place/fox");
    expect(legacyTarget("/garden", null)).toBe("/place/garden");
    expect(legacyTarget("/friends", null)).toBe("/place/pier");
    expect(legacyTarget("/friends", "leaderboard")).toBe("/place/stele");
  });

  it("has one sect rank per Sect Hall level", () => {
    expect(SECT_RANKS).toHaveLength(MAX_LEVEL);
  });

  it("describes where a logged reward went (shared by the Quick Log and every habit place)", () => {
    const base = { category: "water", value: 250, baseIncrement: 3, resource: "stone", destination: "mine" } as const;
    expect(rewardMessage({ ...base, gainedScaled: 300 } as never).en).toBe("+3 Spirit Stone → Spirit Stone Mine (to claim)");
    expect(rewardMessage({ ...base, gainedScaled: 330 } as never).en).toBe("+3.3 Spirit Stone → Spirit Stone Mine (to claim)");
    expect(rewardMessage({ ...base, baseIncrement: 0, gainedScaled: 0 } as never).en).toMatch(/already earned/);
    expect(rewardMessage({ ...base, resource: "wen", destination: "wallet", gainedScaled: 1500 } as never).zh).toBe("+15 文心 → 背包");
  });
});
