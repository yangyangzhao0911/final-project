import { describe, expect, it } from "vitest";
import { MISSION_POOL, missionProgress, missionsForWeek, type MissionFacts } from "../src/game/missions";
import { MISSIONS_PER_WEEK, MISSION_REWARD_WEN, MISSION_WEEK_CAP_WEN } from "../src/game/rules";
import { addDays } from "../src/game/time";

const zero: MissionFacts = { studyDays: 0, outdoorDays: 0, waterDays: 0, exerciseDays: 0, sleepDays: 0, mealDays: 0, fullDays: 0, plantsBought: 0, seclusions: 0, claims: 0 };

describe("Sect Missions", () => {
  it("pays +10 each, at most +30 a week, three a week", () => {
    expect(MISSIONS_PER_WEEK * MISSION_REWARD_WEN).toBe(MISSION_WEEK_CAP_WEN);
  });

  it("gives each player three different missions that stay put all week", () => {
    const a = missionsForWeek("user-a", "2026-11-30");
    expect(a).toHaveLength(3);
    expect(new Set(a).size).toBe(3);
    for (const id of a) expect(MISSION_POOL.map((m) => m.id)).toContain(id);
    expect(missionsForWeek("user-a", "2026-11-30")).toEqual(a);
  });

  it("changes from week to week and eventually uses the whole pool", () => {
    const seen = new Set<string>();
    const sets = new Set<string>();
    let week = "2026-01-05";
    for (let i = 0; i < 26; i++) {
      const m = missionsForWeek("user-b", week);
      m.forEach((id) => seen.add(id));
      sets.add(m.join(","));
      week = addDays(week, 7);
    }
    expect(seen.size).toBe(MISSION_POOL.length);
    expect(sets.size).toBeGreaterThan(10);
  });

  it("counts days and actions, capped at the target (C5)", () => {
    expect(missionProgress("scholar", { ...zero, studyDays: 1 })).toBe(1);
    expect(missionProgress("scholar", { ...zero, studyDays: 7 })).toBe(3);
    expect(missionProgress("harvest", { ...zero, claims: 5 })).toBe(2);
    expect(missionProgress("nope", zero)).toBe(0);
    for (const m of MISSION_POOL) expect(m.target).toBeGreaterThan(0);
  });
});
