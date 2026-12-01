import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import catalog from "../src/art/catalog.json";
import { ART_CATALOG, artUrl, availableArtKeys } from "../src/art";

const ROOT = path.resolve(__dirname, "..");
const ART_DIR = path.join(ROOT, "src/assets/art");

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

describe("art catalog", () => {
  it("lists exactly the assets in the art-guide checklist", () => {
    const guide = fs.readFileSync(path.join(ROOT, "docs/art-guide.md"), "utf8");
    const checklist = guide.slice(guide.indexOf("## 13. Checklist"));
    const keys = new Set(
      [...checklist.matchAll(/\[[ xX]\] `([^`]+)`/g)].map((m) => (m[1].includes("/") ? m[1] : `achievements/${m[1]}`)),
    );
    expect([...keys].sort()).toEqual(Object.keys(catalog.assets).sort());
  });

  it("has sane sizes", () => {
    for (const [key, e] of Object.entries(ART_CATALOG)) {
      expect(key).toMatch(/^[a-z]+\/[a-z0-9-]+$/);
      expect(e.width).toBeGreaterThanOrEqual(128);
      expect(e.maxKB).toBeGreaterThan(0);
    }
  });
});

describe("art files in src/assets/art", () => {
  const files = walk(ART_DIR).filter((f) => !f.endsWith(".gitkeep"));

  it("are optimized WebP files with catalog names", () => {
    for (const f of files) {
      const rel = path.relative(ART_DIR, f).split(path.sep).join("/");
      expect(rel, `${rel} must be .webp — run npm run art:optimize`).toMatch(/\.webp$/);
      const key = rel.replace(/\.webp$/, "");
      expect(ART_CATALOG[key], `${rel} is not in src/art/catalog.json`).toBeDefined();
    }
  });

  it("stay within per-file limits and the total budget", () => {
    let total = 0;
    for (const f of files.filter((x) => x.endsWith(".webp"))) {
      const key = path.relative(ART_DIR, f).split(path.sep).join("/").replace(/\.webp$/, "");
      const size = fs.statSync(f).size;
      total += size;
      expect(size, `${key} is ${Math.round(size / 1024)} KB`).toBeLessThanOrEqual(ART_CATALOG[key].maxKB * 1024);
    }
    expect(total).toBeLessThanOrEqual(catalog.budgetKB * 1024);
  });

  it("are picked up automatically by the game", () => {
    const keys = files.filter((f) => f.endsWith(".webp")).map((f) => path.relative(ART_DIR, f).split(path.sep).join("/").replace(/\.webp$/, ""));
    expect(availableArtKeys().sort()).toEqual(keys.sort());
    for (const k of keys) expect(artUrl(k)).toBeTruthy();
    expect(artUrl("buildings/does-not-exist")).toBeNull();
  });
});
