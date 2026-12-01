import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { cutSheet, figureBlobs, figureRanges } from "../scripts/lib/cut-sheet.mjs";

const ROOT = path.resolve(__dirname, "..");

describe("companion sheet cutter", () => {
  it("splits columns into five figures and merges sparkles into their neighbour", () => {
    // five figures, a faint column (1 px, ignored) and a small sparkle (3 px) right of the last figure
    const profile = [0, 9, 9, 0, 1, 9, 9, 0, 0, 9, 9, 0, 0, 9, 9, 0, 0, 9, 9, 0, 3, 0];
    const r = figureRanges(profile, 5)!;
    expect(r).toEqual([[1, 3], [5, 7], [9, 11], [13, 15], [17, 21]]);
  });

  it("finds overlapping figures as separate blobs", () => {
    // two blobs that share columns but don't touch
    const w = 6;
    const h = 4;
    const mask = new Uint8Array([
      1, 1, 1, 0, 0, 0,
      0, 0, 0, 0, 0, 0,
      0, 1, 1, 1, 1, 1,
      0, 0, 0, 0, 0, 0,
    ]);
    const grid = figureBlobs(mask, w, h, 2)!;
    expect(grid[0]).not.toBe(grid[2 * w + 1]);
  });

  for (const id of ["turtle", "fox", "horse", "rabbit"]) {
    const sheet = path.join(ROOT, `src/assets/art/pets/${id}-evolution.webp`);
    it.skipIf(!fs.existsSync(sheet))(`cuts the ${id} sheet into 5 framed forms`, async () => {
      const parts = await cutSheet(sheet);
      expect(parts).toHaveLength(5);
      const areas: number[] = [];
      for (const p of parts) {
        const { data, info } = await sharp(p).raw().toBuffer({ resolveWithObject: true });
        expect(info.width).toBe(512);
        let n = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 24) n++;
        areas.push(n);
      }
      // every form fills a good part of its frame (nothing tiny, nothing cut off to a sliver)
      for (const a of areas) expect(a / (512 * 512)).toBeGreaterThan(0.12);
    }, 30_000);
  }
});
