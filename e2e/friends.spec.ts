import { expect, test } from "@playwright/test";
import { foundSect, signIn, signOut, skipTutorial, visit } from "./helpers";

test("friends: request, accept, the weekly stele and a blessing", async ({ page }) => {
  // two accounts in the same browser (the game keeps data per browser)
  await foundSect(page, "bobcat");
  await skipTutorial(page);
  await signOut(page);
  await page.getByRole("button", { name: /^Sign up/ }).click();
  await page.getByLabel(/Username/).fill("alicecat");
  await page.getByLabel(/Password/).fill("secret1");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.getByRole("button", { name: /Azure Cloud Sect/ }).click();
  await page.getByRole("button", { name: /^Next/ }).click();
  await page.locator('[data-companion="horse"]').click();
  await page.getByRole("button", { name: /^Comet/ }).click();
  await page.getByRole("button", { name: /^Next/ }).click();
  await page.getByRole("button", { name: /^Found Azure Cloud Sect/ }).click();
  await skipTutorial(page);

  await visit(page, "pier");
  await page.getByLabel("Search username").fill("bobcat");
  await page.getByRole("button", { name: /^Search/ }).click();
  await page.getByRole("button", { name: /Add friend/ }).click();
  await expect(page.getByText(/Request sent to/)).toBeVisible();

  await signOut(page);
  await signIn(page, "bobcat");
  await page.getByRole("button", { name: /Enter the Sect/ }).click({ timeout: 3000 }).catch(() => {});
  await visit(page, "pier");
  await page.getByRole("button", { name: /^Accept/ }).click();
  await expect(page.getByRole("button", { name: /Bless/ })).toBeVisible();
  await page.getByRole("button", { name: /Bless/ }).click();
  await expect(page.getByRole("button", { name: /Blessed/ })).toBeDisabled();

  await visit(page, "stele");
  await expect(page.locator("#leaderboard tbody tr")).toHaveCount(2);
});

test("@phone visit a friend by ferry and send a paper crane", async ({ page }) => {
  await foundSect(page, "ferryrider");
  await skipTutorial(page);
  await page.getByRole("button", { name: /settings/ }).click();
  await page.getByRole("button", { name: /Sample friend/ }).click();
  await page.keyboard.press("Escape");
  await visit(page, "pier");
  await page.locator("[data-visit-friend]").first().click();
  await expect(page).toHaveURL(/#\/visit\//);
  await expect(page.locator("[data-voyage]")).toBeAttached();
  await expect(page.locator("[data-visit-card]")).toContainText("'s Sect");
  await page.locator("[data-send-crane]").click();
  await expect(page.locator("[data-crane-flight]")).toBeAttached();
  await expect(page.locator("[data-perched-cranes]")).toHaveAttribute("data-perched-cranes", "1", { timeout: 8000 });
  await expect(page.locator("[data-send-crane]")).toBeDisabled();
  await page.locator("[data-return]").click();
  await expect(page).toHaveURL(/place\/pier/);
  await expect(page.getByRole("button", { name: /Blessed/ })).toBeDisabled();
  expect(await page.evaluate(() => document.scrollingElement!.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
