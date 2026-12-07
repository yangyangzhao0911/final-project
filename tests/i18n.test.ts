import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { L } from "../src/components/L";
import {
  BUILDING,
  CATEGORY,
  DECORATION,
  ERRORS,
  RETURN_TO_SECT,
  VIEW_SCENE,
  BACK_TO_PANEL,
  QUICK_LOG,
  PLACES_LABEL,
  OPEN_TRAINING,
  SECT_RANKS,
  HABIT_TIPS,
  LOCKED_PLACE,
  PET_LINES,
  PROVERBS,
  REALM,
  RESOURCE,
  UNIT,
  PROLOGUE,
  SECT_NAME_SUGGESTIONS,
  COMPANION,
  TUTORIAL,
  TUTORIAL_STUDY_TIP,
  TUTORIAL_CLAIM_HERE,
  REVEAL_TITLE,
  CONTINUE,
  SOUND_LABEL,
  SOUND_HINT,
  ALL_DONE,
  revealBonus,
  revealRank,
  revealCap,
  revealUnlock,
  SECLUSION,
  SUMMIT,
  VISIT,
  visitWelcome,
  cranesToday,
  craneFlies,
  BACKUP,
  restored,
  GROWTH,
  WARDROBE_NAMES,
  evolvedLine,
  needMore,
  CHRONICLE,
  MISSIONS,
  missionWeek,
  missionDone,
  CHEAT,
  LEVEL_PATH,
  levelsSet,
  FATE,
  fateEarned,
  newSeal,
  seclusionAsk,
  seclusionLog,
  seclusionLogged,
  DAWN_BELL,
  ENTER_SECT,
  WELCOME_BACK,
  BEGIN,
  label,
  type Bi,
} from "../src/i18n";
import { SOLAR_TERMS } from "../src/game/solarTerms";
import { SCENES } from "../src/components/map/places";
import { ACHIEVEMENTS } from "../src/game/achievements";
import { MISSION_POOL } from "../src/game/missions";

describe("English (中文) labels", () => {
  it("label() puts English first and Chinese in parentheses", () => {
    expect(label({ en: "Begin", zh: "启程" })).toBe("Begin (启程)");
    expect(label({ en: "min", zh: "" })).toBe("min");
  });

  it("<L> renders English before (中文) and marks the Chinese with lang=zh", () => {
    const html = renderToStaticMarkup(createElement(L, { t: RESOURCE.stone }));
    expect(html.indexOf("Spirit Stone")).toBeLessThan(html.indexOf("(灵石)"));
    expect(html).toContain('lang="zh"');
  });

  it("<L block> puts the Chinese sentence on its own line after the English", () => {
    const html = renderToStaticMarkup(createElement(L, { t: PET_LINES.welcome[0], block: true }));
    expect(html.indexOf(PET_LINES.welcome[0].en)).toBeLessThan(html.indexOf(PET_LINES.welcome[0].zh));
  });

  it("every bilingual entry has both languages filled in", () => {
    const all: [string, Bi][] = [
      ...Object.entries(RESOURCE),
      ...Object.entries(BUILDING).flatMap(([k, b]) => [[k, b], [`${k}.desc`, b.desc]] as [string, Bi][]),
      ...Object.entries(CATEGORY).flatMap(([k, c]) => [[k, c], [`${k}.hint`, c.hint]] as [string, Bi][]),
      ...Object.entries(UNIT).filter(([k]) => k !== ""),
      ...Object.entries(DECORATION),
      ...Object.entries(REALM),
      ...Object.entries(ERRORS),
      ...Object.entries(PET_LINES).flatMap(([k, lines]) => lines.map((l, i) => [`${k}.${i}`, l] as [string, Bi])),
      ...PROVERBS.map((p, i) => [`proverb.${i}`, p] as [string, Bi]),
      ...SOLAR_TERMS.map((t) => [t.en, { en: t.tipEn, zh: t.tipZh }] as [string, Bi]),
      ...PROLOGUE.map((p, i) => [`prologue.${i}`, p.line] as [string, Bi]),
      ...SECT_NAME_SUGGESTIONS.map((b) => [`sect:${b.en}`, b] as [string, Bi]),
      ...Object.entries(COMPANION).flatMap(([k, c]) => [[k, c], [`${k}.blurb`, c.blurb], ...c.names.map((n) => [`${k}:${n.en}`, n])] as [string, Bi][]),
      ...Object.entries(TUTORIAL).map(([k, b]) => [`tutorial.${k}`, b] as [string, Bi]),
      ...([["studyTip", TUTORIAL_STUDY_TIP], ["dawn", DAWN_BELL], ["enter", ENTER_SECT], ["welcomeBack", WELCOME_BACK], ["begin", BEGIN]] as [string, Bi][]),
      ...([["claimHere", TUTORIAL_CLAIM_HERE], ["return", RETURN_TO_SECT], ["viewScene", VIEW_SCENE], ["back", BACK_TO_PANEL], ["quickLog", QUICK_LOG], ["places", PLACES_LABEL], ["openTraining", OPEN_TRAINING], ["locked", LOCKED_PLACE(2)]] as [string, Bi][]),
      ...([["reveal", REVEAL_TITLE], ["continue", CONTINUE], ["sound", SOUND_LABEL], ["soundHint", SOUND_HINT], ["allDone", ALL_DONE], ["bonus", revealBonus(10)], ["rank", revealRank(SECT_RANKS[1])], ["cap", revealCap(3)], ["unlock", revealUnlock({ en: "Lotus Lake", zh: "莲湖" })]] as [string, Bi][]),
      ...SECT_RANKS.map((b, i) => [`rank.${i + 1}`, b] as [string, Bi]),
      ...Object.entries(SECLUSION).map(([k, b]) => [`seclusion.${k}`, b] as [string, Bi]),
      ...Object.entries(SUMMIT).map(([k, b]) => [`summit.${k}`, b] as [string, Bi]),
      ...Object.entries(VISIT).map(([k, b]) => [`visit.${k}`, b] as [string, Bi]),
      ...([["welcome", visitWelcome("Mochi", "Azure Cloud Sect")], ["cranes1", cranesToday(1)], ["cranes3", cranesToday(3)], ["flies", craneFlies("alice")]] as [string, Bi][]),
      ...Object.entries(BACKUP).map(([k, b]) => [`backup.${k}`, b] as [string, Bi]),
      ...([["restored", restored("Azure Cloud Sect")]] as [string, Bi][]),
      ...Object.entries(GROWTH).map(([k, b]) => [`growth.${k}`, b] as [string, Bi]),
      ...Object.entries(WARDROBE_NAMES).map(([k, b]) => [`wardrobe.${k}`, b] as [string, Bi]),
      ...([["evolved", evolvedLine("Mochi", 2, { en: "Foundation", zh: "筑基期" })], ["needMore", needMore(5)]] as [string, Bi][]),
      ...Object.entries(CHRONICLE).map(([k, b]) => [`chronicle.${k}`, b] as [string, Bi]),
      ...Object.entries(MISSIONS).map(([k, b]) => [`missions.${k}`, b] as [string, Bi]),
      ...([["week", missionWeek(10, 30)], ["done", missionDone({ en: "Spring Water", zh: "清泉" }, { en: "Lotus Lake", zh: "莲湖" })]] as [string, Bi][]),
      ...MISSION_POOL.flatMap((m) => [[`mission.${m.id}`, m.name], [`mission.${m.id}.how`, m.how]] as [string, Bi][]),
      ...Object.entries(CHEAT).map(([k, b]) => [`cheat.${k}`, b] as [string, Bi]),
      ...([["levelPath", LEVEL_PATH], ["levelsSet", levelsSet]] as [string, Bi][]),
      ...Object.entries(FATE).map(([k, b]) => [`fate.${k}`, b] as [string, Bi]),
      ...([["earned", fateEarned("2026-12-02")], ["newOpen", newSeal({ en: "Bookworm", zh: "书虫" }, true)], ["newLocked", newSeal({ en: "Bookworm", zh: "书虫" }, false)]] as [string, Bi][]),
      ...ACHIEVEMENTS.flatMap((a) => [[`seal.${a.id}`, a.name], [`seal.${a.id}.how`, a.how]] as [string, Bi][]),
      ...([["ask", seclusionAsk(18)], ["log", seclusionLog(18)], ["logged", seclusionLogged(25)]] as [string, Bi][]),
      ...Object.entries(HABIT_TIPS).map(([k, b]) => [`tip.${k}`, b] as [string, Bi]),
      ...Object.entries(SCENES).map(([k, s]) => [`scene.${k}`, s.blurb] as [string, Bi]),
    ];
    for (const [key, b] of all) {
      expect(b.en.trim(), `${key} is missing English`).not.toBe("");
      expect(b.zh.trim(), `${key} is missing Chinese`).not.toBe("");
      expect(/[一-鿿]/.test(b.en), `${key}: English text contains Chinese`).toBe(false);
    }
  });
});
