/**
 * The Book of Fate (仙缘录, proposal-v2 §5.2): 16 collectible seals. Cosmetic
 * only — each one unlocks a title you can show friends. Every condition counts
 * days or actions, never bigger amounts (C5): nothing here rewards overdoing it.
 *
 * Pure data + progress from a small "facts" summary the backend computes.
 */
import type { Bi } from "../i18n";
import { DECORATION_CATALOG, MAX_LEVEL, REALMS, SLOT_COUNT } from "./rules";

export interface AchievementFacts {
  /** Days with at least one habit logged. */
  loggedDays: number;
  mineClaims: number;
  upgrades: number;
  /** Days with all six habits logged. */
  fullDays: number;
  /** Most days with a seal (any points) inside one Monday–Sunday week. */
  bestSealWeek: number;
  studyDays: number;
  outdoorDays: number;
  sleepDays: number;
  /** Days the water goal (that day's goal) was met. */
  waterGoalDays: number;
  placedDecorations: number;
  /** Different garden items owned. */
  ownedKinds: number;
  blessingsSent: number;
  friends: number;
  /** Index into REALMS (0 = Qi Refining). */
  realmIndex: number;
  hallLevel: number;
  seclusionDone: number;
}

export interface AchievementDef {
  id: string;
  name: Bi;
  /** How to earn it. */
  how: Bi;
  /** Two characters for the fallback cinnabar seal (until `achievements/<id>` art exists). */
  seal: string;
  target: number;
  value: (f: AchievementFacts) => number;
}

const GOLDEN_CORE = REALMS.findIndex((r) => r.id === "golden_core");

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-step", name: { en: "First Step", zh: "初入仙途" }, how: { en: "Log your first habit", zh: "第一次记录修行" }, seal: "初入", target: 1, value: (f) => f.loggedDays },
  { id: "stone-gatherer", name: { en: "Stone Gatherer", zh: "聚石" }, how: { en: "Claim from the Spirit Stone Mine", zh: "第一次从灵石矿领取" }, seal: "聚石", target: 1, value: (f) => f.mineClaims },
  { id: "builder", name: { en: "Builder", zh: "筑基" }, how: { en: "Upgrade a building", zh: "第一次升级建筑" }, seal: "筑基", target: 1, value: (f) => f.upgrades },
  { id: "full-day", name: { en: "Full Day", zh: "圆满一日" }, how: { en: "Log all six habits in one day", zh: "一天内记录全部六项" }, seal: "圆满", target: 1, value: (f) => f.fullDays },
  { id: "seven-seals", name: { en: "Seven Seals", zh: "七印" }, how: { en: "Earn a seal on all 7 days of one week", zh: "一周七天都盖上印" }, seal: "七印", target: 7, value: (f) => f.bestSealWeek },
  { id: "bookworm", name: { en: "Bookworm", zh: "书虫" }, how: { en: "Study on 10 different days", zh: "在 10 个不同的日子学习" }, seal: "书虫", target: 10, value: (f) => f.studyDays },
  { id: "sunseeker", name: { en: "Sunseeker", zh: "逐光" }, how: { en: "Spend time outdoors on 10 different days", zh: "在 10 个不同的日子到户外" }, seal: "逐光", target: 10, value: (f) => f.outdoorDays },
  { id: "well-rested", name: { en: "Well Rested", zh: "安眠" }, how: { en: "Log sleep on 14 different days", zh: "在 14 个不同的日子记录睡眠" }, seal: "安眠", target: 14, value: (f) => f.sleepDays },
  { id: "hydrated", name: { en: "Hydrated Immortal", zh: "饮泉" }, how: { en: "Meet your water goal on 10 days", zh: "10 天达成饮水目标" }, seal: "饮泉", target: 10, value: (f) => f.waterGoalDays },
  { id: "gardener", name: { en: "Gardener", zh: "园丁" }, how: { en: `Fill all ${SLOT_COUNT} garden spots`, zh: `布满全部 ${SLOT_COUNT} 个花木位` }, seal: "园丁", target: SLOT_COUNT, value: (f) => f.placedDecorations },
  { id: "collector", name: { en: "Collector", zh: "藏家" }, how: { en: "Own every kind of garden plant", zh: "集齐所有花木" }, seal: "藏家", target: DECORATION_CATALOG.length, value: (f) => f.ownedKinds },
  { id: "kind-heart", name: { en: "Kind Heart", zh: "善缘" }, how: { en: "Send 10 blessings to friends", zh: "向仙友送出 10 次祝福" }, seal: "善缘", target: 10, value: (f) => f.blessingsSent },
  { id: "fellow-travelers", name: { en: "Fellow Travelers", zh: "同道" }, how: { en: "Have 3 friends", zh: "结识 3 位仙友" }, seal: "同道", target: 3, value: (f) => f.friends },
  { id: "golden-core", name: { en: "Golden Core", zh: "金丹" }, how: { en: "Reach the Golden Core realm", zh: "修为达到金丹期" }, seal: "金丹", target: 1, value: (f) => (f.realmIndex >= GOLDEN_CORE ? 1 : 0) },
  { id: "immortal-sect", name: { en: "Immortal Sect", zh: "仙门" }, how: { en: `Raise the Sect Hall to Lv.${MAX_LEVEL}`, zh: `宗门大殿升至 ${MAX_LEVEL} 级` }, seal: "仙门", target: 1, value: (f) => (f.hallLevel >= MAX_LEVEL ? 1 : 0) },
  { id: "deep-focus", name: { en: "Deep Focus", zh: "入定" }, how: { en: "Finish 10 Seclusion sessions", zh: "完成 10 次闭关" }, seal: "入定", target: 10, value: (f) => f.seclusionDone },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a])) as Record<string, AchievementDef>;

/** Progress toward every seal, capped at its target. */
export function achievementProgress(f: AchievementFacts): Record<string, number> {
  return Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, Math.max(0, Math.min(a.target, Math.floor(a.value(f))))]));
}

/** Seals whose condition holds right now. */
export function earnedNow(f: AchievementFacts): string[] {
  const p = achievementProgress(f);
  return ACHIEVEMENTS.filter((a) => p[a.id] >= a.target).map((a) => a.id);
}
