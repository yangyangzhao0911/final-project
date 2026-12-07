import { describe, expect, it } from "vitest";
import { BACKUP_FORMAT, BACKUP_MAX_BYTES, parseBackup, parseBackupText } from "../src/game/backup";

/** A minimal valid backup, shaped like exportMyData(). */
function sample(): Record<string, unknown> {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: "2026-12-07T15:00:00.000Z",
    profile: {
      id: "u1",
      username: "alice",
      createdAt: Date.UTC(2026, 10, 30),
      balances: { stone: 120, qi: 80, wen: 30 },
      buildings: { hall: { level: 2, pendingScaled: 0 }, mine: { level: 3, pendingScaled: 250 }, array: { level: 1, pendingScaled: 0 } },
      decorations: [{ id: "x", itemId: "bamboo", slot: 1 }, { id: "y", itemId: "peach", slot: null }],
      sectName: "Azure Cloud Sect",
      foxName: "Mochi",
      companion: "rabbit",
      achievements: { "first-step": "2026-11-30", "not-a-seal": "2026-11-30" },
      title: "first-step",
      wardrobe: { owned: ["scarf"], worn: ["scarf", "lantern"] },
      affection: 3,
    },
    goals: [],
    dailyRecords: { "2026-11-30": { water: { value: 2000, creditedBase: 20, updatedAt: 1 }, study: { value: 60, creditedBase: 30, updatedAt: 1 } } },
    dailyScores: { "2026-11-30": { wellness: 999, study: 999 } },
    ledger: [{ type: "record:water", resource: "stone", amountScaled: 2000, requestId: "r1", at: 1 }, { type: "<script>", amountScaled: 1, at: 1 }],
    friendRequests: [{ id: "f", senderId: "u1", receiverId: "u2", status: "accepted" }],
  };
}

describe("backup check (F7)", () => {
  it("accepts a good backup and summarises it", () => {
    const r = parseBackup(sample());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.summary).toMatchObject({ username: "alice", sectName: "Azure Cloud Sect", companion: "rabbit", levels: { hall: 2, mine: 3, array: 1 }, loggedDays: 1, seals: 1 });
    expect(r.backup.scores["2026-11-30"]).toEqual({ wellness: 10, study: 10 }); // recomputed, not the file's 999
    expect(r.backup.sect.achievements).toEqual({ "first-step": "2026-11-30" }); // unknown seal dropped
    expect(r.backup.sect.wardrobe).toEqual({ owned: ["scarf"], worn: ["scarf"] }); // can't wear what you don't own
    expect(r.backup.ledger.map((l) => l.type)).toEqual(["record:water"]); // odd rows dropped
  });

  it("accepts exports made before the format marker existed", () => {
    const s = sample();
    delete s.format;
    delete s.version;
    expect(parseBackup(s).ok).toBe(true);
  });

  it("rejects files that aren't backups, newer versions, and damage", () => {
    expect(parseBackupText("not json").ok).toBe(false);
    expect(parseBackupText("x".repeat(BACKUP_MAX_BYTES + 1)).ok).toBe(false);
    expect(parseBackup({ hello: 1 }).ok).toBe(false);
    expect(parseBackup({ ...sample(), format: "something-else" }).ok).toBe(false);
    const newer = parseBackup({ ...sample(), version: 2 });
    expect(!newer.ok && newer.reason.en).toMatch(/newer version/);
    const bad = (patch: (p: Record<string, unknown>) => void) => {
      const s = sample();
      patch(s.profile as Record<string, unknown>);
      const r = parseBackup(s);
      return r.ok ? "ok" : r.reason.en;
    };
    expect(bad((p) => (p.balances = { stone: -5, qi: 0, wen: 0 }))).toMatch(/balances/);
    expect(bad((p) => ((p.buildings as Record<string, { level: number }>).mine.level = 4))).toMatch(/buildings/); // above hall + 1
    expect(bad((p) => (p.decorations = [{ itemId: "bamboo", slot: 1 }, { itemId: "peony", slot: 1 }]))).toMatch(/decorations/);
    expect(bad((p) => (p.decorations = [{ itemId: "rocket", slot: null }]))).toMatch(/decorations/);
    const s = sample();
    (s.dailyRecords as Record<string, unknown>)["2026-12-01"] = { water: { value: 99999 } };
    expect(parseBackup(s).ok).toBe(false);
  });
});
