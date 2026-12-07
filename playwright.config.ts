import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (F9): play the real game in a browser.
 *   npm run e2e            builds, serves dist/ on :4173 and runs every spec
 * First time on a new machine: npx playwright install chromium
 * Specs tagged @phone also run on a phone-sized screen.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4173/",
    trace: "off",
    screenshot: "only-on-failure",
    timezoneId: "America/Detroit",
  },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173/",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "phone", grep: /@phone/, use: { ...devices["Pixel 7"] } },
  ],
});
