/**
 * Sect Missions (宗门任务, proposal-v2 §5.3): three gentle missions each week,
 * picked from a pool. Like the Book of Fate they count DAYS and ACTIONS, never
 * amounts (C5), and nothing is lost if a week's missions go unfinished — a new
 * set simply arrives on Monday. Pure data + selection; the backend counts the facts.
 */
import type { Bi } from "../i18n";
import { MISSIONS_PER_WEEK } from "./rules";

/** This week's counts (Monday–today, the player's own timezone). */
export interface MissionFacts {
  studyDays: number;
  outdoorDays: number;
  waterDays: number;
  exerciseDays: number;
  sleepDays: number;
  mealDays: number;
  fullDays: number;
  plantsBought: number;
  seclusions: number;
  claims: number;
}

export interface MissionDef {
  id: string;
  icon: string;
  name: Bi;
  how: Bi;
  target: number;
  value: (f: MissionFacts) => number;
}

export const MISSION_POOL: MissionDef[] = [
  { id: "scholar", icon: "📖", name: { en: "Scholar's Week", zh: "勤学之周" }, how: { en: "Read or study on 3 different days", zh: "在 3 个不同的日子学习或阅读" }, target: 3, value: (f) => f.studyDays },
  { id: "sunlight", icon: "🌤️", name: { en: "Chasing Sunlight", zh: "追光" }, how: { en: "Step outside on 2 different days", zh: "在 2 个不同的日子到户外" }, target: 2, value: (f) => f.outdoorDays },
  { id: "spring", icon: "💧", name: { en: "Spring Water", zh: "清泉" }, how: { en: "Log water on 4 different days", zh: "在 4 个不同的日子记录饮水" }, target: 4, value: (f) => f.waterDays },
  { id: "movement", icon: "🏃", name: { en: "Moving Mountains", zh: "移山" }, how: { en: "Move your body on 3 different days", zh: "在 3 个不同的日子运动" }, target: 3, value: (f) => f.exerciseDays },
  { id: "rest", icon: "🌙", name: { en: "Restful Nights", zh: "安眠" }, how: { en: "Log your sleep on 4 mornings", zh: "在 4 个早上记录睡眠" }, target: 4, value: (f) => f.sleepDays },
  { id: "meals", icon: "🍚", name: { en: "Warm Meals", zh: "暖食" }, how: { en: "Log a meal on 5 different days", zh: "在 5 个不同的日子记录饮食" }, target: 5, value: (f) => f.mealDays },
  { id: "complete", icon: "✦", name: { en: "A Complete Day", zh: "圆满一日" }, how: { en: "Log all six habits on one day", zh: "某一天记录全部六项" }, target: 1, value: (f) => f.fullDays },
  { id: "planting", icon: "🌱", name: { en: "Green Thumb", zh: "种花人" }, how: { en: "Buy a plant at the Spirit Garden", zh: "在灵植园买一株花木" }, target: 1, value: (f) => f.plantsBought },
  { id: "focus", icon: "🕯️", name: { en: "Quiet Focus", zh: "静修" }, how: { en: "Finish a Seclusion session", zh: "完成一次闭关" }, target: 1, value: (f) => f.seclusions },
  { id: "harvest", icon: "💎", name: { en: "Harvest Time", zh: "收获" }, how: { en: "Collect rewards from the Mine or Array twice", zh: "从灵石矿或聚灵阵领取两次" }, target: 2, value: (f) => f.claims },
];

export const MISSION_BY_ID = Object.fromEntries(MISSION_POOL.map((m) => [m.id, m])) as Record<string, MissionDef>;

/** Small stable hash (FNV-1a) so a player's missions stay the same all week. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** This week's three missions for a player: deterministic, distinct, different from week to week. */
export function missionsForWeek(userId: string, weekStart: string): string[] {
  let seed = hash(`${userId}|${weekStart}`);
  const ids = MISSION_POOL.map((m) => m.id);
  for (let i = ids.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) >>> 0;
    const j = seed % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, MISSIONS_PER_WEEK);
}

/** Progress toward one mission, capped at its target. */
export function missionProgress(id: string, f: MissionFacts): number {
  const m = MISSION_BY_ID[id];
  return m ? Math.max(0, Math.min(m.target, Math.floor(m.value(f)))) : 0;
}
