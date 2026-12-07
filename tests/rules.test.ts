import { describe, expect, it } from "vitest";
import {
  DEFAULT_GOALS,
  baseReward,
  categoryScore,
  clampGoal,
  dailyScore,
  petMood,
  realmFor,
  rewardIncrement,
  scaledGain,
  upgradeBlock,
} from "../src/game/rules";
import { addDays, weekDates, weekStart } from "../src/game/time";

describe("reward formula (doc §3)", () => {
  it("matches the worked example: 35 stone, 55 qi, 20 wen", () => {
    const g = DEFAULT_GOALS;
    const stone = baseReward("exercise", 20, g.exercise) + baseReward("water", 1500, g.water);
    const qi = baseReward("diet", 1, 1) + baseReward("outdoor", 10, g.outdoor) + baseReward("sleep", 7, g.sleep);
    const wen = baseReward("study", 40, g.study);
    expect({ stone, qi, wen }).toEqual({ stone: 35, qi: 55, wen: 20 });
  });

  it("caps at the daily limit", () => {
    expect(baseReward("exercise", 300, 30)).toBe(30);
    expect(baseReward("water", 9000, 2000)).toBe(20);
  });

  it("diet and sleep pay a fixed amount, not more for more", () => {
    expect(baseReward("sleep", 5, 8)).toBe(25);
    expect(baseReward("sleep", 14, 8)).toBe(25);
    expect(baseReward("diet", 1, 1)).toBe(20);
  });

  it("only pays the increment above the credited high-water mark", () => {
    const at10 = baseReward("exercise", 10, 30);
    const at20 = baseReward("exercise", 20, 30);
    expect(rewardIncrement(0, at10)).toBe(10);
    expect(rewardIncrement(at10, at20)).toBe(10);
    expect(rewardIncrement(at20, at20)).toBe(0);
    expect(rewardIncrement(at20, at10)).toBe(0); // lowering a value never claws back or re-pays
  });

  it("applies building bonus in integer centi-units", () => {
    expect(scaledGain(7, 10)).toBe(770); // 7.7 resources
    expect(scaledGain(10, 0)).toBe(1000);
  });

  it("clamps goals to safe ranges", () => {
    expect(clampGoal("water", 10000)).toBe(3000);
    expect(clampGoal("sleep", 2)).toBe(6);
    expect(clampGoal("exercise", NaN)).toBe(30);
  });
});

describe("upgrades (doc §4)", () => {
  const rich = { stone: 9999, qi: 9999, wen: 0 };
  it("enforces hall + 1 cap", () => {
    expect(upgradeBlock("mine", { hall: 1, mine: 2, array: 1 }, rich)).toBe("hall_cap");
    expect(upgradeBlock("mine", { hall: 1, mine: 1, array: 1 }, rich)).toBeNull();
  });
  it("stops at level 4", () => {
    expect(upgradeBlock("hall", { hall: 4, mine: 1, array: 1 }, rich)).toBe("max_level");
  });
  it("checks balances", () => {
    expect(upgradeBlock("hall", { hall: 1, mine: 1, array: 1 }, { stone: 159, qi: 80, wen: 0 })).toBe("insufficient");
  });
});

describe("scores and pet", () => {
  it("wellness ≤ 50/day and study ≤ 10/day, by goal ratio", () => {
    const v = (value: number) => ({ value, creditedBase: 0, updatedAt: 0 });
    const s = dailyScore(
      { diet: v(1), exercise: v(999), outdoor: v(999), sleep: v(9), water: v(9999), study: v(999) },
      DEFAULT_GOALS,
    );
    expect(s).toEqual({ wellness: 50, study: 10 });
    expect(categoryScore("water", 1000, 2000)).toBe(5);
  });

  it("fox mood follows the day without punishing", () => {
    const v = (value: number) => ({ value, creditedBase: 0, updatedAt: 0 });
    expect(petMood({}, DEFAULT_GOALS, false)).toBe("welcome");
    expect(petMood({ water: v(250) }, DEFAULT_GOALS, false)).toBe("reminder");
    expect(petMood({ water: v(250) }, DEFAULT_GOALS, true)).toBe("celebrate");
    const all = { diet: v(1), exercise: v(30), outdoor: v(15), sleep: v(8), water: v(2000), study: v(60) };
    expect(petMood(all, DEFAULT_GOALS, true)).toBe("rest");
  });

  it("realm titles", () => {
    expect(realmFor(0)).toBe("qi_refining");
    expect(realmFor(300)).toBe("foundation");
    expect(realmFor(99999)).toBe("spirit_severing");
  });
});

describe("dates", () => {
  it("weeks start on Monday", () => {
    expect(weekStart("2026-11-30")).toBe("2026-11-30"); // Monday
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // Sunday
    expect(weekDates("2026-12-02")).toHaveLength(7);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("Seclusion Timer minutes", () => {
  it("counts whole minutes, caps at the plan, and completes on time", async () => {
    const { seclusionMinutes, isSeclusionLength } = await import("../src/game/rules");
    expect(seclusionMinutes(0, 25)).toEqual({ minutes: 0, complete: false });
    expect(seclusionMinutes(59_999, 25)).toEqual({ minutes: 0, complete: false });
    expect(seclusionMinutes(18.9 * 60_000, 25)).toEqual({ minutes: 18, complete: false });
    expect(seclusionMinutes(25 * 60_000, 25)).toEqual({ minutes: 25, complete: true });
    expect(seclusionMinutes(10 * 3_600_000, 25)).toEqual({ minutes: 25, complete: true });
    expect(seclusionMinutes(-5, 15)).toEqual({ minutes: 0, complete: false });
    expect([15, 25, 50].every(isSeclusionLength)).toBe(true);
    expect([0, 40, "25", null].some(isSeclusionLength)).toBe(false);
  });
});

describe("cheat mode levels", () => {
  it("keeps the Mine and Array at most one level above the Sect Hall", async () => {
    const { cheatLevels, validLevels } = await import("../src/game/rules");
    const start = { hall: 1, mine: 1, array: 1 };
    expect(cheatLevels(start, "mine", 4)).toEqual({ hall: 3, mine: 4, array: 1 }); // the hall rises with it
    expect(cheatLevels({ hall: 4, mine: 4, array: 4 }, "hall", 1)).toEqual({ hall: 1, mine: 2, array: 2 }); // lowering the hall lowers them
    expect(cheatLevels(start, "hall", 9)).toEqual({ hall: 4, mine: 1, array: 1 }); // clamped to the max
    expect(cheatLevels(start, "array", 0)).toEqual({ hall: 1, mine: 1, array: 1 });
    for (const b of ["hall", "mine", "array"] as const) for (let n = 1; n <= 4; n++) expect(validLevels(cheatLevels(start, b, n))).toBe(true);
    expect(validLevels({ hall: 1, mine: 3, array: 1 })).toBe(false);
    expect(validLevels({ hall: 1.5, mine: 1, array: 1 })).toBe(false);
  });
});
