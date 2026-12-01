import { useCallback } from "react";
import { newRequestId } from "../api/backend";
import type { Category, RecordResult } from "../game/types";
import { BUILDING, RESOURCE, type Bi } from "../i18n";
import { useGameState } from "./GameContext";

/**
 * Save a habit record with the reward toast. Shared by the Training Grounds, each
 * habit's place and the Quick Log, so they all behave the same (and all count for
 * the tutorial through markRecorded).
 */
export function useSaveRecord() {
  const { backend, run, markRecorded } = useGameState();
  return useCallback(
    async (category: Category, mode: "add" | "set", amount: number) => {
      const r = await run(() => backend.saveDailyRecord({ requestId: newRequestId(), category, mode, amount }), rewardMessage);
      if (r) markRecorded();
      return r;
    },
    [backend, run, markRecorded],
  );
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
