import { expect, test } from "@playwright/test";
import { balance, foundSect, tutorialStep } from "./helpers";

test("@phone founding and the five-step tutorial, through the place pages", async ({ page }) => {
  await foundSect(page, "newcomer", { companion: "rabbit", watchStory: true });
  await expect(tutorialStep(page)).toHaveAttribute("data-tutorial-step", "1");

  // 1 → tap the Training Grounds on the map
  await page.locator('[data-hotspot="training"]').click({ force: true });
  await expect(page).toHaveURL(/#\/place\/training/);
  await expect(tutorialStep(page)).toHaveAttribute("data-tutorial-step", "2");

  // 2 → log water; the reward goes to the Mine
  await page.locator("#habit-water").getByRole("button", { name: "+250 mL" }).click();
  await expect(tutorialStep(page)).toHaveAttribute("data-tutorial-step", "3");

  // 3 → back to the map, open the Mine, claim
  await page.getByRole("button", { name: /Return to Sect \(回宗门\)/ }).first().click();
  await page.locator('[data-hotspot="mine"]').click({ force: true });
  await expect(page).toHaveURL(/#\/place\/mine/);
  await page.getByRole("button", { name: /^Claim \d/ }).click();
  await expect(tutorialStep(page)).toHaveAttribute("data-tutorial-step", "4");

  // 4 → upgrade (the reveal plays), 5 → welcome gift and off to the garden
  await page.getByRole("button", { name: /^Upgrade to Lv\.2/ }).click();
  await expect(page.locator("[data-upgrade-reveal]")).toBeVisible();
  await expect(tutorialStep(page)).toHaveAttribute("data-tutorial-step", "5");
  const before = await balance(page, "wen");
  await page.getByRole("button", { name: /Claim \+30/ }).click();
  await expect(page).toHaveURL(/#\/place\/garden/);
  await expect(tutorialStep(page)).toHaveCount(0);
  expect(await balance(page, "wen")).toBe(before + 30);

  // the page fits a phone: no sideways scrolling
  expect(await page.evaluate(() => document.scrollingElement!.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("the Dawn Bell rings on a new day, and old links still work", async ({ page }) => {
  await foundSect(page, "earlybird");
  await page.getByText("Skip tutorial (跳过)").click();
  await page.getByRole("button", { name: /settings/ }).click();
  await page.getByRole("button", { name: /Next day/ }).click();
  await expect(page.getByText("Dawn Bell").first()).toBeVisible();
  await page.getByRole("button", { name: /Enter the Sect/ }).click();
  await expect(page.locator('[data-hotspot="hall"]')).toBeAttached();

  for (const [from, to] of [
    ["/#/practice?focus=water", /place\/well/],
    ["/#/pet", /place\/fox/],
    ["/#/friends?focus=leaderboard", /place\/stele/],
    ["/#/place/nowhere", /#\/$/],
  ] as const) {
    await page.goto(from);
    await expect(page).toHaveURL(to);
  }
});
