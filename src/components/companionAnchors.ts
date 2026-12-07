/**
 * Where worn items sit on each painted companion form (companions/<kind>-<stage>,
 * all 512 × 512). Measured by eye from a gridded contact sheet; values are
 * fractions of the square: [x, y, width].
 *   hat  — centre of the top of the head (the brim rests here), hat width
 *   neck — centre of the neck just under the chin, scarf width
 * The floating paper lantern is placed relative to the head.
 */
import type { CompanionId } from "../game/types";

export type Anchor = [x: number, y: number, w: number];
export interface CompanionAnchors {
  hat: Anchor;
  neck: Anchor;
}

export const COMPANION_ANCHORS: Record<`${CompanionId}-${1 | 2 | 3 | 4 | 5}`, CompanionAnchors> = {
  "fox-1": { hat: [0.33, 0.24, 0.34], neck: [0.32, 0.61, 0.29] },
  "fox-2": { hat: [0.3, 0.26, 0.33], neck: [0.3, 0.62, 0.27] },
  "fox-3": { hat: [0.28, 0.27, 0.32], neck: [0.28, 0.61, 0.26] },
  "fox-4": { hat: [0.25, 0.3, 0.3], neck: [0.25, 0.6, 0.25] },
  "fox-5": { hat: [0.23, 0.31, 0.3], neck: [0.22, 0.59, 0.24] },
  "rabbit-1": { hat: [0.37, 0.36, 0.3], neck: [0.37, 0.6, 0.27] },
  "rabbit-2": { hat: [0.35, 0.38, 0.29], neck: [0.33, 0.6, 0.26] },
  "rabbit-3": { hat: [0.33, 0.38, 0.29], neck: [0.32, 0.6, 0.26] },
  "rabbit-4": { hat: [0.31, 0.36, 0.28], neck: [0.3, 0.58, 0.25] },
  "rabbit-5": { hat: [0.34, 0.32, 0.26], neck: [0.33, 0.53, 0.24] },
  "horse-1": { hat: [0.27, 0.19, 0.3], neck: [0.33, 0.5, 0.25] },
  "horse-2": { hat: [0.27, 0.19, 0.3], neck: [0.33, 0.5, 0.25] },
  "horse-3": { hat: [0.25, 0.21, 0.28], neck: [0.3, 0.5, 0.24] },
  "horse-4": { hat: [0.28, 0.21, 0.27], neck: [0.32, 0.47, 0.23] },
  "horse-5": { hat: [0.3, 0.21, 0.26], neck: [0.33, 0.45, 0.22] },
  "turtle-1": { hat: [0.2, 0.33, 0.3], neck: [0.22, 0.62, 0.22] },
  "turtle-2": { hat: [0.18, 0.36, 0.29], neck: [0.2, 0.62, 0.21] },
  "turtle-3": { hat: [0.16, 0.39, 0.27], neck: [0.18, 0.62, 0.2] },
  "turtle-4": { hat: [0.15, 0.43, 0.26], neck: [0.16, 0.64, 0.2] },
  "turtle-5": { hat: [0.16, 0.42, 0.26], neck: [0.16, 0.62, 0.2] },
};

export function anchorsFor(kind: CompanionId, stage: number): CompanionAnchors {
  const s = Math.min(5, Math.max(1, Math.round(stage))) as 1 | 2 | 3 | 4 | 5;
  return COMPANION_ANCHORS[`${kind}-${s}`];
}
