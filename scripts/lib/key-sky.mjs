/**
 * Remove a painted sky from an opaque background image (e.g. map/island-base):
 * flood-fill from the image border through sky-coloured pixels (compared with the
 * sky colour sampled at each row's left/right edges), make them transparent, and
 * feather the outline so the island sits cleanly on the game's own sky.
 * Water inside the island is never reached because the fill starts at the border.
 */
import sharp from "sharp";

export async function keySky(input, { threshold = 34, soft = 26 } = {}) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  // reference sky colour per row: average of the 4 outermost pixels on both sides
  const ref = new Float32Array(H * 3);
  for (let y = 0; y < H; y++) {
    let r = 0, g = 0, b = 0;
    for (const x of [0, 1, 2, 3, W - 4, W - 3, W - 2, W - 1]) {
      const i = (y * W + x) * 4;
      r += data[i]; g += data[i + 1]; b += data[i + 2];
    }
    ref[y * 3] = r / 8; ref[y * 3 + 1] = g / 8; ref[y * 3 + 2] = b / 8;
  }
  const dist = (x, y) => {
    const i = (y * W + x) * 4;
    return Math.hypot(data[i] - ref[y * 3], data[i + 1] - ref[y * 3 + 1], data[i + 2] - ref[y * 3 + 2]);
  };
  const sky = new Uint8Array(W * H);
  const stack = [];
  const push = (x, y) => {
    const k = y * W + x;
    if (!sky[k] && dist(x, y) < threshold) {
      sky[k] = 1;
      stack.push(k);
    }
  };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (stack.length) {
    const k = stack.pop();
    const x = k % W;
    const y = (k / W) | 0;
    if (x > 0) push(x - 1, y);
    if (x < W - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < H - 1) push(x, y + 1);
  }
  // pass 2 (top half only, where hazy sky shows between the back-rim trees): grow the keyed
  // region into light, blue-dominant pixels. The waterfall and pond are never in reach.
  const yMax = Math.round(H * 0.5);
  const skyish = (x, y) => {
    const i = (y * W + x) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    return b > 205 && g > 180 && r > 120 && b - r > 28 && b >= g - 6;
  };
  const grow = [];
  for (let k = 0; k < W * yMax; k++) if (sky[k]) grow.push(k);
  while (grow.length) {
    const k = grow.pop();
    const x = k % W;
    const y = (k / W) | 0;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= yMax) continue;
      const n = ny * W + nx;
      if (!sky[n] && skyish(nx, ny)) {
        sky[n] = 1;
        grow.push(n);
      }
    }
  }

  let keyed = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const i = k * 4;
      if (sky[k]) {
        data[i + 3] = 0;
        keyed++;
        continue;
      }
      // feather pixels touching the keyed sky by how sky-like they are
      const near = (x > 0 && sky[k - 1]) || (x < W - 1 && sky[k + 1]) || (y > 0 && sky[k - W]) || (y < H - 1 && sky[k + W]);
      if (near) {
        const d = dist(x, y);
        const a = Math.max(0, Math.min(1, (d - threshold) / soft));
        data[i + 3] = Math.round(255 * Math.max(a, 0.35));
      }
    }
  const png = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  return { png, keyedFraction: keyed / (W * H) };
}
