import { describe, expect, it } from "vitest";
import catalog from "../src/art/catalog.json";
import { ACHIEVEMENTS, achievementProgress, earnedNow, type AchievementFacts } from "../src/game/achievements";

const none: AchievementFacts = {
  loggedDays: 0,
  mineClaims: 0,
  upgrades: 0,
  fullDays: 0,
  bestSealWeek: 0,
  studyDays: 0,
  outdoorDays: 0,
  sleepDays: 0,
  waterGoalDays: 0,
  placedDecorations: 0,
  ownedKinds: 0,
  blessingsSent: 0,
  friends: 0,
  realmIndex: 0,
  hallLevel: 1,
  seclusionDone: 0,
};

describe("Book of Fate seals", () => {
  it("has 16 unique seals, each with painted art planned in the catalog", () => {
    expect(ACHIEVEMENTS).toHaveLength(16);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(16);
    for (const a of ACHIEVEMENTS) {
      expect(catalog.assets, a.id).toHaveProperty([`achievements/${a.id}`]);
      expect(a.seal).toMatch(/^[一-鿿]{2}$/);
      expect(a.target).toBeGreaterThan(0);
    }
  });

  it("starts with nothing earned and caps progress at the target", () => {
    expect(earnedNow(none)).toEqual([]);
    const p = achievementProgress({ ...none, studyDays: 99, friends: 1 });
    expect(p.bookworm).toBe(10);
    expect(p["fellow-travelers"]).toBe(1);
    expect(earnedNow({ ...none, studyDays: 10 })).toEqual(["bookworm"]);
  });

  it("realm and hall seals switch on at the right thresholds", () => {
    expect(earnedNow({ ...none, realmIndex: 1 })).not.toContain("golden-core");
    expect(earnedNow({ ...none, realmIndex: 2 })).toContain("golden-core");
    expect(earnedNow({ ...none, hallLevel: 3 })).not.toContain("immortal-sect");
    expect(earnedNow({ ...none, hallLevel: 4 })).toContain("immortal-sect");
  });
});
