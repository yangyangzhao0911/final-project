#!/usr/bin/env node
/**
 * npm run art:optimize   — convert art-src/**.png → src/assets/art/<key>.webp
 * npm run art:check      — report coverage and sizes, no conversion
 *
 * Options:
 *   --only <prefix>   only process keys starting with <prefix> (e.g. buildings/)
 *   --force           re-encode even if the output is newer than the source
 *
 * Source naming: art-src/<key>.png, e.g. art-src/buildings/mine-2.png.
 * Chroma key (when the image tool can't make transparency): name the file
 * <key>__key-ff00ff.png (or any 6-digit hex). That color is removed with a soft edge.
 *
 * Runs locally with `sharp`; no network, no services.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { cutSheet } from "./lib/cut-sheet.mjs";
import { keySky } from "./lib/key-sky.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "art-src");
const OUT = path.join(ROOT, "src", "assets", "art");
const catalog = JSON.parse(await fs.readFile(path.join(ROOT, "src", "art", "catalog.json"), "utf8"));
const ASSETS = catalog.assets;

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const force = args.includes("--force");
const onlyIdx = args.indexOf("--only");
const only = onlyIdx >= 0 ? args[onlyIdx + 1] ?? "" : "";

async function walk(dir) {
  let out = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(await walk(p));
    else out.push(p);
  }
  return out;
}

const kb = (n) => Math.round(n / 1024);

/** Remove a key color: distance < 40 → transparent, 40–120 → soft ramp. */
async function chromaKey(input, hex) {
  const kr = parseInt(hex.slice(0, 2), 16);
  const kg = parseInt(hex.slice(2, 4), 16);
  const kbl = parseInt(hex.slice(4, 6), 16);
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const d = Math.hypot(data[i] - kr, data[i + 1] - kg, data[i + 2] - kbl);
    if (d < 40) data[i + 3] = 0;
    else if (d < 120) {
      const a = (d - 40) / 80;
      data[i + 3] = Math.round(data[i + 3] * a);
      // pull the key color out of semi-transparent edge pixels (despill)
      for (let c = 0; c < 3; c++) {
        const k = [kr, kg, kbl][c];
        data[i + c] = Math.max(0, Math.min(255, Math.round((data[i + c] - k * (1 - a)) / Math.max(a, 0.2))));
      }
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
}

async function encode(file, key, entry, keyHex) {
  let img = keyHex ? await chromaKey(file, keyHex) : sharp(file);
  const resized = await img.resize({ width: entry.width, withoutEnlargement: true }).png().toBuffer();
  const limit = entry.maxKB * 1024;
  let best = null;
  for (const quality of [84, 78, 72, 66, 60, 54, 48]) {
    const buf = await sharp(resized).webp({ quality, alphaQuality: 90, effort: 5 }).toBuffer();
    best = { buf, quality };
    if (buf.length <= limit) break;
  }
  const out = path.join(OUT, key + ".webp");
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(out, best.buf);
  const over = best.buf.length > limit;
  console.log(`${over ? "⚠" : "✓"} ${key.padEnd(34)} ${String(kb(best.buf.length)).padStart(4)} KB (q${best.quality}${over ? `, over ${entry.maxKB} KB limit` : ""})`);
}

if (!checkOnly) {
  const sources = (await walk(SRC)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  if (sources.length === 0) console.log(`No source images in ${path.relative(ROOT, SRC)}/ — nothing to convert.`);
  for (const file of sources) {
    const rel = path.relative(SRC, file).split(path.sep).join("/").replace(/\.(png|jpe?g|webp)$/i, "");
    const m = rel.match(/^(.*?)(?:__key-([0-9a-f]{6}))?$/i);
    const key = m[1];
    if (only && !key.startsWith(only)) continue;
    const entry = ASSETS[key];
    if (!entry) {
      console.warn(`✗ ${rel}: not in src/art/catalog.json — check the file name against docs/art-guide.md`);
      continue;
    }
    const out = path.join(OUT, key + ".webp");
    if (!force) {
      try {
        const [s, o] = await Promise.all([fs.stat(file), fs.stat(out)]);
        if (o.mtimeMs >= s.mtimeMs) continue;
      } catch {
        /* output missing → encode */
      }
    }
    await encode(file, key, entry, m[2]);
  }
}

// ---- island base: remove the painted sky so the island sits on the game's own sky ----
if (!checkOnly) {
  const island = path.join(OUT, "map", "island-base.webp");
  try {
    const meta = await sharp(island).metadata();
    if (!meta.hasAlpha || force) {
      const { png, keyedFraction } = await keySky(island);
      const buf = await sharp(png).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toBuffer();
      await fs.writeFile(island, buf);
      console.log(`✓ map/island-base: removed painted sky (${Math.round(keyedFraction * 100)}% of pixels), ${kb(buf.length)} KB`);
    }
  } catch {
    /* no island painting yet */
  }
}

// ---- companions: cut each evolution sheet into five sprites (companions/<id>-1..5) ----
if (!checkOnly) {
  for (const id of ["turtle", "fox", "horse", "rabbit"]) {
    const sheet = path.join(OUT, "pets", `${id}-evolution.webp`);
    let sheetStat;
    try {
      sheetStat = await fs.stat(sheet);
    } catch {
      continue; // sheet not added yet
    }
    const first = path.join(OUT, "companions", `${id}-1.webp`);
    if (!force) {
      try {
        if ((await fs.stat(first)).mtimeMs >= sheetStat.mtimeMs) continue;
      } catch {
        /* not cut yet */
      }
    }
    const parts = await cutSheet(sheet);
    await fs.mkdir(path.join(OUT, "companions"), { recursive: true });
    for (let i = 0; i < parts.length; i++) {
      const key = `companions/${id}-${i + 1}`;
      const entry = ASSETS[key];
      if (!entry) continue;
      const buf = await sharp(parts[i]).resize({ width: entry.width }).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toBuffer();
      await fs.writeFile(path.join(OUT, key + ".webp"), buf);
      console.log(`✓ ${key.padEnd(34)} ${String(kb(buf.length)).padStart(4)} KB (cut from pets/${id}-evolution)`);
    }
  }
}

// ---- report ----
const outputs = (await walk(OUT)).filter((f) => f.endsWith(".webp"));
let total = 0;
const present = new Set();
const problems = [];
for (const f of outputs) {
  const key = path.relative(OUT, f).split(path.sep).join("/").replace(/\.webp$/, "");
  const size = (await fs.stat(f)).size;
  total += size;
  present.add(key);
  if (!ASSETS[key]) problems.push(`unknown file src/assets/art/${key}.webp (not in catalog)`);
  else if (size > ASSETS[key].maxKB * 1024) problems.push(`${key} is ${kb(size)} KB, limit ${ASSETS[key].maxKB} KB`);
}
const groups = {};
for (const [key, e] of Object.entries(ASSETS)) {
  groups[e.group] ??= { done: 0, total: 0 };
  groups[e.group].total++;
  if (present.has(key)) groups[e.group].done++;
}
console.log(`\nArt coverage: ${present.size}/${Object.keys(ASSETS).length} · ${kb(total)} KB of ${catalog.budgetKB} KB budget`);
console.log(Object.entries(groups).map(([g, v]) => `${g} ${v.done}/${v.total}`).join(" · "));
if (total > catalog.budgetKB * 1024) problems.push(`total ${kb(total)} KB exceeds budget ${catalog.budgetKB} KB`);
if (problems.length) {
  console.log("\nProblems:\n- " + problems.join("\n- "));
  process.exitCode = 1;
}
