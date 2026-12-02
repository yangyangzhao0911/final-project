/**
 * Reward wisps waiting to be shown on the map (proposal-v2 §4): logging water on
 * the Jade Spring Well page queues a flow well → mine; the map plays it the next
 * time it's on screen (or straight away when you log from the Quick Log there).
 */
import type { PlaceId } from "../components/map/layout";

export interface Flow {
  id: number;
  from: PlaceId;
  to: "mine" | "array";
}

let queue: Flow[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

/** At most this many flows wait; older ones are dropped (the map shouldn't replay a whole day). */
export const MAX_QUEUED_FLOWS = 6;

export function queueFlow(from: PlaceId, to: "mine" | "array"): void {
  queue = [...queue, { id: nextId++, from, to }].slice(-MAX_QUEUED_FLOWS);
  listeners.forEach((l) => l());
}

/** Take everything waiting (the map calls this when it can show them). */
export function takeFlows(): Flow[] {
  const out = queue;
  queue = [];
  return out;
}

export function subscribeFlows(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
