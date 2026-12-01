/**
 * Cut a companion evolution sheet (five figures left → right on a transparent
 * background) into five separate sprites. Pure helpers are exported for tests.
 */
import sharp from "sharp";

/**
 * Given a per-column ink profile (number of inked pixels in each column), return
 * `count` [start, end) column ranges. Splits at every empty column, then merges
 * the piece with the least ink (a sparkle, a wisp, a stray tail tip) into its
 * nearest neighbour until `count` pieces remain. Null if there are too few pieces.
 */
export function figureRanges(profile, count = 5, minInk = 2) {
  const runs = [];
  let start = -1;
  for (let x = 0; x <= profile.length; x++) {
    const on = x < profile.length && profile[x] > minInk;
    if (on && start < 0) start = x;
    if (!on && start >= 0) {
      let mass = 0;
      for (let k = start; k < x; k++) mass += profile[k];
      runs.push({ a: start, b: x, mass });
      start = -1;
    }
  }
  if (runs.length < count) return null;
  while (runs.length > count) {
    let i = 0;
    for (let k = 1; k < runs.length; k++) if (runs[k].mass < runs[i].mass) i = k;
    const gapL = i > 0 ? runs[i].a - runs[i - 1].b : Infinity;
    const gapR = i < runs.length - 1 ? runs[i + 1].a - runs[i].b : Infinity;
    const j = gapL <= gapR ? i - 1 : i + 1;
    const [lo, hi] = j < i ? [j, i] : [i, j];
    runs.splice(lo, 2, { a: runs[lo].a, b: runs[hi].b, mass: runs[lo].mass + runs[hi].mass });
  }
  return runs.map((r) => [r.a, r.b]);
}

/**
 * Fallback when figures touch: split at the emptiest column near each expected
 * boundary (figures are evenly spread across the inked span).
 */
export function splitByMinima(profile, count = 5, window = 0.12) {
  // ignore faint specks: a column counts as inked with more than 2 inked pixels
  const first = profile.findIndex((v) => v > 2);
  let last = profile.length - 1;
  while (last > 0 && profile[last] <= 2) last--;
  if (first < 0) return null;
  const span = last - first + 1;
  const cuts = [];
  for (let k = 1; k < count; k++) {
    const guess = first + (k * span) / count;
    const lo = Math.max(first + 1, Math.round(guess - window * span));
    const hi = Math.min(last - 1, Math.round(guess + window * span));
    let best = lo;
    for (let x = lo; x <= hi; x++) {
      if (profile[x] < profile[best] || (profile[x] === profile[best] && Math.abs(x - guess) < Math.abs(best - guess))) best = x;
    }
    cuts.push(Math.max(best, (cuts[cuts.length - 1] ?? first) + 1));
  }
  const edges = [first, ...cuts, last + 1];
  return Array.from({ length: count }, (_, i) => [edges[i], edges[i + 1]]);
}

/**
 * For sheets where figures overlap side by side: label connected blobs on a
 * downscaled alpha mask, keep the `count` biggest as figures (left → right) and
 * attach every smaller blob (sparkles, wisps) to the nearest figure.
 * Returns a label grid (cell → figure index or -1) or null if it can't find enough figures.
 */
export function figureBlobs(mask, w, h, count = 5) {
  const label = new Int32Array(w * h).fill(-1);
  const blobs = [];
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || label[start] >= 0) continue;
    const id = blobs.length;
    const stack = [start];
    label[start] = id;
    let area = 0;
    let sx = 0;
    let sy = 0;
    while (stack.length) {
      const c = stack.pop();
      area++;
      const cx = c % w;
      const cy = (c / w) | 0;
      sx += cx;
      sy += cy;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (mask[n] && label[n] < 0) {
          label[n] = id;
          stack.push(n);
        }
      }
    }
    blobs.push({ id, area, cx: sx / area, cy: sy / area });
  }
  const big = [...blobs].sort((a, b) => b.area - a.area).slice(0, count);
  if (big.length < count || big[count - 1].area < 0.02 * big[0].area) return null;
  big.sort((a, b) => a.cx - b.cx);
  const figureOf = new Map(big.map((b, i) => [b.id, i]));
  for (const b of blobs) {
    if (figureOf.has(b.id)) continue;
    let best = 0;
    for (let i = 1; i < big.length; i++) {
      if (Math.hypot(big[i].cx - b.cx, big[i].cy - b.cy) < Math.hypot(big[best].cx - b.cx, big[best].cy - b.cy)) best = i;
    }
    figureOf.set(b.id, best);
  }
  const out = new Int32Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) if (label[i] >= 0) out[i] = figureOf.get(label[i]);
  return out;
}

/**
 * Returns five PNG buffers (size × size), each figure scaled to fill its frame and
 * bottom-aligned (the UI shows growth by drawing later forms larger).
 */
export async function cutSheet(input, { count = 5, size = 512, alphaMin = 24 } = {}) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const alpha = (x, y) => data[(y * W + x) * 4 + 3];
  const profile = Array.from({ length: W }, (_, x) => {
    let n = 0;
    for (let y = 0; y < H; y++) if (alpha(x, y) > alphaMin) n++;
    return n;
  });
  let ranges = figureRanges(profile, count);
  if (!ranges) {
    const blobs = await cutByBlobs(data, W, H, count, alphaMin);
    if (blobs) return placeFigures(blobs, size);
  }
  if (!ranges) ranges = splitByMinima(profile, count);
  if (!ranges) ranges = Array.from({ length: count }, (_, i) => [Math.floor((i * W) / count), Math.floor(((i + 1) * W) / count)]);
  const boxes = ranges.map(([x0, x1]) => {
    let y0 = H;
    let y1 = 0;
    for (let y = 0; y < H; y++)
      for (let x = x0; x < x1; x++)
        if (alpha(x, y) > alphaMin) {
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
          break;
        }
    if (y0 > y1) return { x0, x1, y0: 0, y1: H }; // empty segment: keep it whole rather than fail
    return { x0, x1, y0, y1: y1 + 1 };
  });
  const out = [];
  for (const b of boxes) {
    const scale = (size * 0.94) / Math.max(b.x1 - b.x0, b.y1 - b.y0);
    const w = Math.max(1, Math.round((b.x1 - b.x0) * scale));
    const h = Math.max(1, Math.round((b.y1 - b.y0) * scale));
    const fig = await sharp(input).extract({ left: b.x0, top: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }).resize(w, h).png().toBuffer();
    const canvas = await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: fig, left: Math.round((size - w) / 2), top: Math.round(size * 0.97 - h) }])
      .png()
      .toBuffer();
    out.push(canvas);
  }
  return out;
}

/** Cut figures by connected blobs; returns [{ png, w, h }] at full resolution, or null. */
async function cutByBlobs(data, W, H, count, alphaMin) {
  const k = 4; // work on a 1/4-size grid for speed
  const w = Math.ceil(W / k);
  const h = Math.ceil(H / k);
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > alphaMin) mask[((y / k) | 0) * w + ((x / k) | 0)] = 1;
  const grid = figureBlobs(mask, w, h, count);
  if (!grid) return null;
  const figs = [];
  for (let f = 0; f < count; f++) {
    let x0 = W;
    let y0 = H;
    let x1 = 0;
    let y1 = 0;
    for (let gy = 0; gy < h; gy++)
      for (let gx = 0; gx < w; gx++)
        if (grid[gy * w + gx] === f) {
          x0 = Math.min(x0, gx * k);
          y0 = Math.min(y0, gy * k);
          x1 = Math.max(x1, Math.min(W, (gx + 1) * k));
          y1 = Math.max(y1, Math.min(H, (gy + 1) * k));
        }
    const cw = x1 - x0;
    const ch = y1 - y0;
    const buf = Buffer.alloc(cw * ch * 4);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const src = (y * W + x) * 4;
        const dst = ((y - y0) * cw + (x - x0)) * 4;
        const mine = grid[((y / k) | 0) * w + ((x / k) | 0)] === f;
        buf[dst] = data[src];
        buf[dst + 1] = data[src + 1];
        buf[dst + 2] = data[src + 2];
        buf[dst + 3] = mine ? data[src + 3] : 0;
      }
    figs.push({ png: await sharp(buf, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer(), w: cw, h: ch });
  }
  return figs;
}

/** Same layout as cutSheet: each figure fills its frame, bottom-centred on a square canvas. */
async function placeFigures(figs, size) {
  const out = [];
  for (const f of figs) {
    const scale = (size * 0.94) / Math.max(f.w, f.h);
    const w = Math.max(1, Math.round(f.w * scale));
    const h = Math.max(1, Math.round(f.h * scale));
    const fig = await sharp(f.png).resize(w, h).png().toBuffer();
    out.push(
      await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: fig, left: Math.round((size - w) / 2), top: Math.round(size * 0.97 - h) }])
        .png()
        .toBuffer(),
    );
  }
  return out;
}
