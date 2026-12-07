import { expect, test } from "@playwright/test";
import { foundSect, skipTutorial, visit } from "./helpers";

test("@phone cheat mode, the level path, Lotus Lake missions, the Book of Fate and the chronicle", async ({ page }) => {
  await foundSect(page, "speedrun");
  await skipTutorial(page);

  // the Sect Hall shows the missions board and the hall's level path while Lotus Lake is clouded
  await visit(page, "hall");
  await expect(page.locator("#missions [data-mission]")).toHaveCount(3);
  await expect(page.locator('[data-building-path="hall"]')).toBeVisible();

  // cheat mode: everything to max
  await page.locator("[data-cheat-button]").click();
  await page.locator("[data-cheat-max]").click();
  await expect(page.locator("[data-cheat-max]")).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.goto("/#/");
  await expect(page.locator("[data-locked]")).toHaveCount(0);

  // the board moves to Lotus Lake; the Book of Fate opens; the chronicle tells the story
  await visit(page, "lotus");
  await expect(page.locator("#missions [data-mission]")).toHaveCount(3);
  await visit(page, "treasure");
  await expect(page.locator('[data-seal="immortal-sect"][data-earned]')).toBeVisible();
  await page.locator("[data-fate-title]").selectOption("immortal-sect");
  await visit(page, "hall");
  await expect(page.locator('[data-chronicle-kind="founded"]')).toBeVisible();
  await expect(page.locator('[data-chronicle-kind="clouds"]')).toHaveCount(3);
});

test("Seclusion Timer: start, hide, come back, leave early", async ({ page }) => {
  await foundSect(page, "monk");
  await skipTutorial(page);
  await visit(page, "scripture");
  await page.getByRole("radio", { name: "15 min" }).click();
  await page.locator("[data-seclusion-start]").click();
  await expect(page.locator("[data-seclusion-time]")).toHaveText(/1[45]:\d\d/);
  await page.getByRole("button", { name: /^Hide/ }).click();
  await expect(page.locator("[data-seclusion-chip]")).toBeVisible();
  await page.reload();
  await expect(page.locator("[data-seclusion-chip]")).toBeVisible(); // survives a reload
  await page.locator("[data-seclusion-chip]").click();
  await page.getByRole("button", { name: /^Leave early/ }).click();
  await expect(page.locator("[data-seclusion-ask]")).toContainText("Less than 5 minutes");
  await page.getByRole("button", { name: /^Leave now/ }).click();
  await expect(page.locator("[data-seclusion-overlay]")).toHaveCount(0);
});

test("@phone companion: pet, buy and wear a scarf, rename, and grow into a new form", async ({ page }) => {
  await foundSect(page, "dressup", { companion: "horse" });
  await skipTutorial(page);
  // 40 Scholar's Heart for the scarf, and 5 points short of the Foundation realm
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("immortal-life.db.v1")!);
    const u = Object.values(db.users)[0] as { id: string; balances: { wen: number } };
    u.balances.wen = 40;
    db.scores[u.id] = { "2026-01-05": { wellness: 295, study: 0 } };
    localStorage.setItem("immortal-life.db.v1", JSON.stringify(db));
  });
  await visit(page, "fox");
  await page.reload();
  await page.locator("[data-pet]").click();
  await expect(page.locator("[data-affection]")).toHaveAttribute("data-affection", "1");
  await page.locator('[data-wardrobe-item="scarf"] button').click();
  await expect(page.locator('[data-pet] [data-worn="scarf"]')).toBeAttached();
  await page.locator("[data-rename]").click();
  await page.getByLabel(/Companion name/).fill("Sunny");
  await page.getByRole("button", { name: /^Save/ }).click();
  await expect(page.locator("h2").first()).toContainText("Sunny");

  await visit(page, "kitchen");
  await page.getByRole("button", { name: /I ate today/ }).click();
  await expect(page.locator('[data-evolution="1"]')).toBeVisible();
  await expect(page.locator("[data-evolution]")).toContainText("second form");
});
