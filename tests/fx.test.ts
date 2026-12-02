import { describe, expect, it, vi } from "vitest";
import { iconCount } from "../src/fx/count";
import { MAX_QUEUED_FLOWS, queueFlow, subscribeFlows, takeFlows } from "../src/fx/flows";
import { soundOn, setSoundOn } from "../src/fx/sound";
import { arcPath } from "../src/components/map/geometry";
import { CATEGORIES, DEFAULT_GOALS, habitDone, petMood } from "../src/game/rules";
import { seasonFor } from "../src/game/solarTerms";

describe("game feel helpers (V6)", () => {
  it("flies a few icons for small rewards and never a flood", () => {
    expect(iconCount(0)).toBe(0);
    expect(iconCount(-5)).toBe(0);
    expect(iconCount(Number.NaN)).toBe(0);
    expect(iconCount(1)).toBe(3);
    expect(iconCount(15)).toBe(5);
    expect(iconCount(500)).toBe(12);
  });

  it("queues reward wisps for the map, notifies, and hands each out once", () => {
    takeFlows();
    const seen = vi.fn();
    const unsub = subscribeFlows(seen);
    queueFlow("well", "mine");
    queueFlow("kitchen", "array");
    expect(seen).toHaveBeenCalledTimes(2);
    const got = takeFlows();
    expect(got.map((f) => `${f.from}>${f.to}`)).toEqual(["well>mine", "kitchen>array"]);
    expect(new Set(got.map((f) => f.id)).size).toBe(2);
    expect(takeFlows()).toEqual([]);
    unsub();
    queueFlow("well", "mine");
    expect(seen).toHaveBeenCalledTimes(2);
    takeFlows();
  });

  it("keeps only the latest few wisps waiting", () => {
    for (let i = 0; i < MAX_QUEUED_FLOWS + 4; i++) queueFlow("martial", "mine");
    expect(takeFlows()).toHaveLength(MAX_QUEUED_FLOWS);
  });

  it("counts a habit as done by the same rule everywhere (once vs. goal)", () => {
    expect(habitDone("diet", 1, 1)).toBe(true);
    expect(habitDone("diet", 0, 1)).toBe(false);
    expect(habitDone("sleep", 5, 8)).toBe(true); // once-a-day: any logged sleep counts
    expect(habitDone("water", 1999, 2000)).toBe(false);
    expect(habitDone("water", 2000, 2000)).toBe(true);
    const all = Object.fromEntries(CATEGORIES.map((c) => [c, { value: DEFAULT_GOALS[c], creditedBase: 0 }]));
    expect(petMood(all as never, DEFAULT_GOALS, false)).toBe("rest");
    expect(petMood({}, DEFAULT_GOALS, false)).toBe("welcome");
  });

  it("finds the season from the four 'start of' solar terms", () => {
    expect(seasonFor("2026-02-03")).toBe("winter");
    expect(seasonFor("2026-02-04")).toBe("spring");
    expect(seasonFor("2026-05-04")).toBe("spring");
    expect(seasonFor("2026-05-05")).toBe("summer");
    expect(seasonFor("2026-08-07")).toBe("autumn");
    expect(seasonFor("2026-11-06")).toBe("autumn");
    expect(seasonFor("2026-11-07")).toBe("winter");
    expect(seasonFor("2026-12-31")).toBe("winter");
    expect(seasonFor("2027-01-01")).toBe("winter");
  });

  it("draws wisp arcs that start and end at the places and bow upward", () => {
    const { d, peak } = arcPath([100, 500], [900, 500]);
    expect(d.startsWith("M100.0,500.0 Q")).toBe(true);
    expect(d.endsWith("900.0,500.0")).toBe(true);
    expect(peak[0]).toBeCloseTo(500);
    expect(peak[1]).toBeLessThan(500);
  });

  it("keeps sound off unless the player turns it on", () => {
    expect(soundOn()).toBe(false); // no localStorage in tests → off, no crash
    setSoundOn(true); // no storage → silently ignored
    expect(soundOn()).toBe(false);
  });
});
