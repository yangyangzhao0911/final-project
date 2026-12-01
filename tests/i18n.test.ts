import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { L } from "../src/components/L";
import {
  BUILDING,
  CATEGORY,
  DECORATION,
  ERRORS,
  NAV,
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
  DAWN_BELL,
  ENTER_SECT,
  WELCOME_BACK,
  BEGIN,
  label,
  type Bi,
} from "../src/i18n";
import { SOLAR_TERMS } from "../src/game/solarTerms";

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
      ...NAV.map((n) => [n.path, n.label] as [string, Bi]),
      ...Object.entries(ERRORS),
      ...Object.entries(PET_LINES).flatMap(([k, lines]) => lines.map((l, i) => [`${k}.${i}`, l] as [string, Bi])),
      ...PROVERBS.map((p, i) => [`proverb.${i}`, p] as [string, Bi]),
      ...SOLAR_TERMS.map((t) => [t.en, { en: t.tipEn, zh: t.tipZh }] as [string, Bi]),
      ...PROLOGUE.map((p, i) => [`prologue.${i}`, p.line] as [string, Bi]),
      ...SECT_NAME_SUGGESTIONS.map((b) => [`sect:${b.en}`, b] as [string, Bi]),
      ...Object.entries(COMPANION).flatMap(([k, c]) => [[k, c], [`${k}.blurb`, c.blurb], ...c.names.map((n) => [`${k}:${n.en}`, n])] as [string, Bi][]),
      ...Object.entries(TUTORIAL).map(([k, b]) => [`tutorial.${k}`, b] as [string, Bi]),
      ...([["studyTip", TUTORIAL_STUDY_TIP], ["dawn", DAWN_BELL], ["enter", ENTER_SECT], ["welcomeBack", WELCOME_BACK], ["begin", BEGIN]] as [string, Bi][]),
    ];
    for (const [key, b] of all) {
      expect(b.en.trim(), `${key} is missing English`).not.toBe("");
      expect(b.zh.trim(), `${key} is missing Chinese`).not.toBe("");
      expect(/[一-鿿]/.test(b.en), `${key}: English text contains Chinese`).toBe(false);
    }
  });
});
