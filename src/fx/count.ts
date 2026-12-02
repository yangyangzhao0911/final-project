/** How many reward icons fly for an amount: a few for small rewards, never a flood. */
export function iconCount(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.max(3, Math.min(12, Math.ceil(amount / 3)));
}
