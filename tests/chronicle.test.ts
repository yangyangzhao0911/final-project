import { describe, expect, it } from "vitest";
import { buildChronicle, chronicleText, type ChronicleEvent, type ChronicleInput } from "../src/game/chronicle";

const base: ChronicleInput = { createdDate: "2026-12-01", ledger: [], scores: {}, loggedDays: [], achievements: {}, friends: [] };
const row = (type: string, date: string, requestId: string, amount = 0) => ({ type, date, requestId, amount });
const brief = (es: ChronicleEvent[]) => es.map((e) => [e.kind, e.date, "building" in e ? `${e.building}${e.level}${e.cheat ? "!" : ""}` : "place" in e ? e.place : "count" in e ? e.count : "realm" in e ? e.realm : ""].join(" "));

describe("Sect Chronicle", () => {
  it("uses the right English articles", () => {
    const hall4 = chronicleText({ kind: "level", date: "d", building: "hall", level: 4, cheat: false }, { sect: "S", companion: "C" }).en;
    expect(hall4).toContain("now an Immortal Sect");
    expect(chronicleText({ kind: "level", date: "d", building: "hall", level: 2, cheat: false }, { sect: "S", companion: "C" }).en).toContain("now a Rising Sect");
    expect(chronicleText({ kind: "clouds", date: "d", place: "lotus" }, { sect: "S", companion: "C" }).en).toBe("The clouds parted over Lotus Lake.");
    expect(chronicleText({ kind: "clouds", date: "d", place: "treasure" }, { sect: "S", companion: "C" }).en).toBe("The clouds parted over the Treasure Pavilion.");
  });

  it("starts with the founding and the first logged day", () => {
    const c = buildChronicle({ ...base, loggedDays: ["2026-12-03", "2026-12-02"] });
    expect(brief(c)).toEqual(["founded 2026-12-01 ", "firstLog 2026-12-02 "]);
  });

  it("reads building levels from level rows, counts old upgrade rows, and marks cheat mode", () => {
    const ledger = [
      // an old save: two rows (stone + qi) for one upgrade, no level row
      row("upgrade:mine", "2026-12-02", "a", -100),
      row("upgrade:mine", "2026-12-02", "a", -50),
      // a new save: upgrade rows + the level row
      row("upgrade:hall", "2026-12-03", "b", -160),
      row("level:hall", "2026-12-03", "b", 2),
      row("cheat:hall", "2026-12-04", "cheat", 4),
      row("cheat:hall", "2026-12-05", "cheat", 1),
      row("cheat:hall", "2026-12-05", "cheat", 4),
    ];
    const c = brief(buildChronicle({ ...base, ledger }));
    expect(c).toEqual([
      "founded 2026-12-01 ",
      "level 2026-12-02 mine2",
      "level 2026-12-03 hall2",
      "clouds 2026-12-03 treasure",
      "level 2026-12-04 hall4!",
      "clouds 2026-12-04 lotus",
      "clouds 2026-12-04 summit",
      "level 2026-12-05 hall1!",
      "level 2026-12-05 hall4!", // the clouds only part once
    ]);
  });

  it("dates realms by when lifetime points crossed each threshold, and groups seclusions by day", () => {
    const scores = { "2026-12-01": { wellness: 50, study: 10 }, "2026-12-02": { wellness: 50, study: 10 }, "2026-12-03": { wellness: 50, study: 10 }, "2026-12-04": { wellness: 50, study: 10 }, "2026-12-05": { wellness: 50, study: 10 }, "2026-12-06": { wellness: 50, study: 10 } };
    const ledger = [row("seclusion:done", "2026-12-02", "s1"), row("seclusion:done", "2026-12-02", "s2"), row("seclusion:done", "2026-12-03", "s3")];
    const c = buildChronicle({ ...base, scores, ledger });
    const realms = c.filter((e) => e.kind === "realm");
    expect(realms.length).toBeGreaterThan(0);
    expect(realms[0]).toMatchObject({ realm: "foundation", stage: 2 });
    expect(c.filter((e) => e.kind === "seclusion").map((e) => (e as { count: number }).count)).toEqual([2, 1]);
  });

  it("writes every line in both languages, with no raw health numbers", () => {
    const events: ChronicleEvent[] = [
      { kind: "founded", date: "d" },
      { kind: "firstLog", date: "d" },
      { kind: "tutorial", date: "d" },
      { kind: "level", date: "d", building: "hall", level: 3, cheat: false },
      { kind: "level", date: "d", building: "mine", level: 2, cheat: true },
      { kind: "clouds", date: "d", place: "lotus" },
      { kind: "realm", date: "d", realm: "golden_core", stage: 3 },
      { kind: "seal", date: "d", id: "bookworm" },
      { kind: "plant", date: "d", itemId: "peach" },
      { kind: "friend", date: "d", name: "CraneChild" },
      { kind: "mission", date: "d", id: "spring" },
      { kind: "seclusion", date: "d", count: 2 },
    ];
    for (const e of events) {
      const t = chronicleText(e, { sect: "Azure Cloud Sect", companion: "Mochi" });
      expect(t.en.trim(), e.kind).not.toBe("");
      expect(t.zh.trim(), e.kind).not.toBe("");
      expect(/[一-鿿]/.test(t.en), `${e.kind}: Chinese in English`).toBe(false);
      expect(/\b\d+\s*(mL|min|h|hours|minutes)\b/i.test(t.en), `${e.kind}: health amount`).toBe(false);
    }
  });
});
