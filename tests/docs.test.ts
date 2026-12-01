import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), "utf8");

/** Guards against a project doc being emptied or losing its key sections by accident. */
describe("project docs", () => {
  const required: Record<string, string[]> = {
    "HANDOFF.md": ["## 1. Project constraints", "## 6. Collaboration protocol", "## 8. Task board", "## 11. Status log"],
    "README.md": ["## Run it", "npm install", "npm run dev"],
    "AGENTS.md": ["HANDOFF.md"],
    "CLAUDE.md": ["HANDOFF.md"],
    "docs/proposal-v2.md": ["## 3. The main page", "## 9. Delivery plan"],
    "docs/art-guide.md": ["## 2. Style blocks", "## 13. Checklist"],
  };
  for (const [file, headings] of Object.entries(required)) {
    it(`${file} is intact`, () => {
      const text = read(file);
      expect(text.length, `${file} looks empty`).toBeGreaterThan(300);
      for (const h of headings) expect(text, `${file} is missing "${h}"`).toContain(h);
    });
  }
});
