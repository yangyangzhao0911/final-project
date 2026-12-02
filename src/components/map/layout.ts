/**
 * The sect world map layout — the single source of truth for where everything
 * sits (proposal-v2 §3.3). World units; the map is drawn in a 3072 × 2400 world.
 *
 * Each place has an `anchor`: the ground point under the middle of its front edge.
 * Sprites (painted art or SVG placeholders) are drawn with their bottom-center
 * on the anchor. If a painted `map/island-base` arrives, tune anchors here to
 * line up with its clearings (see docs/map-layout-reference.png).
 */
import type { Category } from "../../game/types";
import type { Pt } from "./geometry";

export const WORLD = { w: 3072, h: 2400 };

/**
 * Where a painted `map/island-base` image is drawn (3:2, same as a 1536 × 1024
 * generation). docs/map-layout-reference.png shows exactly this frame.
 */
export const ISLAND_ART_BOX = { x: 0, y: 200, w: 3072, h: 2048 };

/** Top surface of the floating island (a wobbly superellipse). */
export const ISLAND = { cx: 1536, cy: 1230, rx: 1240, ry: 720, exp: 2.4, wobble: 0.025 };

/** Raised terrain pieces. `top` is the centre of the top surface; `h` is how far it rises. */
export const TERRAIN = {
  hallTerrace: { cx: 1536, cy: 790, hw: 420, hh: 200, h: 90 },
  scripturePillar: { cx: 2150, cy: 690, rx: 190, ry: 95, h: 250 },
  foxKnoll: { cx: 1000, cy: 830, rx: 210, ry: 105, h: 46 },
  summitSpire: { cx: 1536, cy: 300, rx: 160, ry: 80, h: 330 },
  plaza: { cx: 1536, cy: 1300, hw: 270, hh: 135, h: 18 },
  moatOuter: { hw: 410, hh: 205 },
  moatInner: { hw: 330, hh: 165 },
  lotusPond: { cx: 2560, cy: 1020, rx: 190, ry: 95 },
  /** Stream from the moat to the waterfall on the front edge. */
  stream: [
    [1330, 1410],
    [1390, 1560],
    [1420, 1720],
    [1450, 1860],
    [1470, 1945],
  ] as Pt[],
};

export type PlaceId =
  | "hall"
  | "mine"
  | "array"
  | "training"
  | "kitchen"
  | "well"
  | "martial"
  | "terrace"
  | "moon"
  | "scripture"
  | "fox"
  | "garden"
  | "pier"
  | "stele"
  | "treasure"
  | "lotus"
  | "summit";

export interface PlaceDef {
  id: PlaceId;
  name: { en: string; zh: string };
  anchor: Pt;
  /** Sprite width in world units. */
  width: number;
  /** Painted art key (buildings use `-<level>`). */
  art: string;
  /** Habit this place logs, if any (shows a gentle "not logged yet" sparkle). */
  habit?: Category;
  /** Sect Hall level that clears the clouds over this place. */
  unlockHall?: number;
  /** Visual height as a fraction of width (where pointers go); default 0.95. Flat places are low. */
  tall?: number;
}

export const PLACES: PlaceDef[] = [
  { id: "summit", name: { en: "Summit Pagoda", zh: "凌霄塔" }, anchor: [1536, 330], width: 230, art: "places/summit-pagoda", unlockHall: 4 },
  { id: "scripture", name: { en: "Scripture Pavilion", zh: "藏经阁" }, anchor: [2150, 760], width: 300, art: "places/scripture-pavilion", habit: "study" },
  { id: "treasure", name: { en: "Treasure Pavilion", zh: "珍宝阁" }, anchor: [610, 960], width: 270, art: "places/treasure-pavilion", unlockHall: 2 },
  { id: "fox", name: { en: "Companion Lodge", zh: "灵宠居" }, anchor: [1000, 900], width: 250, art: "places/fox-den" },
  { id: "hall", name: { en: "Sect Hall", zh: "宗门大殿" }, anchor: [1536, 930], width: 540, art: "buildings/hall" },
  { id: "lotus", name: { en: "Lotus Lake", zh: "莲湖" }, anchor: [2560, 1100], width: 400, art: "places/lotus-lake", unlockHall: 3, tall: 0.4 },
  { id: "mine", name: { en: "Spirit Stone Mine", zh: "灵石矿" }, anchor: [830, 1300], width: 380, art: "buildings/mine" },
  { id: "array", name: { en: "Qi Gathering Array", zh: "聚灵阵" }, anchor: [2250, 1300], width: 380, art: "buildings/array" },
  { id: "pier", name: { en: "Sky Ferry Pier", zh: "仙舟渡" }, anchor: [2880, 1250], width: 380, art: "places/sky-pier" },
  { id: "moon", name: { en: "Moonrest Pavilion", zh: "栖月阁" }, anchor: [480, 1430], width: 290, habit: "sleep", art: "places/moon-pavilion" },
  { id: "training", name: { en: "Training Grounds", zh: "修炼场" }, anchor: [1536, 1445], width: 600, art: "places/training-grounds", tall: 0.32 },
  { id: "terrace", name: { en: "Cloud-Viewing Terrace", zh: "观云台" }, anchor: [2600, 1430], width: 290, habit: "outdoor", art: "places/cloud-terrace" },
  { id: "kitchen", name: { en: "Spirit Kitchen", zh: "灵膳房" }, anchor: [960, 1620], width: 290, habit: "diet", art: "places/kitchen" },
  { id: "garden", name: { en: "Spirit Garden", zh: "灵植园" }, anchor: [2240, 1620], width: 270, art: "places/garden-gate" },
  { id: "martial", name: { en: "Martial Plaza", zh: "演武场" }, anchor: [1940, 1760], width: 320, habit: "exercise", art: "places/martial-plaza" },
  { id: "well", name: { en: "Jade Spring Well", zh: "玉泉井" }, anchor: [1220, 1780], width: 200, habit: "water", art: "places/jade-well" },
  { id: "stele", name: { en: "Heaven Ranking Stele", zh: "天榜碑" }, anchor: [1680, 1900], width: 190, art: "places/ranking-stele" },
];

export const PLACE_BY_ID = Object.fromEntries(PLACES.map((p) => [p.id, p])) as Record<PlaceId, PlaceDef>;

/** The visual middle of a place's sprite (camera targets, reward wisps). */
export function placeCenter(p: PlaceDef): Pt {
  return [p.anchor[0], p.anchor[1] - p.width * 0.3];
}

/** Garden decoration slots 1–6 (ground anchors). */
export const SLOTS: Record<number, Pt> = {
  1: [1250, 1060],
  2: [1830, 1060],
  3: [1230, 1480],
  4: [2010, 1470],
  5: [1010, 1840],
  6: [2210, 1830],
};
export const SLOT_WIDTH = 150;

/** Stone paths (centre lines), drawn under everything else. */
export const PATHS: Pt[][] = [
  // plaza ↔ mine (west) and on to the Moonrest Pavilion
  [[1126, 1300], [980, 1300], [830, 1310], [660, 1380], [500, 1440]],
  // plaza ↔ array (east) and on to the pier
  [[1946, 1300], [2100, 1300], [2250, 1310], [2450, 1290], [2700, 1255], [2780, 1250]],
  // array → cloud terrace
  [[2330, 1330], [2470, 1400], [2580, 1440]],
  // plaza (south) ↔ stele and the sect gate
  [[1536, 1505], [1536, 1640], [1560, 1780], [1536, 1930]],
  // south path → martial plaza and garden
  [[1540, 1640], [1720, 1690], [1900, 1770]],
  [[1760, 1430], [1950, 1520], [2150, 1600], [2240, 1630]],
  // south path → jade well (crosses the stream on a small bridge)
  [[1536, 1640], [1400, 1700], [1240, 1790]],
  // mine path → kitchen
  [[1060, 1305], [1010, 1450], [960, 1630]],
  // plaza (west) → fox den knoll
  [[1180, 1250], [1110, 1100], [1040, 960]],
  // fox den → treasure pavilion
  [[880, 900], [740, 950], [630, 975]],
  // plaza (east) → scripture pillar stairs
  [[1900, 1250], [1990, 1120], [2040, 990]],
  // scripture pillar → lotus lake
  [[2300, 950], [2420, 1030], [2520, 1070]],
];

/** Bridges where paths cross water: centre point and angle (degrees). */
export const BRIDGES: { at: Pt; angle: number; length: number }[] = [
  { at: [1536, 1110], angle: 90, length: 90 }, // north (hall stairs ↔ plaza)
  { at: [1536, 1490], angle: 90, length: 90 }, // south
  { at: [1150, 1300], angle: 0, length: 110 }, // west
  { at: [1922, 1300], angle: 0, length: 110 }, // east
  { at: [1400, 1690], angle: -25, length: 90 }, // stream, on the way to the well
];
