/**
 * Pure game rules — no I/O. Every number here comes from the handoff doc
 * (§3 rewards, §4 economy, §5 decorations/leaderboard) and is mirrored in
 * supabase/migrations/001_schema.sql so both backends agree.
 */
import type { Balances, BuildingType, Category, CompanionId, DailyScore, DayRecord, Goals, Resource } from "./types";

export const SCALE = 100; // internal centi-units for pending storage

export interface CategoryRule {
  resource: Resource;
  cap: number;
  kind: "ratio" | "once";
  destination: "mine" | "array" | "wallet";
  unit: string;
  quick: number[];
  defaultGoal: number;
  /** Upper bound for a single day's cumulative value (sanity limit, not a target). */
  maxValue: number;
}

export const CATEGORIES: Category[] = ["diet", "exercise", "outdoor", "sleep", "water", "study"];
export const WELLNESS: Category[] = ["diet", "exercise", "outdoor", "sleep", "water"];

export const CATEGORY_RULES: Record<Category, CategoryRule> = {
  diet: { resource: "qi", cap: 20, kind: "once", destination: "array", unit: "", quick: [1], defaultGoal: 1, maxValue: 1 },
  exercise: { resource: "stone", cap: 30, kind: "ratio", destination: "mine", unit: "min", quick: [5, 10, 30], defaultGoal: 30, maxValue: 600 },
  outdoor: { resource: "qi", cap: 15, kind: "ratio", destination: "array", unit: "min", quick: [5, 10, 15], defaultGoal: 15, maxValue: 600 },
  sleep: { resource: "qi", cap: 25, kind: "once", destination: "array", unit: "h", quick: [], defaultGoal: 8, maxValue: 16 },
  water: { resource: "stone", cap: 20, kind: "ratio", destination: "mine", unit: "mL", quick: [250, 500], defaultGoal: 2000, maxValue: 6000 },
  study: { resource: "wen", cap: 30, kind: "ratio", destination: "wallet", unit: "min", quick: [15, 30], defaultGoal: 60, maxValue: 960 },
};

/** Goals users may set: bounded so nobody is nudged toward extremes. */
export const GOAL_LIMITS: Record<Category, [number, number]> = {
  diet: [1, 1],
  exercise: [10, 120],
  outdoor: [5, 60],
  sleep: [6, 10],
  water: [1000, 3000],
  study: [15, 240],
};

export const DEFAULT_GOALS: Goals = Object.fromEntries(
  CATEGORIES.map((c) => [c, CATEGORY_RULES[c].defaultGoal]),
) as Goals;

export const START_BALANCES: Balances = { stone: 150, qi: 100, wen: 0 };

/** One-time Scholar's Heart gift at the end (or skip) of the tutorial — enough for a bamboo. */
export const WELCOME_GIFT_WEN = 30;
/** Tutorial steps 1–5; this value means finished. */
export const TUTORIAL_DONE = 6;
/** Sect and fox names: 1–24 characters after trimming, no control characters. */
export const NAME_MAX = 24;
export function cleanName(s: string): string | null {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  if (t.length < 1 || [...t].length > NAME_MAX || /[\u0000-\u001f\u007f<>]/.test(t)) return null;
  return t;
}
export const MAX_LEVEL = 4;

/** Bonus % on future rewards for mine / array at each level (index = level). */
export const LEVEL_BONUS_PCT = [0, 0, 10, 20, 30];

/** Cost to go from level L to L+1, keyed by current level. */
export const UPGRADE_COSTS: Record<BuildingType, Record<number, { stone: number; qi: number }>> = {
  hall: { 1: { stone: 160, qi: 80 }, 2: { stone: 350, qi: 200 }, 3: { stone: 550, qi: 350 } },
  mine: { 1: { stone: 100, qi: 0 }, 2: { stone: 220, qi: 80 }, 3: { stone: 400, qi: 180 } },
  array: { 1: { stone: 100, qi: 30 }, 2: { stone: 220, qi: 100 }, 3: { stone: 400, qi: 220 } },
};

export interface DecorationItem {
  id: string;
  cost: number;
}
export const DECORATION_CATALOG: DecorationItem[] = [
  { id: "bamboo", cost: 20 },
  { id: "peach", cost: 50 },
  { id: "peony", cost: 80 },
  { id: "spring", cost: 120 },
];
export const SLOT_COUNT = 6;

/** Cosmetic cultivation titles from lifetime practice points (idea beyond the doc; no gameplay effect). */
export const REALMS: { id: string; min: number }[] = [
  { id: "qi_refining", min: 0 },
  { id: "foundation", min: 300 },
  { id: "golden_core", min: 1000 },
  { id: "nascent_soul", min: 2500 },
  { id: "spirit_severing", min: 5000 },
];

export function realmFor(points: number): string {
  let r = REALMS[0].id;
  for (const realm of REALMS) if (points >= realm.min) r = realm.id;
  return r;
}

/** Spirit companions (chosen at founding). Existing players keep the fox. */
export const COMPANIONS: CompanionId[] = ["turtle", "fox", "horse", "rabbit"];
export const DEFAULT_COMPANION: CompanionId = "fox";
export function isCompanion(x: unknown): x is CompanionId {
  return typeof x === "string" && (COMPANIONS as string[]).includes(x);
}

/** A companion's form (1–5) follows the player's realm: Qi Refining = 1 … Spirit Severing = 5. */
export function companionStage(realm: string): number {
  return tailsFor(realm);
}

/** The fox grows one tail per realm reached (cosmetic, 1–5). */
export function tailsFor(realm: string): number {
  return Math.max(1, REALMS.findIndex((r) => r.id === realm) + 1);
}

export function clampGoal(category: Category, value: number): number {
  const [lo, hi] = GOAL_LIMITS[category];
  if (!Number.isFinite(value)) return CATEGORY_RULES[category].defaultGoal;
  return Math.min(hi, Math.max(lo, Math.round(value)));
}

/** base_reward = floor(cap × min(value / goal, 1)); "once" categories pay the full cap when recorded. */
export function baseReward(category: Category, value: number, goal: number): number {
  const rule = CATEGORY_RULES[category];
  if (value <= 0) return 0;
  if (rule.kind === "once") return rule.cap;
  const g = Math.max(1, goal);
  return Math.floor(rule.cap * Math.min(value / g, 1));
}

/** Only progress above the day's credited high-water mark pays out. */
export function rewardIncrement(prevCreditedBase: number, newBase: number): number {
  return Math.max(0, newBase - prevCreditedBase);
}

export function bonusPct(building: BuildingType, level: number): number {
  if (building === "hall") return 0;
  return LEVEL_BONUS_PCT[Math.min(Math.max(level, 1), MAX_LEVEL)];
}

/** Actual increment in centi-units: base × (1 + bonus). Integer math, no rounding drift. */
export function scaledGain(baseIncrement: number, bonus: number): number {
  return baseIncrement * (100 + bonus);
}

export function upgradeCost(building: BuildingType, level: number) {
  return level >= MAX_LEVEL ? null : UPGRADE_COSTS[building][level];
}

export type UpgradeBlock = "max_level" | "hall_cap" | "insufficient";

/** Other buildings may be at most hall level + 1. */
export function upgradeBlock(
  building: BuildingType,
  levels: Record<BuildingType, number>,
  balances: Balances,
): UpgradeBlock | null {
  const level = levels[building];
  const cost = upgradeCost(building, level);
  if (!cost) return "max_level";
  if (building !== "hall" && level + 1 > levels.hall + 1) return "hall_cap";
  if (balances.stone < cost.stone || balances.qi < cost.qi) return "insufficient";
  return null;
}

/** Leaderboard points: each wellness category ≤10 (≤50/day), study ≤10. Ratio of personal goal, never absolute amounts. */
export function categoryScore(category: Category, value: number, goal: number): number {
  if (value <= 0) return 0;
  if (CATEGORY_RULES[category].kind === "once") return 10;
  return Math.floor(10 * Math.min(value / Math.max(1, goal), 1));
}

export function dailyScore(records: Partial<Record<Category, DayRecord>>, goals: Goals): DailyScore {
  let wellness = 0;
  for (const c of WELLNESS) wellness += categoryScore(c, records[c]?.value ?? 0, goals[c]);
  const study = categoryScore("study", records.study?.value ?? 0, goals.study);
  return { wellness, study };
}

/** Sect development points: a snapshot of what the player has built. */
export function sectScore(levels: Record<BuildingType, number>, placedDecorations: number): number {
  return (levels.hall + levels.mine + levels.array - 3) * 20 + placedDecorations * 5;
}

/** A habit counts as done for the day: logged at all for once-a-day habits, goal reached for the others. */
export function habitDone(category: Category, value: number, goal: number): boolean {
  return CATEGORY_RULES[category].kind === "once" ? value > 0 : value >= goal;
}

export type PetMood = "welcome" | "reminder" | "celebrate" | "rest";

/** The fox never scolds: missing items are framed as gentle invitations. */
export function petMood(
  records: Partial<Record<Category, DayRecord>>,
  goals: Goals,
  justRecorded: boolean,
): PetMood {
  const logged = CATEGORIES.filter((c) => (records[c]?.value ?? 0) > 0);
  const complete = CATEGORIES.every((c) => habitDone(c, records[c]?.value ?? 0, goals[c]));
  if (complete) return "rest";
  if (justRecorded) return "celebrate";
  if (logged.length === 0) return "welcome";
  return "reminder";
}

// ---------------------------------------------------------------- Seclusion Timer (F1)

/** Session lengths offered at the Scripture Pavilion (minutes). */
export const SECLUSION_MINUTES = [15, 25, 50] as const;
/** Stopping early logs what you studied, but only from this many minutes. */
export const SECLUSION_MIN_LOG = 5;

export function isSeclusionLength(n: unknown): n is (typeof SECLUSION_MINUTES)[number] {
  return (SECLUSION_MINUTES as readonly unknown[]).includes(n);
}

/**
 * Minutes a session is worth after `elapsedMs`: whole minutes, never more than
 * planned. `complete` once the full time has passed. The minutes are logged as
 * ordinary study (same caps) — the timer is a helper, not a bonus.
 */
export function seclusionMinutes(elapsedMs: number, planned: number): { minutes: number; complete: boolean } {
  const e = Math.max(0, elapsedMs);
  const complete = e >= planned * 60_000;
  return { minutes: complete ? planned : Math.min(planned, Math.floor(e / 60_000)), complete };
}

/** Seal tier for a day's total points (wellness + study): 0 none, 1 Effort, 2 Progress, 3 Complete. */
export function sealTier(total: number): number {
  return total >= 60 ? 3 : total >= 30 ? 2 : total > 0 ? 1 : 0;
}

// ---------------------------------------------------------------- Cheat mode (demo)

/**
 * Cheat mode: set one building to `level` (1–MAX_LEVEL) and adjust the others so
 * the usual rule still holds — the Mine and Array are at most one level above the
 * Sect Hall. Raising the Mine raises the Hall if needed; lowering the Hall lowers them.
 */
export function cheatLevels(levels: Record<BuildingType, number>, building: BuildingType, level: number): Record<BuildingType, number> {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
  const out = { ...levels, [building]: l };
  if (building === "hall") {
    out.mine = Math.min(out.mine, l + 1);
    out.array = Math.min(out.array, l + 1);
  } else out.hall = Math.max(out.hall, l - 1);
  return out;
}

/** Levels the normal rules could reach (used to validate cheat-mode input). */
export function validLevels(l: Record<BuildingType, number>): boolean {
  const ok = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_LEVEL;
  return ok(l.hall) && ok(l.mine) && ok(l.array) && l.mine <= l.hall + 1 && l.array <= l.hall + 1;
}

// ---------------------------------------------------------------- Sect Missions (F3)

/** Three gentle missions a week, +10 Scholar's Heart each, at most +30 a week (proposal-v2 §5.3). */
export const MISSIONS_PER_WEEK = 3;
export const MISSION_REWARD_WEN = 10;
export const MISSION_WEEK_CAP_WEN = 30;

// ---------------------------------------------------------------- Companion growth (F4)

/** Wardrobe items, bought once with Scholar's Heart; purely cosmetic (proposal-v2 §5.4). */
export const WARDROBE: { id: "scarf" | "lantern" | "straw-hat"; cost: number }[] = [
  { id: "scarf", cost: 40 },
  { id: "lantern", cost: 60 },
  { id: "straw-hat", cost: 80 },
];
/** Petting is only a cute counter — never needed for anything. */
export const AFFECTION_MAX = 9999;
