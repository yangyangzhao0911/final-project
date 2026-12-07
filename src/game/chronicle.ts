/**
 * Sect Chronicle (宗门志, proposal-v2 §5.6): the sect's history, written from data
 * the game already keeps (ledger, scores, seals, friends). Milestones only — never
 * raw health numbers. Pure: the backend gathers ChronicleInput, the UI renders text.
 */
import type { Bi } from "../i18n";
import { BUILDING, DECORATION, REALM, SECT_RANKS, WARDROBE_NAMES, withA, withThe } from "../i18n";
import { PLACES, PLACE_BY_ID } from "../components/map/layout";
import { ACHIEVEMENT_BY_ID } from "./achievements";
import { MISSION_BY_ID } from "./missions";
import { REALMS } from "./rules";
import type { BuildingType, DailyScore } from "./types";

export type ChronicleEvent =
  | { kind: "founded"; date: string }
  | { kind: "firstLog"; date: string }
  | { kind: "tutorial"; date: string }
  | { kind: "level"; date: string; building: BuildingType; level: number; cheat: boolean }
  | { kind: "clouds"; date: string; place: string }
  | { kind: "realm"; date: string; realm: string; stage: number; cheat?: boolean }
  | { kind: "seal"; date: string; id: string }
  | { kind: "plant"; date: string; itemId: string }
  | { kind: "friend"; date: string; name: string }
  | { kind: "mission"; date: string; id: string }
  | { kind: "seclusion"; date: string; count: number }
  | { kind: "wardrobe"; date: string; itemId: string }
  | { kind: "restored"; date: string };

export interface ChronicleLedgerRow {
  type: string;
  /** Local date (player's timezone). */
  date: string;
  amount: number;
  requestId: string;
}

export interface ChronicleInput {
  createdDate: string;
  /** The player's own ledger rows, oldest first. */
  ledger: ChronicleLedgerRow[];
  scores: Record<string, DailyScore>;
  /** Days with at least one habit logged. */
  loggedDays: string[];
  /** Seal id → date earned. */
  achievements: Record<string, string>;
  friends: { name: string; date: string }[];
}

const BUILDINGS: BuildingType[] = ["hall", "mine", "array"];
/** Clouded places in the order the Sect Hall clears them. */
const UNLOCKS = PLACES.filter((p) => p.unlockHall).sort((a, b) => a.unlockHall! - b.unlockHall!);

/** All milestones, oldest first (same-day events keep the order they happened in). */
export function buildChronicle(input: ChronicleInput): ChronicleEvent[] {
  const out: ChronicleEvent[] = [{ kind: "founded", date: input.createdDate }];
  const first = [...input.loggedDays].sort()[0];
  if (first) out.push({ kind: "firstLog", date: first });

  // Building levels: newer saves log "level:<b>" with each upgrade; older ones only
  // "upgrade:<b>" (one row per resource), so count those. Cheat mode logs "cheat:<b>".
  const levelRows = new Set(input.ledger.filter((r) => r.type.startsWith("level:")).map((r) => r.requestId));
  const levels: Record<BuildingType, number> = { hall: 1, mine: 1, array: 1 };
  const counted = new Set<string>();
  const cleared = new Set<string>();
  const setLevel = (b: BuildingType, level: number, date: string, cheat: boolean) => {
    if (level === levels[b]) return;
    levels[b] = level;
    out.push({ kind: "level", date, building: b, level, cheat });
    if (b === "hall")
      for (const p of UNLOCKS)
        if (level >= p.unlockHall! && !cleared.has(p.id)) {
          cleared.add(p.id);
          out.push({ kind: "clouds", date, place: p.id });
        }
  };
  const seclusionsByDay = new Map<string, number>();
  for (const r of input.ledger) {
    const [kind, arg] = r.type.split(":");
    const b = arg as BuildingType;
    if (kind === "level" && BUILDINGS.includes(b)) setLevel(b, r.amount, r.date, false);
    else if (kind === "upgrade" && BUILDINGS.includes(b) && !levelRows.has(r.requestId) && !counted.has(r.requestId)) {
      counted.add(r.requestId);
      setLevel(b, levels[b] + 1, r.date, false);
    } else if (kind === "cheat" && BUILDINGS.includes(b)) setLevel(b, r.amount, r.date, true);
    else if (kind === "cheat" && arg === "realm" && r.amount >= 1 && r.amount <= REALMS.length)
      out.push({ kind: "realm", date: r.date, realm: REALMS[r.amount - 1].id, stage: r.amount, cheat: true });
    else if (kind === "gift" && arg === "welcome") out.push({ kind: "tutorial", date: r.date });
    else if (kind === "buy") out.push({ kind: "plant", date: r.date, itemId: arg });
    else if (kind === "mission") out.push({ kind: "mission", date: r.date, id: arg });
    else if (kind === "wardrobe") out.push({ kind: "wardrobe", date: r.date, itemId: arg });
    else if (kind === "import" && arg === "backup") out.push({ kind: "restored", date: r.date });
    else if (kind === "seclusion" && arg === "done") seclusionsByDay.set(r.date, (seclusionsByDay.get(r.date) ?? 0) + 1);
  }
  for (const [date, count] of seclusionsByDay) out.push({ kind: "seclusion", date, count });

  // Realms: the day lifetime points first crossed each threshold.
  let total = 0;
  let reached = 0;
  for (const date of Object.keys(input.scores).sort()) {
    total += input.scores[date].wellness + input.scores[date].study;
    while (reached + 1 < REALMS.length && total >= REALMS[reached + 1].min) {
      reached++;
      out.push({ kind: "realm", date, realm: REALMS[reached].id, stage: reached + 1 });
    }
  }
  for (const [id, date] of Object.entries(input.achievements)) out.push({ kind: "seal", date, id });
  for (const f of input.friends) out.push({ kind: "friend", date: f.date, name: f.name });

  // stable sort by date keeps same-day order
  return out.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date < b.e.date ? -1 : a.e.date > b.e.date ? 1 : a.i - b.i)).map((x) => x.e);
}

const ORDINAL = ["", "first", "second", "third", "fourth", "fifth"];

export const CHRONICLE_ICON: Record<ChronicleEvent["kind"], string> = {
  founded: "⛩️",
  firstLog: "🌱",
  tutorial: "🎁",
  level: "🏯",
  clouds: "☁️",
  realm: "✨",
  seal: "🏅",
  plant: "🌸",
  friend: "🤝",
  mission: "📜",
  seclusion: "🕯️",
  wardrobe: "🎀",
  restored: "📦",
};

/** One line of the chronicle, English and Chinese. */
export function chronicleText(e: ChronicleEvent, names: { sect: string; companion: string }): Bi {
  switch (e.kind) {
    case "founded":
      return { en: `${names.sect} was founded.`, zh: `${names.sect}创立。` };
    case "firstLog":
      return { en: "The first day of practice was written down.", zh: "记下了第一天的修行。" };
    case "tutorial":
      return { en: "Finished the first lessons and received a welcome gift.", zh: "完成入门引导，收到见面礼。" };
    case "level": {
      const cheat: Bi = e.cheat ? { en: " (cheat mode)", zh: "（作弊模式）" } : { en: "", zh: "" };
      if (e.building === "hall") {
        const rank = SECT_RANKS[e.level - 1];
        return {
          en: `The Sect Hall reached Lv.${e.level}: the sect is now ${withA(rank.en)}.${cheat.en}`,
          zh: `宗门大殿升至 ${e.level} 级，宗门成为「${rank.zh}」。${cheat.zh}`,
        };
      }
      return { en: `The ${BUILDING[e.building].en} reached Lv.${e.level}.${cheat.en}`, zh: `${BUILDING[e.building].zh}升至 ${e.level} 级。${cheat.zh}` };
    }
    case "clouds": {
      const p = PLACE_BY_ID[e.place as keyof typeof PLACE_BY_ID]?.name ?? { en: e.place, zh: e.place };
      return { en: `The clouds parted over ${withThe(p.en)}.`, zh: `${p.zh}上空云开雾散。` };
    }
    case "realm": {
      const r = REALM[e.realm];
      const cheat: Bi = e.cheat ? { en: " (cheat mode)", zh: "（作弊模式）" } : { en: "", zh: "" };
      return {
        en: `Reached the ${r.en} realm, and ${names.companion} grew into its ${ORDINAL[e.stage]} form.${cheat.en}`,
        zh: `修为达到${r.zh}，${names.companion}成长到第${["", "一", "二", "三", "四", "五"][e.stage]}形态。${cheat.zh}`,
      };
    }
    case "seal": {
      const n = ACHIEVEMENT_BY_ID[e.id]?.name ?? { en: e.id, zh: e.id };
      return { en: `Earned the seal “${n.en}”.`, zh: `获得印「${n.zh}」。` };
    }
    case "plant": {
      const d = DECORATION[e.itemId] ?? { en: e.itemId, zh: e.itemId };
      return { en: `Brought a ${d.en} home to the garden.`, zh: `为园中添了一株${d.zh}。` };
    }
    case "friend":
      return { en: `Became fellow travelers with ${e.name}.`, zh: `与 ${e.name} 结为仙友。` };
    case "mission": {
      const m = MISSION_BY_ID[e.id]?.name ?? { en: e.id, zh: e.id };
      return { en: `Completed the Sect Mission “${m.en}”.`, zh: `完成宗门任务「${m.zh}」。` };
    }
    case "wardrobe": {
      const item = WARDROBE_NAMES[e.itemId] ?? { en: e.itemId, zh: e.itemId };
      return { en: `${names.companion} got ${withA(item.en)}.`, zh: `${names.companion}得到了${item.zh}。` };
    }
    case "restored":
      return { en: "The sect was restored from a backup in this browser.", zh: "宗门从备份恢复到了这个浏览器。" };
    case "seclusion":
      return e.count === 1
        ? { en: "Finished a Seclusion session.", zh: "完成一次闭关。" }
        : { en: `Finished ${e.count} Seclusion sessions.`, zh: `完成 ${e.count} 次闭关。` };
  }
}
