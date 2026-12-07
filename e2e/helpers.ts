import { expect, type Page } from "@playwright/test";

export type Companion = "turtle" | "fox" | "horse" | "rabbit";
const FIRST_NAME: Record<Companion, RegExp> = { turtle: /^Pebble/, fox: /^Mochi/, horse: /^Comet/, rabbit: /^Moonbeam/ };

/** Title → (story) → sign-up → found the sect (name, companion, goals) → the map. */
export async function foundSect(page: Page, username: string, opts: { companion?: Companion; watchStory?: boolean } = {}) {
  const companion = opts.companion ?? "fox";
  await page.goto("/");
  await page.getByRole("button", { name: /^Begin/ }).click();
  if (opts.watchStory) {
    for (let i = 0; i < 3; i++) await page.mouse.click(200, 300);
  } else await page.getByText("Skip (跳过)").click();
  await page.getByLabel(/Username/).fill(username);
  await page.getByLabel(/Password/).fill("secret1");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.getByRole("button", { name: /Azure Cloud Sect/ }).click();
  await page.getByRole("button", { name: /^Next/ }).click();
  await page.locator(`[data-companion="${companion}"]`).click();
  await page.getByRole("button", { name: FIRST_NAME[companion] }).click();
  await page.getByRole("button", { name: /^Next/ }).click();
  await page.getByRole("button", { name: /^Found Azure Cloud Sect/ }).click();
  await expect(page.locator('[data-hotspot="training"]')).toBeAttached();
}

export async function skipTutorial(page: Page) {
  await page.getByText("Skip tutorial (跳过)").click();
  await expect(page.locator("[data-tutorial-step]")).toHaveCount(0);
}

export const tutorialStep = (page: Page) => page.locator("[data-tutorial-step]");

/** A HUD balance (the real value, not the rolling number on screen). */
export async function balance(page: Page, r: "stone" | "qi" | "wen") {
  return Number(await page.locator(`[data-resource="${r}"]`).getAttribute("data-value"));
}

/** Open a place page directly (same as tapping it on the map). */
export async function visit(page: Page, place: string) {
  await page.goto(`/#/place/${place}`);
  await expect(page.locator(`[data-place="${place}"]`)).toBeVisible();
}

export async function openSettings(page: Page) {
  await page.goto("/#/");
  await page.getByRole("button", { name: /settings/ }).click();
}

export async function signOut(page: Page) {
  await openSettings(page);
  await page.getByRole("button", { name: /Sign out/ }).click();
  await expect(page.getByLabel(/Username/)).toBeVisible();
}

export async function signIn(page: Page, username: string) {
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await page.getByLabel(/Username/).fill(username);
  await page.getByLabel(/Password/).fill("secret1");
  await page.getByRole("button", { name: /Enter the sect/ }).click();
  await expect(page.locator('[data-hotspot="hall"]')).toBeAttached();
}
