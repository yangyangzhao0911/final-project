/**
 * Backup & restore (F7, proposal-v2 §5.7): checks an exported backup file before
 * it replaces a sect. Pure and strict — the same check runs in the UI (to preview
 * the file) and in the backend (never trust the file). Anything that doesn't fit
 * the game's rules is rejected with a reason; optional extras that don't fit are
 * dropped. Daily scores are recomputed from the records, not taken from the file.
 */
import type { Bi } from "../i18n";
import { ACHIEVEMENT_BY_ID } from "./achievements";
import { MISSION_BY_ID } from "./missions";
import {
  AFFECTION_MAX,
  CATEGORIES,
  CATEGORY_RULES,
  DECORATION_CATALOG,
  DEFAULT_COMPANION,
  DEFAULT_GOALS,
  SLOT_COUNT,
  TUTORIAL_DONE,
  WARDROBE,
  clampGoal,
  cleanName,
  dailyScore,
  isCompanion,
  realmFor,
  validLevels,
} from "./rules";
import type { Balances, BuildingState, BuildingType, Category, CompanionId, DailyScore, DayRecord, Goals, Onboarding, PlacedDecoration } from "./types";

export const BACKUP_FORMAT = "immortal-life-backup";
export const BACKUP_VERSION = 1;
export const BACKUP_MAX_BYTES = 2_000_000;
/** Ledger rows kept from a backup (the whole browser keeps 3,000). */
export const BACKUP_LEDGER_MAX = 1500;

export interface Backup {
  exportedAt: string;
  sect: {
    username: string;
    sectName: string;
    companion: CompanionId;
    companionName: string;
    createdAt: number;
    balances: Balances;
    buildings: Record<BuildingType, BuildingState>;
    decorations: PlacedDecoration[];
    onboarding: Onboarding;
    lastDawnBell?: string;
    seclusionDone: number;
    achievements: Record<string, string>;
    title: string | null;
    missionClaims: Record<string, string[]>;
    wardrobe: { owned: string[]; worn: string[] };
    affection: number;
    cheatPoints?: number;
  };
  goals: { effectiveDate: string; goals: Goals }[];
  records: Record<string, Partial<Record<Category, DayRecord>>>;
  /** Recomputed from records + goals. */
  scores: Record<string, DailyScore>;
  ledger: { type: string; resource: string; amountScaled: number; requestId: string; at: number }[];
}

export interface BackupSummary {
  username: string;
  sectName: string;
  companion: CompanionId;
  companionName: string;
  levels: Record<BuildingType, number>;
  realm: string;
  loggedDays: number;
  seals: number;
  exportedAt: string;
}

export type BackupCheck = { ok: true; backup: Backup; summary: BackupSummary } | { ok: false; reason: Bi };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isInt = (x: unknown, lo: number, hi: number): x is number => typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi;
const isNum = (x: unknown, lo: number, hi: number): x is number => typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;
const isDate = (x: unknown): x is string => typeof x === "string" && DATE.test(x) && !Number.isNaN(Date.parse(x + "T00:00:00Z"));

class Broken extends Error {}
function need<T>(ok: boolean, field: string, value?: T): T {
  if (!ok) throw new Broken(field);
  return value as T;
}

export const BACKUP_REASONS = {
  notJson: { en: "This file isn't a backup (it isn't JSON).", zh: "这个文件不是备份（不是 JSON 格式）。" } as Bi,
  notBackup: { en: "This file isn't an Immortal Life backup.", zh: "这个文件不是万道仙宗的备份。" } as Bi,
  newer: { en: "This backup was made by a newer version of the game.", zh: "这个备份来自更新版本的游戏。" } as Bi,
  tooBig: { en: "This file is too large to be a backup.", zh: "文件太大，不像是备份。" } as Bi,
  broken: (field: string): Bi => ({ en: `This backup is damaged (${field}).`, zh: `备份已损坏（${field}）。` }),
};

/** Check a parsed backup file. */
export function parseBackup(raw: unknown): BackupCheck {
  if (!isObj(raw) || !isObj(raw.profile)) return { ok: false, reason: BACKUP_REASONS.notBackup };
  if (raw.format !== undefined && raw.format !== BACKUP_FORMAT) return { ok: false, reason: BACKUP_REASONS.notBackup };
  if (raw.version !== undefined && !(isInt(raw.version, 1, BACKUP_VERSION))) return { ok: false, reason: BACKUP_REASONS.newer };
  try {
    const p = raw.profile;
    const username = need<string>(typeof p.username === "string" && p.username.length >= 1 && p.username.length <= 40, "username", p.username as string);

    // ---- required game state ----
    const b = need<Record<string, unknown>>(isObj(p.balances), "balances", p.balances as Record<string, unknown>);
    const balances: Balances = {
      stone: need(isInt(b.stone, 0, 1e7), "balances", b.stone as number),
      qi: need(isInt(b.qi, 0, 1e7), "balances", b.qi as number),
      wen: need(isInt(b.wen, 0, 1e7), "balances", b.wen as number),
    };
    const bl = need<Record<string, unknown>>(isObj(p.buildings), "buildings", p.buildings as Record<string, unknown>);
    const building = (k: BuildingType): BuildingState => {
      const v = need<Record<string, unknown>>(isObj(bl[k]), "buildings", bl[k] as Record<string, unknown>);
      return { level: need(isInt(v.level, 1, 99), "buildings", v.level as number), pendingScaled: need(isInt(v.pendingScaled, 0, 1e9), "buildings", v.pendingScaled as number) };
    };
    const buildings = { hall: building("hall"), mine: building("mine"), array: building("array") };
    need(validLevels({ hall: buildings.hall.level, mine: buildings.mine.level, array: buildings.array.level }), "buildings");

    const itemIds = new Set(DECORATION_CATALOG.map((d) => d.id));
    const decos = need<unknown[]>(Array.isArray(p.decorations) && p.decorations.length <= 200, "decorations", p.decorations as unknown[]);
    const usedSlots = new Set<number>();
    const decorations: PlacedDecoration[] = decos.map((d, i) => {
      need(isObj(d) && typeof d.itemId === "string" && itemIds.has(d.itemId), "decorations");
      const o = d as Record<string, unknown>;
      const slot = o.slot === null || o.slot === undefined ? null : need(isInt(o.slot, 1, SLOT_COUNT) && !usedSlots.has(o.slot as number), "decorations", o.slot as number);
      if (slot !== null) usedSlots.add(slot);
      return { id: typeof o.id === "string" && o.id.length <= 64 ? o.id : `d${i}`, itemId: o.itemId as string, slot };
    });
    const createdAt = need<number>(isNum(p.createdAt, 1, 1e14), "createdAt", p.createdAt as number);

    // ---- names and optional extras (fall back gently) ----
    const sectName = (typeof p.sectName === "string" && cleanName(p.sectName)) || `${username}'s Sect`;
    const companion = isCompanion(p.companion) ? p.companion : DEFAULT_COMPANION;
    const companionName = (typeof p.foxName === "string" && cleanName(p.foxName)) || "Mochi";
    const ob = isObj(p.onboarding) ? p.onboarding : null;
    const onboarding: Onboarding = ob
      ? { founded: ob.founded === true, tutorialStep: isInt(ob.tutorialStep, 0, TUTORIAL_DONE) ? ob.tutorialStep : TUTORIAL_DONE, giftClaimed: ob.giftClaimed === true }
      : { founded: true, tutorialStep: TUTORIAL_DONE, giftClaimed: true };
    if (!onboarding.founded) onboarding.founded = true; // a backup is always of a founded sect
    const achievements: Record<string, string> = {};
    if (isObj(p.achievements)) for (const [id, d] of Object.entries(p.achievements)) if (ACHIEVEMENT_BY_ID[id] && isDate(d)) achievements[id] = d;
    const title = typeof p.title === "string" && achievements[p.title] ? p.title : null;
    const missionClaims: Record<string, string[]> = {};
    if (isObj(p.missionClaims))
      for (const [w, ids] of Object.entries(p.missionClaims))
        if (isDate(w) && Array.isArray(ids)) missionClaims[w] = [...new Set(ids.filter((id): id is string => typeof id === "string" && !!MISSION_BY_ID[id]))].slice(0, 3);
    const wardrobeIds = new Set<string>(WARDROBE.map((w) => w.id));
    const wr = isObj(p.wardrobe) ? p.wardrobe : {};
    const owned = Array.isArray(wr.owned) ? [...new Set(wr.owned.filter((x): x is string => typeof x === "string" && wardrobeIds.has(x)))] : [];
    const worn = Array.isArray(wr.worn) ? [...new Set(wr.worn.filter((x): x is string => typeof x === "string" && owned.includes(x)))] : [];

    // ---- goals, records (scores are recomputed) ----
    const goals: Backup["goals"] = [];
    if (Array.isArray(raw.goals))
      for (const g of raw.goals.slice(-400))
        if (isObj(g) && isDate(g.effectiveDate) && isObj(g.goals)) {
          const gg = g.goals as Record<string, unknown>;
          goals.push({ effectiveDate: g.effectiveDate, goals: Object.fromEntries(CATEGORIES.map((c) => [c, clampGoal(c, typeof gg[c] === "number" ? (gg[c] as number) : DEFAULT_GOALS[c])])) as Goals });
        }
    goals.sort((x, y) => (x.effectiveDate < y.effectiveDate ? -1 : 1));
    const goalsOn = (date: string): Goals => {
      let out = DEFAULT_GOALS;
      for (const g of goals) if (g.effectiveDate <= date) out = g.goals;
      return out;
    };
    const recIn = raw.dailyRecords === undefined ? {} : need<Record<string, unknown>>(isObj(raw.dailyRecords), "dailyRecords", raw.dailyRecords as Record<string, unknown>);
    need(Object.keys(recIn).length <= 5000, "dailyRecords");
    const records: Backup["records"] = {};
    const scores: Backup["scores"] = {};
    for (const [date, day] of Object.entries(recIn)) {
      need(isDate(date) && isObj(day), "dailyRecords");
      const out: Partial<Record<Category, DayRecord>> = {};
      for (const [c, r] of Object.entries(day as Record<string, unknown>)) {
        const rule = CATEGORY_RULES[c as Category];
        need(!!rule && isObj(r), "dailyRecords");
        const rr = r as Record<string, unknown>;
        out[c as Category] = {
          value: need(isNum(rr.value, 0, rule.maxValue), "dailyRecords", rr.value as number),
          creditedBase: need(isNum(rr.creditedBase ?? 0, 0, rule.cap), "dailyRecords", (rr.creditedBase ?? 0) as number),
          updatedAt: isNum(rr.updatedAt, 0, 1e14) ? rr.updatedAt : 0,
        };
      }
      records[date] = out;
      scores[date] = dailyScore(out, goalsOn(date));
    }

    // ---- history (rows that don't fit are dropped) ----
    const ledger: Backup["ledger"] = [];
    if (Array.isArray(raw.ledger))
      for (const [i, l] of raw.ledger.slice(-BACKUP_LEDGER_MAX).entries())
        if (isObj(l) && typeof l.type === "string" && /^[a-z]+:[a-z0-9_-]{0,40}$/.test(l.type) && isNum(l.amountScaled, -1e9, 1e9) && isNum(l.at, 0, 1e14))
          ledger.push({
            type: l.type,
            resource: typeof l.resource === "string" ? l.resource.slice(0, 16) : "",
            amountScaled: l.amountScaled,
            requestId: typeof l.requestId === "string" && l.requestId.length <= 100 ? l.requestId : `import-${i}`,
            at: l.at,
          });

    const cheatPoints = isInt(p.cheatPoints, -1e7, 1e7) && p.cheatPoints !== 0 ? p.cheatPoints : undefined;
    const backup: Backup = {
      exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt.slice(0, 40) : "",
      sect: {
        username,
        sectName,
        companion,
        companionName,
        createdAt,
        balances,
        buildings,
        decorations,
        onboarding,
        lastDawnBell: isDate(p.lastDawnBell) ? p.lastDawnBell : undefined,
        seclusionDone: isInt(p.seclusionDone, 0, 1e6) ? p.seclusionDone : 0,
        achievements,
        title,
        missionClaims,
        wardrobe: { owned, worn },
        affection: isInt(p.affection, 0, AFFECTION_MAX) ? p.affection : 0,
        cheatPoints,
      },
      goals,
      records,
      scores,
      ledger,
    };
    const points = Math.max(0, Object.values(scores).reduce((s, d) => s + d.wellness + d.study, 0) + (cheatPoints ?? 0));
    return {
      ok: true,
      backup,
      summary: {
        username,
        sectName,
        companion,
        companionName,
        levels: { hall: buildings.hall.level, mine: buildings.mine.level, array: buildings.array.level },
        realm: realmFor(points),
        loggedDays: Object.values(records).filter((d) => Object.values(d).some((r) => (r?.value ?? 0) > 0)).length,
        seals: Object.keys(achievements).length,
        exportedAt: backup.exportedAt,
      },
    };
  } catch (e) {
    if (e instanceof Broken) return { ok: false, reason: BACKUP_REASONS.broken(e.message) };
    return { ok: false, reason: BACKUP_REASONS.notBackup };
  }
}

/** Read a backup from file text (size + JSON checks first). */
export function parseBackupText(text: string): BackupCheck {
  if (text.length > BACKUP_MAX_BYTES) return { ok: false, reason: BACKUP_REASONS.tooBig };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: BACKUP_REASONS.notJson };
  }
  return parseBackup(raw);
}
