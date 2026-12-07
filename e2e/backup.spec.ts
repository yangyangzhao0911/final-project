import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { balance, foundSect, openSettings, skipTutorial, visit } from "./helpers";

test("@phone backup: export in one browser, import in another", async ({ browser, page }, info) => {
  // the old device: some progress, then Export
  await foundSect(page, "mover", { companion: "turtle" });
  await skipTutorial(page);
  await visit(page, "mine");
  await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem("immortal-life.db.v1")!);
    const u = Object.values(db.users)[0] as { buildings: Record<string, { level: number }>; balances: { stone: number } };
    u.buildings.hall.level = 2;
    u.buildings.mine.level = 3;
    u.balances.stone = 777;
    localStorage.setItem("immortal-life.db.v1", JSON.stringify(db));
  });
  await openSettings(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Export/ }).click()]);
  const file = info.outputPath("backup.json");
  await download.saveAs(file);

  // the new device: its own storage
  const ctx = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const fresh = await ctx.newPage();
  await foundSect(fresh, "newphone", { companion: "fox" });
  await skipTutorial(fresh);
  await openSettings(fresh);

  // a damaged file is refused with a reason
  const broken = info.outputPath("broken.json");
  fs.writeFileSync(broken, JSON.stringify({ profile: { username: "x" } }));
  await fresh.locator("[data-import-file]").setInputFiles(broken);
  await expect(fresh.locator("[data-import-error]")).toContainText("damaged");
  await fresh.getByRole("button", { name: /^Cancel/ }).click();

  // the real backup: preview, then confirm
  await fresh.locator("[data-import-file]").setInputFiles(file);
  await expect(fresh.locator("[data-import-preview]")).toContainText("Azure Cloud Sect");
  await expect(fresh.locator("[data-import-preview]")).toContainText("Lv.3");
  await fresh.locator("[data-import-confirm]").click();
  await expect(fresh.getByText(/Restored Azure Cloud Sect/)).toBeVisible();
  expect(await balance(fresh, "stone")).toBe(777);
  await visit(fresh, "mine");
  await expect(fresh.locator('[data-building="mine"]')).toContainText("Lv.3");
  await visit(fresh, "hall");
  await expect(fresh.locator('[data-chronicle-kind="restored"]')).toBeVisible();
  await ctx.close();
});
