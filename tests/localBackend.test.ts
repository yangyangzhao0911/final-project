import { beforeEach, describe, expect, it } from "vitest";
import { LocalBackend, type KV } from "../src/api/localBackend";
import { GameError } from "../src/api/backend";

class MemKV implements KV {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

// Monday 2026-11-30, 15:00 UTC = 10:00 in Detroit
let nowMs = Date.UTC(2026, 10, 30, 15, 0, 0);
const clock = () => nowMs;
let kv: MemKV;
let n = 0;
const rid = () => "req-" + ++n;

function client() {
  return new LocalBackend({ storage: kv, clock, memorySession: true });
}

async function newUser(name: string) {
  const b = client();
  await b.signUp(name, "secret1", "America/Detroit");
  return b;
}

async function expectCode(p: Promise<unknown>, code: string) {
  await expect(p).rejects.toSatisfy((e: unknown) => e instanceof GameError && e.code === code);
}

beforeEach(() => {
  kv = new MemKV();
  nowMs = Date.UTC(2026, 10, 30, 15, 0, 0);
});

describe("accounts", () => {
  it("isolates data between two users and persists across clients", async () => {
    const a = await newUser("alice");
    const b = await newUser("bob");
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 30 });
    expect((await a.getState()).balances.wen).toBe(15);
    expect((await b.getState()).balances.wen).toBe(0);

    const again = client();
    await again.signIn("ALICE", "secret1");
    expect((await again.getState()).balances.wen).toBe(15);
  });

  it("rejects duplicate usernames and wrong passwords", async () => {
    await newUser("alice");
    await expectCode(client().signUp("Alice", "secret1", "UTC"), "username_taken");
    await expectCode(client().signIn("alice", "nope!!"), "bad_credentials");
  });

  it("starts with 150 stone and 100 qi", async () => {
    const a = await newUser("alice");
    expect((await a.getState()).balances).toEqual({ stone: 150, qi: 100, wen: 0 });
  });
});

describe("daily records", () => {
  it("10 → 20 minutes pays only the delta; replaying a request pays nothing", async () => {
    const a = await newUser("alice");
    const r1 = await a.saveDailyRecord({ requestId: "x1", category: "exercise", mode: "add", amount: 10 });
    expect(r1.baseIncrement).toBe(10);
    const r2 = await a.saveDailyRecord({ requestId: "x2", category: "exercise", mode: "add", amount: 10 });
    expect(r2.baseIncrement).toBe(10);
    const replay = await a.saveDailyRecord({ requestId: "x2", category: "exercise", mode: "add", amount: 10 });
    expect(replay).toEqual(r2);
    const s = await a.getState();
    expect(s.records.exercise?.value).toBe(20);
    expect(s.buildings.mine.pendingScaled).toBe(2000);
  });

  it("diet and sleep reward once, regardless of amount", async () => {
    const a = await newUser("alice");
    await a.saveDailyRecord({ requestId: rid(), category: "sleep", mode: "set", amount: 7 });
    await a.saveDailyRecord({ requestId: rid(), category: "sleep", mode: "set", amount: 12 });
    await a.saveDailyRecord({ requestId: rid(), category: "diet", mode: "set", amount: 1 });
    await a.saveDailyRecord({ requestId: rid(), category: "diet", mode: "set", amount: 1 });
    expect((await a.getState()).buildings.array.pendingScaled).toBe((25 + 20) * 100);
  });

  it("lowering then raising a value does not re-pay", async () => {
    const a = await newUser("alice");
    await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "set", amount: 2000 });
    await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "set", amount: 0 });
    const r = await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "set", amount: 2000 });
    expect(r.baseIncrement).toBe(0);
  });

  it("stone/qi go to building storage, wen to the wallet; storage can't be spent until claimed", async () => {
    const a = await newUser("alice");
    for (const [category, amount] of [["exercise", 30], ["water", 2000], ["outdoor", 15], ["sleep", 8], ["diet", 1]] as const) {
      await a.saveDailyRecord({ requestId: rid(), category, mode: "set", amount });
    }
    let s = await a.getState();
    expect(s.balances).toEqual({ stone: 150, qi: 100, wen: 0 });
    expect(s.buildings.mine.pendingScaled).toBe(5000);
    expect(s.buildings.array.pendingScaled).toBe(6000);

    // Hall 1→2 costs 160 stone: not affordable until the mine is claimed.
    await expectCode(a.upgradeBuilding(rid(), "hall"), "insufficient");
    expect((await a.claimBuildingRewards(rid(), "mine")).claimed).toBe(50);
    await a.upgradeBuilding(rid(), "hall");
    s = await a.getState();
    expect(s.buildings.hall.level).toBe(2);
    expect(s.balances.stone).toBe(40);
  });

  it("goal changes take effect tomorrow", async () => {
    const a = await newUser("alice");
    const { effectiveDate } = await a.setGoals({ diet: 1, exercise: 60, outdoor: 15, sleep: 8, water: 2000, study: 60 });
    expect(effectiveDate).toBe("2026-12-01");
    let s = await a.getState();
    expect(s.goalsToday.exercise).toBe(30);
    expect(s.goalsNext?.exercise).toBe(60);
    nowMs += 86_400_000;
    s = await a.getState();
    expect(s.goalsToday.exercise).toBe(60);
    expect(s.records).toEqual({});
  });
});

describe("buildings", () => {
  it("upgrades only boost future rewards and keep fractional remainders", async () => {
    const a = await newUser("alice");
    await a.saveDailyRecord({ requestId: rid(), category: "exercise", mode: "add", amount: 10 }); // 10 base
    await a.upgradeBuilding(rid(), "mine"); // 100 stone, mine → Lv2 (+10%)
    let s = await a.getState();
    expect(s.buildings.mine.pendingScaled).toBe(1000); // not retroactive
    await a.saveDailyRecord({ requestId: rid(), category: "exercise", mode: "add", amount: 7 }); // +7 base → 7.7
    s = await a.getState();
    expect(s.buildings.mine.pendingScaled).toBe(1770);
    expect((await a.claimBuildingRewards(rid(), "mine")).claimed).toBe(17);
    s = await a.getState();
    expect(s.buildings.mine.pendingScaled).toBe(70);
  });

  it("concurrent claims from two tabs pay once", async () => {
    const a = await newUser("alice");
    await a.saveDailyRecord({ requestId: rid(), category: "exercise", mode: "add", amount: 30 });
    const tab2 = client();
    await tab2.signIn("alice", "secret1");
    const [c1, c2] = await Promise.all([a.claimBuildingRewards(rid(), "mine"), tab2.claimBuildingRewards(rid(), "mine")]);
    expect(c1.claimed + c2.claimed).toBe(30);
    expect((await a.getState()).balances.stone).toBe(180);
  });

  it("never goes negative on repeated upgrades", async () => {
    const a = await newUser("alice");
    const results = await Promise.allSettled([a.upgradeBuilding(rid(), "mine"), a.upgradeBuilding(rid(), "array")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const s = await a.getState();
    expect(s.balances.stone).toBeGreaterThanOrEqual(0);
    expect(s.balances.qi).toBeGreaterThanOrEqual(0);
  });
});

describe("garden", () => {
  it("buying costs wen; a slot holds one item; layout persists", async () => {
    const a = await newUser("alice");
    await expectCode(a.buyDecoration(rid(), "bamboo"), "insufficient");
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 60 }); // 30 wen
    const d1 = await a.buyDecoration(rid(), "bamboo");
    expect((await a.getState()).balances.wen).toBe(10);
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 0 });
    await a.placeDecoration(d1.id, 3);
    nowMs += 86_400_000;
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 60 });
    const d2 = await a.buyDecoration(rid(), "bamboo");
    await expectCode(a.placeDecoration(d2.id, 3), "slot_taken");
    await expectCode(a.placeDecoration(d2.id, 7), "slot_invalid");
    await a.placeDecoration(d2.id, 4);
    const s = await a.getState();
    expect(s.decorations.map((d) => d.slot).sort()).toEqual([3, 4]);
  });
});

describe("friends and leaderboard", () => {
  it("request → accept → weekly board shows points only", async () => {
    const a = await newUser("alice");
    const b = await newUser("bob");
    const bobId = b.currentUserId()!;
    await expectCode(a.sendFriendRequest(a.currentUserId()!), "self_request");
    await a.sendFriendRequest(bobId);
    await expectCode(a.sendFriendRequest(bobId), "already_requested");
    await expectCode(b.sendFriendRequest(a.currentUserId()!), "incoming_exists");

    await expectCode(a.getPublicSect(bobId), "not_friends");
    const { requests } = await b.listFriends();
    await b.respondFriendRequest(requests[0].id, true);

    await b.saveDailyRecord({ requestId: rid(), category: "water", mode: "set", amount: 1000 });
    await b.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 30 });
    const board = await a.getFriendLeaderboard();
    expect(board.weekStart).toBe("2026-11-30");
    const bobRow = board.rows.find((r) => r.userId === bobId)!;
    expect(bobRow).toMatchObject({ wellness: 5, study: 5 });
    const json = JSON.stringify(board);
    expect(json).not.toMatch(/1000|water|sleep|exercise|diet/);

    expect((await a.getPublicSect(bobId)).username).toBe("bob");
    await a.sendBlessing(bobId);
    await expectCode(a.sendBlessing(bobId), "already_blessed");
    expect((await b.getState()).blessingsToday).toBe(1);
  });

  it("deleting an account removes its data and friendships", async () => {
    const a = await newUser("alice");
    const b = await newUser("bob");
    await a.sendFriendRequest(b.currentUserId()!);
    await b.respondFriendRequest((await b.listFriends()).requests[0].id, true);
    await expectCode(b.deleteAccount("wrong!!"), "bad_credentials");
    await b.deleteAccount("secret1");
    expect((await a.listFriends()).friends).toHaveLength(0);
    expect(await a.searchUsers("bob")).toHaveLength(0);
  });
});

describe("first run (V3)", () => {
  const goals = { diet: 1, exercise: 40, outdoor: 20, sleep: 8, water: 2500, study: 45 };

  it("new accounts start unfounded; founding names the sect/fox and sets goals for today", async () => {
    const a = await newUser("alice");
    let s = await a.getState();
    expect(s.onboarding).toEqual({ founded: false, tutorialStep: 0, giftClaimed: false });
    expect(s.dawnBellDue).toBe(false);
    await expectCode(a.completeFounding({ sectName: "   ", companion: "fox", companionName: "Mochi", goals }), "name_invalid");
    await expectCode(a.completeFounding({ sectName: "x".repeat(25), companion: "fox", companionName: "Mochi", goals }), "name_invalid");
    await a.completeFounding({ sectName: "  Azure   Cloud Sect ", companion: "fox", companionName: "Mochi", goals });
    s = await a.getState();
    expect(s.sectName).toBe("Azure Cloud Sect");
    expect(s.companionName).toBe("Mochi");
    expect(s.companion).toBe("fox");
    expect(s.onboarding).toMatchObject({ founded: true, tutorialStep: 1 });
    expect(s.goalsToday.exercise).toBe(40); // first goals apply today
    expect(s.goalsNext).toBeNull();
    expect(s.dawnBellDue).toBe(false);
  });

  it("founding stores the chosen companion and rejects unknown ones", async () => {
    const a = await newUser("alice");
    await expectCode(a.completeFounding({ sectName: "Sect", companion: "dragon" as never, companionName: "Smaug", goals }), "invalid_input");
    await a.completeFounding({ sectName: "Sect", companion: "rabbit", companionName: "Moonbeam", goals });
    const s = await a.getState();
    expect(s.companion).toBe("rabbit");
    expect(s.companionName).toBe("Moonbeam");
  });

  it("founding only happens once", async () => {
    const a = await newUser("alice");
    await a.completeFounding({ sectName: "First", companion: "fox", companionName: "Mochi", goals });
    await a.completeFounding({ sectName: "Second", companion: "fox", companionName: "Ember", goals: { ...goals, exercise: 90 } });
    const s = await a.getState();
    expect(s.sectName).toBe("First");
    expect(s.goalsToday.exercise).toBe(40);
  });

  it("the tutorial only moves forward; the gift is granted once and finishes it", async () => {
    const a = await newUser("alice");
    await a.completeFounding({ sectName: "Sect", companion: "fox", companionName: "Mochi", goals });
    await a.advanceTutorial(3);
    await a.advanceTutorial(2);
    expect((await a.getState()).onboarding.tutorialStep).toBe(3);
    await expectCode(a.advanceTutorial(99), "invalid_input");
    expect(await a.claimWelcomeGift("gift-1")).toEqual({ wen: 30 });
    expect(await a.claimWelcomeGift("gift-1")).toEqual({ wen: 30 }); // replay returns the stored result…
    expect(await a.claimWelcomeGift("gift-2")).toEqual({ wen: 0 }); // …and a new request gets nothing
    const s = await a.getState();
    expect(s.balances.wen).toBe(30);
    expect(s.onboarding).toEqual({ founded: true, tutorialStep: 6, giftClaimed: true });
  });

  it("the Dawn Bell is due on a new day after the tutorial, and clears when rung", async () => {
    const a = await newUser("alice");
    await a.completeFounding({ sectName: "Sect", companion: "fox", companionName: "Mochi", goals });
    await a.claimWelcomeGift(rid());
    expect((await a.getState()).dawnBellDue).toBe(false); // founding day
    nowMs += 86_400_000;
    expect((await a.getState()).dawnBellDue).toBe(true);
    await a.ringDawnBell();
    expect((await a.getState()).dawnBellDue).toBe(false);
  });

  it("reports yesterday's score and blessings, and days since the last log", async () => {
    const a = await newUser("alice");
    const b = await newUser("bob");
    await a.completeFounding({ sectName: "Sect", companion: "fox", companionName: "Mochi", goals });
    expect((await a.getState()).daysSinceLastLog).toBeNull();
    await a.sendFriendRequest(b.currentUserId()!);
    await b.respondFriendRequest((await b.listFriends()).requests[0].id, true);
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 45 });
    await b.sendBlessing(a.currentUserId()!);
    nowMs += 86_400_000;
    let s = await a.getState();
    expect(s.yesterdayScore).toEqual({ wellness: 0, study: 10 });
    expect(s.blessingsYesterday).toBe(1);
    expect(s.daysSinceLastLog).toBe(1);
    nowMs += 3 * 86_400_000;
    s = await a.getState();
    expect(s.daysSinceLastLog).toBe(4);
  });

  it("accounts saved before V3 count as founded and finished", async () => {
    const a = await newUser("alice");
    const db = JSON.parse(kv.getItem("immortal-life.db.v1")!);
    for (const u of Object.values(db.users) as Record<string, unknown>[]) {
      delete u.onboarding;
      delete u.sectName;
      delete u.foxName;
      delete u.lastDawnBell;
    }
    kv.setItem("immortal-life.db.v1", JSON.stringify(db));
    const s = await a.getState();
    expect(s.onboarding).toEqual({ founded: true, tutorialStep: 6, giftClaimed: true });
    expect(s.sectName).toBe("alice's Sect");
    expect(s.companion).toBe("fox"); // existing players keep the fox
    expect(s.dawnBellDue).toBe(true);
  });

  it("friends see the sect name", async () => {
    const a = await newUser("alice");
    const b = await newUser("bob");
    await b.completeFounding({ sectName: "Peach Spring Sect", companion: "fox", companionName: "Ember", goals });
    await a.sendFriendRequest(b.currentUserId()!);
    await b.respondFriendRequest((await b.listFriends()).requests[0].id, true);
    const pub = await a.getPublicSect(b.currentUserId()!);
    expect(pub.sectName).toBe("Peach Spring Sect");
    expect(pub.companionName).toBe("Ember");
  });
});

describe("Seclusion Timer (F1)", () => {
  const MIN = 60_000;

  it("logs a finished session as ordinary study, once, and counts it", async () => {
    const a = await newUser("monk");
    const s = await a.startSeclusion(25);
    expect(s.minutes).toBe(25);
    expect((await a.getState()).seclusion).toEqual({ startedAt: s.startedAt, minutes: 25 });
    nowMs += 26 * MIN; // a little late: still worth exactly the planned 25
    const id = rid();
    const r = await a.finishSeclusion(id);
    expect(r).toMatchObject({ minutes: 25, complete: true });
    expect(r.record?.category).toBe("study");
    const st = await a.getState();
    expect(st.records.study?.value).toBe(25);
    expect(st.seclusion).toBeNull();
    expect(st.seclusionDone).toBe(1);
    // same rewards as logging 25 minutes by hand (goal 60 → 30 × 25/60 = 12)
    expect(st.balances.wen).toBe(12);
    // replaying the same request changes nothing
    expect(await a.finishSeclusion(id)).toEqual(r);
    expect((await a.getState()).records.study?.value).toBe(25);
  });

  it("stopping early logs whole minutes from 5 up, and nothing below that", async () => {
    const a = await newUser("novice");
    await a.startSeclusion(50);
    nowMs += 18.7 * MIN;
    expect(await a.finishSeclusion(rid())).toMatchObject({ minutes: 18, complete: false });
    expect((await a.getState()).records.study?.value).toBe(18);
    expect((await a.getState()).seclusionDone).toBe(0);

    await a.startSeclusion(15);
    nowMs += 4.9 * MIN;
    expect(await a.finishSeclusion(rid())).toEqual({ minutes: 0, complete: false, record: null });
    expect((await a.getState()).records.study?.value).toBe(18);
  });

  it("allows one session at a time, only 15/25/50 minutes, and cancel logs nothing", async () => {
    const a = await newUser("focus");
    await expectCode(a.startSeclusion(40), "invalid_input");
    await a.startSeclusion(15);
    await expectCode(a.startSeclusion(25), "seclusion_active");
    nowMs += 20 * MIN;
    await a.cancelSeclusion();
    const st = await a.getState();
    expect(st.seclusion).toBeNull();
    expect(st.records.study).toBeUndefined();
    await expectCode(a.finishSeclusion(rid()), "not_found");
  });

  it("survives a reload: another client sees the running session", async () => {
    await newUser("steady");
    const a = client();
    await a.signIn("steady", "secret1");
    await a.startSeclusion(25);
    const b = client();
    await b.signIn("steady", "secret1");
    expect((await b.getState()).seclusion?.minutes).toBe(25);
  });
});

describe("Book of Fate (F2)", () => {
  const DAY = 86_400_000;
  const seal = async (b: Awaited<ReturnType<typeof newUser>>, id: string) => (await b.getState()).achievements.find((a) => a.id === id)!;

  it("earns seals from actions and keeps the date they were earned", async () => {
    const a = await newUser("seeker");
    expect((await seal(a, "first-step")).earnedOn).toBeNull();
    await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "add", amount: 2000 });
    const today = (await a.getState()).today;
    expect(await seal(a, "first-step")).toMatchObject({ progress: 1, earnedOn: today });
    expect((await seal(a, "hydrated")).progress).toBe(1);
    await a.claimBuildingRewards(rid(), "mine");
    expect((await seal(a, "stone-gatherer")).earnedOn).toBe(today);
    await a.upgradeBuilding(rid(), "mine");
    expect((await seal(a, "builder")).earnedOn).toBe(today);
    nowMs += 3 * DAY;
    expect((await seal(a, "first-step")).earnedOn).toBe(today); // still the original day
  });

  it("counts days, never amounts (C5)", async () => {
    const a = await newUser("scholar");
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 600 });
    expect((await seal(a, "bookworm")).progress).toBe(1);
    for (let i = 0; i < 9; i++) {
      nowMs += DAY;
      await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 15 });
    }
    expect((await seal(a, "bookworm")).earnedOn).not.toBeNull();
    expect((await seal(a, "sunseeker")).progress).toBe(0);
  });

  it("Full Day needs all six habits on one day; Seven Seals needs every day of a week", async () => {
    const a = await newUser("devoted"); // Monday 2026-11-30
    for (const c of ["diet", "exercise", "outdoor", "sleep", "water"] as const) {
      await a.saveDailyRecord({ requestId: rid(), category: c, mode: "set", amount: c === "diet" ? 1 : 10 });
    }
    expect((await seal(a, "full-day")).earnedOn).toBeNull();
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 15 });
    expect((await seal(a, "full-day")).earnedOn).not.toBeNull();
    for (let i = 1; i < 7; i++) {
      nowMs += DAY;
      await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "add", amount: 250 });
    }
    expect((await seal(a, "seven-seals")).progress).toBe(7);
    expect((await seal(a, "seven-seals")).earnedOn).not.toBeNull();
  });

  it("titles: only earned seals, shown to friends on the stele and on visits", async () => {
    const a = await newUser("titled");
    const b = await newUser("friendo");
    await expectCode(a.setTitle("first-step"), "invalid_input");
    await a.saveDailyRecord({ requestId: rid(), category: "sleep", mode: "set", amount: 8 });
    await a.setTitle("first-step");
    await expectCode(a.setTitle("immortal-sect"), "invalid_input");
    expect((await a.getState()).title).toBe("first-step");
    await a.sendFriendRequest(b.currentUserId()!);
    const req = (await b.listFriends()).requests[0];
    await b.respondFriendRequest(req.id, true);
    const row = (await b.getFriendLeaderboard()).rows.find((r) => r.username === "titled")!;
    expect(row.title).toBe("first-step");
    expect((await b.getPublicSect(a.currentUserId()!)).title).toBe("first-step");
    await a.setTitle(null);
    expect((await a.getState()).title).toBeNull();
  });

  it("older saves without the new fields still load (no DB version bump)", async () => {
    const a = await newUser("legacy2");
    const raw = JSON.parse(kv.getItem("immortal-life.db.v1")!);
    for (const u of Object.values(raw.users) as Record<string, unknown>[]) {
      delete u.achievements;
      delete u.title;
      delete u.seclusion;
      delete u.seclusionDone;
    }
    kv.setItem("immortal-life.db.v1", JSON.stringify(raw));
    const s = await a.getState();
    expect(s.achievements).toHaveLength(16);
    expect(s.title).toBeNull();
    expect(s.seclusion).toBeNull();
  });
});

describe("cheat mode (demo)", () => {
  it("sets levels for free, logs it, and counts level-based seals", async () => {
    const a = await newUser("cheater");
    const before = (await a.getState()).balances;
    await a.demo!.setBuildingLevels({ hall: 4, mine: 4, array: 4 });
    const s = await a.getState();
    expect([s.buildings.hall.level, s.buildings.mine.level, s.buildings.array.level]).toEqual([4, 4, 4]);
    expect(s.balances).toEqual(before); // free
    expect(s.achievements.find((x) => x.id === "immortal-sect")?.earnedOn).not.toBeNull();
    const ledger = ((await a.exportMyData()) as { ledger: { type: string }[] }).ledger.map((l) => l.type);
    expect(ledger).toEqual(expect.arrayContaining(["cheat:hall", "cheat:mine", "cheat:array"]));
  });

  it("rejects levels the normal rules could never reach", async () => {
    const a = await newUser("rulebound");
    await expectCode(a.demo!.setBuildingLevels({ hall: 1, mine: 4, array: 1 }), "invalid_input");
    await expectCode(a.demo!.setBuildingLevels({ hall: 5, mine: 1, array: 1 }), "invalid_input");
    expect((await a.getState()).buildings.hall.level).toBe(1);
  });
});

describe("Sect Missions (F3)", () => {
  const DAY = 86_400_000;

  /** A full week of everything: every pool mission ends up complete, whichever three were picked. */
  async function busyWeek(a: Awaited<ReturnType<typeof newUser>>) {
    for (let d = 0; d < 5; d++) {
      for (const c of ["diet", "exercise", "outdoor", "sleep", "water", "study"] as const) {
        await a.saveDailyRecord({ requestId: rid(), category: c, mode: "set", amount: c === "diet" ? 1 : c === "sleep" ? 8 : 30 });
      }
      if (d < 2) await a.claimBuildingRewards(rid(), "mine");
      if (d === 2) await a.buyDecoration(rid(), "bamboo");
      if (d === 3) {
        await a.startSeclusion(15);
        nowMs += 16 * 60_000;
        await a.finishSeclusion(rid());
      }
      nowMs += DAY;
    }
    nowMs -= DAY; // stay inside the week (Friday)
  }

  it("shows three missions with progress; a finished one pays +10 Scholar's Heart once", async () => {
    const a = await newUser("missionary"); // Monday 2026-11-30
    const first = (await a.getState()).missions;
    expect(first.weekStart).toBe("2026-11-30");
    expect(first.items).toHaveLength(3);
    expect(first.earnedWen).toBe(0);
    await expectCode(a.claimMission(rid(), first.items[0].id), "mission_not_ready");
    await expectCode(a.claimMission(rid(), "not-a-mission"), "not_found");

    await busyWeek(a);
    const m = (await a.getState()).missions;
    expect(m.items.every((i) => i.progress === i.target)).toBe(true);
    const before = (await a.getState()).balances.wen;
    for (const i of m.items) expect(await a.claimMission(rid(), i.id)).toEqual({ wen: 10 });
    const after = await a.getState();
    expect(after.balances.wen).toBe(before + 30);
    expect(after.missions.earnedWen).toBe(30);
    expect(after.missions.items.every((i) => i.claimed)).toBe(true);
    await expectCode(a.claimMission(rid(), m.items[0].id), "mission_claimed");
  });

  it("starts fresh on Monday with no penalty for unfinished missions", async () => {
    const a = await newUser("nextweek");
    await busyWeek(a);
    const last = (await a.getState()).missions;
    await a.claimMission(rid(), last.items[0].id);
    nowMs += 3 * DAY; // the next Monday
    const fresh = (await a.getState()).missions;
    expect(fresh.weekStart).toBe("2026-12-07");
    expect(fresh.earnedWen).toBe(0);
    expect(fresh.items.every((i) => !i.claimed && i.progress === 0)).toBe(true);
  });
});

describe("Sect Chronicle (F6)", () => {
  it("records founding, first log, upgrades with their level, seals and friends", async () => {
    const a = await newUser("historian");
    const b = await newUser("pal");
    await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "add", amount: 2000 });
    await a.claimBuildingRewards(rid(), "mine");
    await a.upgradeBuilding(rid(), "mine");
    await b.sendFriendRequest(a.currentUserId()!);
    const req = (await a.listFriends()).requests[0];
    await a.respondFriendRequest(req.id, true);
    const kinds = (await a.getChronicle()).map((e) => e.kind + ("level" in e ? e.level : "") + ("name" in e ? e.name : ""));
    expect(kinds[0]).toBe("founded");
    expect(kinds).toEqual(expect.arrayContaining(["firstLog", "level2", "seal", "friendpal"]));
    const ledger = ((await a.exportMyData()) as { ledger: { type: string; amountScaled: number }[] }).ledger;
    expect(ledger.find((l) => l.type === "level:mine")?.amountScaled).toBe(2);
  });
});

describe("companion growth (F4)", () => {
  it("buys a wardrobe item once, wears it, takes it off, and friends see it", async () => {
    const a = await newUser("dresser");
    const b = await newUser("visitor");
    await expectCode(a.buyWardrobe(rid(), "scarf"), "insufficient");
    await expectCode(a.buyWardrobe(rid(), "crown"), "not_found");
    for (let d = 0; d < 3; d++) {
      await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 60 });
      nowMs += 86_400_000;
    }
    expect((await a.getState()).balances.wen).toBe(90);
    await a.buyWardrobe(rid(), "scarf");
    let s = await a.getState();
    expect(s.balances.wen).toBe(50);
    expect(s.wardrobe).toEqual({ owned: ["scarf"], worn: ["scarf"] });
    await expectCode(a.buyWardrobe(rid(), "scarf"), "already_owned");
    await expectCode(a.setWorn("lantern", true), "not_found");
    await a.setWorn("scarf", false);
    expect((await a.getState()).wardrobe.worn).toEqual([]);
    await a.setWorn("scarf", true);

    await a.sendFriendRequest(b.currentUserId()!);
    await b.respondFriendRequest((await b.listFriends()).requests[0].id, true);
    expect((await b.getPublicSect(a.currentUserId()!)).worn).toEqual(["scarf"]);
    expect((await a.getChronicle()).some((e) => e.kind === "wardrobe")).toBe(true);
  });

  it("counts pets, and renames the companion within the name rules", async () => {
    const a = await newUser("petter");
    expect((await a.petCompanion()).affection).toBe(1);
    await a.petCompanion();
    expect((await a.getState()).affection).toBe(2);
    await a.renameCompanion("  Little   Cloud ");
    expect((await a.getState()).companionName).toBe("Little Cloud");
    await expectCode(a.renameCompanion("   "), "name_invalid");
    await expectCode(a.renameCompanion("x".repeat(25)), "name_invalid");
  });
});

describe("cheat mode: companion form", () => {
  it("jumps to any form, keeps adding real points on top, and can go back to real progress", async () => {
    const a = await newUser("shapeshifter");
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 60 }); // 10 real points
    await a.demo!.setCompanionForm(3);
    let s = await a.getState();
    expect(s.realm).toBe("golden_core");
    expect(s.lifetimePoints).toBe(1000);
    expect(s.realmCheated).toBe(true);
    expect(s.achievements.find((x) => x.id === "golden-core")?.earnedOn).not.toBeNull();
    nowMs += 86_400_000;
    await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "add", amount: 2000 }); // +10
    expect((await a.getState()).lifetimePoints).toBe(1010);

    await a.demo!.setCompanionForm(1);
    expect((await a.getState()).realm).toBe("qi_refining");
    await a.demo!.setCompanionForm(null);
    s = await a.getState();
    expect(s.lifetimePoints).toBe(20); // real points only
    expect(s.realmCheated).toBe(false);
    await expectCode(a.demo!.setCompanionForm(6), "invalid_input");
    const realm = (await a.getChronicle()).filter((e) => e.kind === "realm");
    expect(realm.map((e) => ("cheat" in e ? e.cheat : false))).toEqual([true, true]);
  });
});

describe("backup import (F7)", () => {
  it("moves a sect to another browser: export, sign up there, import", async () => {
    const a = await newUser("traveler");
    const friend = await newUser("buddy");
    await a.saveDailyRecord({ requestId: rid(), category: "water", mode: "add", amount: 2000 });
    await a.saveDailyRecord({ requestId: rid(), category: "study", mode: "add", amount: 60 });
    await a.claimBuildingRewards(rid(), "mine");
    await a.upgradeBuilding(rid(), "mine");
    await a.sendFriendRequest(friend.currentUserId()!);
    const file = JSON.parse(JSON.stringify(await a.exportMyData()));
    const before = await a.getState();

    // a different browser: its own storage
    kv = new MemKV();
    const b = await newUser("newdevice");
    await b.completeFounding({ sectName: "Other", companion: "turtle", companionName: "Pebble", goals: (await b.getState()).goalsToday });
    const id = rid();
    const summary = await b.importBackup(id, file);
    expect(summary).toMatchObject({ username: "traveler", sectName: before.sectName, loggedDays: 1 });
    const after = await b.getState();
    expect(after.user.username).toBe("newdevice"); // the login stays
    expect(after.sectName).toBe(before.sectName);
    expect(after.companion).toBe(before.companion);
    expect(after.balances).toEqual(before.balances);
    expect(after.buildings.mine.level).toBe(2);
    expect(after.lifetimePoints).toBe(before.lifetimePoints);
    expect(after.records).toEqual(before.records);
    expect(after.achievements.filter((x) => x.earnedOn).map((x) => x.id)).toEqual(before.achievements.filter((x) => x.earnedOn).map((x) => x.id));
    expect((await b.listFriends()).requests).toEqual([]); // friends stay in the old browser
    const chron = (await b.getChronicle()).map((e) => e.kind);
    expect(chron[0]).toBe("founded");
    expect(chron).toEqual(expect.arrayContaining(["level", "restored"]));
    // replaying the same request changes nothing; a broken file changes nothing
    expect(await b.importBackup(id, file)).toEqual(summary);
    await expectCode(b.importBackup(rid(), { profile: { username: "x" } }), "backup_invalid");
    expect((await b.getState()).sectName).toBe(before.sectName);
  });
});

describe("friend visits (F8)", () => {
  it("tells the visitor whether today's paper crane was sent, and counts cranes received", async () => {
    const a = await newUser("host");
    const b = await newUser("guest");
    await a.sendFriendRequest(b.currentUserId()!);
    await b.respondFriendRequest((await b.listFriends()).requests[0].id, true);
    let seen = await b.getPublicSect(a.currentUserId()!);
    expect(seen.blessedByMeToday).toBe(false);
    expect(seen.blessingsReceivedToday).toBe(0);
    await b.sendBlessing(a.currentUserId()!);
    seen = await b.getPublicSect(a.currentUserId()!);
    expect(seen.blessedByMeToday).toBe(true);
    expect(seen.blessingsReceivedToday).toBe(1);
    expect((await a.getState()).blessingsToday).toBe(1);
    nowMs += 86_400_000; // a new day: another crane may fly
    expect((await b.getPublicSect(a.currentUserId()!)).blessedByMeToday).toBe(false);
    const stranger = await newUser("stranger");
    await expectCode(stranger.getPublicSect(a.currentUserId()!), "not_friends");
  });
});
