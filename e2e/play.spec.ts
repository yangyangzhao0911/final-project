import { expect, test } from "@playwright/test";
import { balance, foundSect, skipTutorial, visit } from "./helpers";

test("@phone Quick Log from the map, then claim and upgrade at the Mine", async ({ page }) => {
  await foundSect(page, "logger");
  await skipTutorial(page);
  await page.locator("[data-quick-log]").click();
  await page.locator('[data-quick-row="exercise"]').getByRole("button", { name: "+30 min" }).click();
  await page.locator('[data-quick-row="water"]').getByRole("button", { name: "+500 mL" }).click();
  await expect(page.locator('[data-quick-row="exercise"]')).toContainText("30/30");
  await page.keyboard.press("Escape");

  await visit(page, "mine");
  const stone = await balance(page, "stone");
  await page.getByRole("button", { name: /^Claim \d/ }).click();
  await expect.poll(() => balance(page, "stone")).toBeGreaterThan(stone);
  await page.getByRole("button", { name: /^Upgrade to Lv\.2/ }).click();
  await expect(page.locator("[data-upgrade-reveal]")).toBeVisible();
  await page.getByRole("button", { name: /^Continue/ }).click();
  await expect(page.locator('[data-building="mine"]')).toContainText("Lv.2");
});

test("garden: buy a plant and place it in a spot on the map", async ({ page }) => {
  await foundSect(page, "gardener");
  await skipTutorial(page); // the skip still grants the 30 Scholar's Heart gift
  await visit(page, "garden");
  await page.getByRole("button", { name: /^Buy/ }).first().click();
  // wait until the new plant is selected ("… now tap an empty spot") before tapping a spot
  await expect(page.getByText(/selected — now tap an empty spot/)).toBeVisible();
  await page.locator('[data-slot="1"] [role="button"]').click({ force: true });
  await expect(page.getByRole("button", { name: /Remove/ })).toBeVisible();
  expect(await balance(page, "wen")).toBe(10); // 30 − 20 for the bamboo
});
