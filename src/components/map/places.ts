/**
 * What opens when you tap a place on the map (proposal-v2 §3.4): every place has
 * its own scene page at `#/place/<id>`. This table says which content it shows
 * and which painted background it uses (`scenes/*`, art-guide §9). Without the
 * painting, the page shows the map itself, zoomed onto the place.
 *
 * Plain data (no React) so tests can check it.
 */
import type { Category } from "../../game/types";
import type { Bi } from "../../i18n";
import { PLACES, PLACE_BY_ID, type PlaceId } from "./layout";

/** The content panel a place page shows. */
export type SceneKind =
  | "practice" // all six habits (Training Grounds)
  | "habit" // one habit (its own place)
  | "hall" // sect overview
  | "building" // claim + upgrade (Mine, Array)
  | "companion"
  | "garden"
  | "friends"
  | "leaderboard"
  | "fate" // Book of Fate (achievements)
  | "missions" // Sect Missions (weekly)
  | "summit"; // the view from the top: whole island + the sect's journey

export interface SceneDef {
  kind: SceneKind;
  /** Painted background key, or null when the catalog has none (the map is shown instead). */
  art: string | null;
  /** One line under the place name. */
  blurb: Bi;
  /** Camera zoom for the map background (higher = closer). */
  zoom: number;
}

export const SCENES: Record<PlaceId, SceneDef> = {
  training: {
    kind: "practice",
    art: "scenes/training-grounds",
    zoom: 1,
    blurb: { en: "The heart of the sect. Log all six habits here.", zh: "宗门的中心，六项修行都在这里记录。" },
  },
  hall: {
    kind: "hall",
    art: "scenes/sect-hall",
    zoom: 1,
    blurb: { en: "Your sect's rank, buildings and progress.", zh: "宗门的名望、建筑与修为一览。" },
  },
  mine: {
    kind: "building",
    art: "scenes/mine",
    zoom: 1.2,
    blurb: { en: "Exercise and water turn into Spirit Stones here.", zh: "运动与饮水在此化为灵石。" },
  },
  array: {
    kind: "building",
    art: "scenes/array",
    zoom: 1.2,
    blurb: { en: "Meals, sleep and time outdoors gather here as Qi.", zh: "饮食、睡眠与户外在此汇聚为灵气。" },
  },
  kitchen: {
    kind: "habit",
    art: "scenes/kitchen",
    zoom: 1.4,
    blurb: { en: "A warm meal is part of the practice.", zh: "好好吃饭，也是修行。" },
  },
  well: {
    kind: "habit",
    art: "scenes/jade-well",
    zoom: 1.5,
    blurb: { en: "Cool spring water, a cup at a time.", zh: "清泉一杯，细水长流。" },
  },
  martial: {
    kind: "habit",
    art: "scenes/martial-plaza",
    zoom: 1.3,
    blurb: { en: "Any movement counts: a walk, a stretch, a dance.", zh: "散步、拉伸、跳舞，动起来都算。" },
  },
  terrace: {
    kind: "habit",
    art: "scenes/cloud-terrace",
    zoom: 1.4,
    blurb: { en: "Daylight and fresh air above the sea of clouds.", zh: "云海之上，晒晒日光，吹吹清风。" },
  },
  moon: {
    kind: "habit",
    art: "scenes/moon-pavilion",
    zoom: 1.4,
    blurb: { en: "Rest is cultivation too.", zh: "好好休息，也是修炼。" },
  },
  scripture: {
    kind: "habit",
    art: "scenes/scripture-pavilion",
    zoom: 1.3,
    blurb: { en: "Study and reading fill your Scholar's Heart.", zh: "学习与阅读，充盈文心。" },
  },
  fox: {
    kind: "companion",
    art: "scenes/fox-den",
    zoom: 1.4,
    blurb: { en: "Your companion's cozy home.", zh: "灵宠温暖的小窝。" },
  },
  garden: {
    kind: "garden",
    art: "scenes/garden",
    zoom: 1.4,
    blurb: { en: "Plant trees and flowers around your sect.", zh: "种下花木，装点宗门。" },
  },
  pier: {
    kind: "friends",
    art: "scenes/sky-pier",
    zoom: 1.2,
    blurb: { en: "Ferries carry friends and blessings between sects.", zh: "仙舟往来，载着仙友与祝福。" },
  },
  stele: {
    kind: "leaderboard",
    art: "scenes/ranking-stele",
    zoom: 1.5,
    blurb: { en: "This week's names shine on the stone.", zh: "本周仙友之名，闪耀碑上。" },
  },
  treasure: {
    kind: "fate",
    art: "scenes/treasure-pavilion",
    zoom: 1.3,
    blurb: { en: "The Book of Fate keeps a seal for every small thing you stick with.", zh: "仙缘录为你坚持的每件小事留下一枚印。" },
  },
  lotus: {
    kind: "missions",
    art: "scenes/lotus-lake",
    zoom: 1.1,
    blurb: { en: "New Sect Missions are posted by the lake every Monday.", zh: "每周一，新的宗门任务会张贴在湖畔。" },
  },
  summit: {
    kind: "summit",
    art: "scenes/summit-pagoda",
    zoom: 1.3,
    blurb: { en: "From the top of the pagoda you can see everything your practice has built.", zh: "登上塔顶，修行所建的一切尽收眼底。" },
  },
};

export const placePath = (id: PlaceId) => `/place/${id}`;

export function isPlaceId(x: unknown): x is PlaceId {
  return typeof x === "string" && Object.prototype.hasOwnProperty.call(PLACE_BY_ID, x);
}

/** The place where a habit is logged on its own (e.g. water → Jade Spring Well). */
export function habitPlace(category: Category): PlaceId {
  return PLACES.find((p) => p.habit === category)!.id;
}

/** Places whose page logs habits (the tutorial's first step completes on any of them). */
export function isPracticePlace(id: string): boolean {
  return isPlaceId(id) && (SCENES[id].kind === "practice" || SCENES[id].kind === "habit");
}

/** The Sect Hall level that clears the clouds over a place (0 = open from the start). */
export function unlockLevel(id: PlaceId): number {
  return PLACE_BY_ID[id].unlockHall ?? 0;
}

/**
 * Old tab routes (v1–V4) → place pages, so saved links and muscle memory still work.
 * `focus` was used as `/practice?focus=water` and `/friends?focus=leaderboard`.
 */
export function legacyTarget(path: string, focus: string | null): string {
  if (path === "/practice") {
    const habit = PLACES.find((p) => p.habit === focus);
    return placePath(habit ? habit.id : "training");
  }
  if (path === "/pet") return placePath("fox");
  if (path === "/garden") return placePath("garden");
  if (path === "/friends") return placePath(focus === "leaderboard" ? "stele" : "pier");
  return "/";
}
