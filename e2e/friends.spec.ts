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
