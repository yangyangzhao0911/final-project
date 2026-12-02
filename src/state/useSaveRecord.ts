import { useCallback } from "react";
import { newRequestId } from "../api/backend";
import { habitPlace } from "../components/map/places";
import { RESOURCE_EMOJI, floatText, flyIcons, hudTarget, pulse, snapshot, type Origin } from "../fx/flight";
import { queueFlow } from "../fx/flows";
import { pluck } from "../fx/sound";
import type { Category, RecordResult } from "../game/types";
import { BUILDING, RESOURCE, type Bi } from "../i18n";
import { useGameState } from "./GameContext";

/**
 * Save a habit record with the reward toast. Shared by the Training Grounds, each
 * habit's place and the Quick Log, so they all behave the same (and all count for
 * the tutorial through markRecorded).
 *
 * Game feel (V6): pass the tapped button as `origin` for a "+N" float; wallet
 * rewards fly into the HUD, Mine/Array rewards are queued as wisps for the map.
 */
export function useSaveRecord() {
  const { backend, run, markRecorded } = useGameState();
  return useCallback(
    async (category: Category, mode: "add" | "set", amount: number, originEl?: Element | null) => {
      const origin = snapshot(originEl ?? null);
      const r = await run(() => backend.saveDailyRecord({ requestId: newRequestId(), category, mode, amount }), rewardMessage);
      if (r) {
        markRecorded();
        if (originEl?.isConnected) pulse(originEl); // the button presses in like a stamp
        rewardFx(r, origin);
      }
      return r;
    },
    [backend, run, markRecorded],
  );
}

let plucks = 0;
/** The float / flight / wisp for a saved record (also used by the Seclusion Timer). */
export function rewardFx(r: RecordResult, origin: Origin) {
  if (r.gainedScaled <= 0) return;
  const whole = r.gainedScaled / 100;
  floatText(origin, `+${whole.toFixed(r.gainedScaled % 100 ? 1 : 0)} ${RESOURCE_EMOJI[r.resource]}`);
  pluck(plucks++);
  if (r.destination === "wallet") flyIcons(origin, hudTarget(r.resource), r.resource, whole);
  else queueFlow(habitPlace(r.category), r.destination);
}

export function rewardMessage(r: RecordResult): Bi {
  if (r.baseIncrement <= 0) return { en: "Saved (today's reward for this was already earned)", zh: "已保存（今日该项奖励已领取）" };
  const amount = (r.gainedScaled / 100).toFixed(r.gainedScaled % 100 ? 1 : 0);
  const dest =
    r.destination === "wallet"
      ? { en: "your wallet", zh: "背包" }
      : { en: BUILDING[r.destination].en + " (to claim)", zh: BUILDING[r.destination].zh + "（待领取）" };
  return {
    en: `+${amount} ${RESOURCE[r.resource].en} → ${dest.en}`,
    zh: `+${amount} ${RESOURCE[r.resource].zh} → ${dest.zh}`,
  };
}
