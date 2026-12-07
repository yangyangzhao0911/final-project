import { useState } from "react";
import { newRequestId } from "../api/backend";
import { flyIcons, hudTarget, snapshot, type Origin } from "../fx/flight";
import { buzz, chime } from "../fx/sound";
import { UpgradeReveal } from "./UpgradeReveal";
import { BUILDING, ERRORS, RESOURCE } from "../i18n";
import { MAX_LEVEL, SCALE, bonusPct, upgradeBlock, upgradeCost } from "../game/rules";
import type { BuildingType } from "../game/types";
import { useGameState } from "../state/GameContext";
import { Button, L, ResIcon } from "./ui";

/**
 * Claim and upgrade one building. Shown on the Mine and Qi Array place pages and
 * (for all three buildings) in the Sect Hall. `heading` adds the name and level.
 */
export function BuildingPanel({ building, heading = false }: { building: BuildingType; heading?: boolean }) {
  const { state, backend, run } = useGameState();
  const info = BUILDING[building];
  const b = state.buildings[building];
  const levels = { hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level };
  const cost = upgradeCost(building, b.level);
  const block = upgradeBlock(building, levels, state.balances);
  const stores = building === "mine" || building === "array";
  const res = building === "mine" ? "stone" : "qi";
  const pendingWhole = Math.floor(b.pendingScaled / SCALE);
  const pendingFrac = (b.pendingScaled % SCALE) / SCALE;
  const capLevel = Math.min(MAX_LEVEL, b.level + 1);

  const [revealTo, setRevealTo] = useState<number | null>(null);
  const claim = async (el: Element) => {
    const origin = snapshot(el);
    const r = await run(
      () => backend.claimBuildingRewards(newRequestId(), building as "mine" | "array"),
      (r) => (r.claimed > 0 ? { en: `Claimed ${r.claimed} ${RESOURCE[res].en}`, zh: `领取了 ${r.claimed} ${RESOURCE[res].zh}` } : null),
    );
    if (r && r.claimed > 0) claimFx(origin, res, r.claimed);
  };
  const upgrade = async () => {
    // no toast: the reveal itself announces the new level (and is labelled for screen readers)
    const r = await run(() => backend.upgradeBuilding(newRequestId(), building));
    if (r) setRevealTo(r.level);
  };

  return (
    <div data-building={building}>
      <div className="mb-1 flex items-start justify-between gap-2">
        {heading ? (
          <h3 className="font-serif text-xl font-black text-ink-900">
            <L t={info} zhClassName="font-sans text-sm" />
          </h3>
        ) : (
          <span />
        )}
        <span className="shrink-0 rounded-full bg-gold-300 px-3 py-1 text-sm font-bold text-ink-900">
          Lv.{b.level}
          <span className="font-normal opacity-70">/{MAX_LEVEL}</span>
        </span>
      </div>
      <L block className="mb-4 text-sm text-ink-800" zhClassName="text-ink-700" t={info.desc} />

      {stores && (
        <div className="mb-4 rounded-2xl bg-jade-50 p-4">
          <div className="text-sm font-semibold text-jade-900">
            <L t={{ en: "Ready to claim", zh: "待领取" }} />
          </div>
          <div className="my-1 flex items-baseline gap-2">
            <span className="text-3xl font-black tabular-nums text-jade-700">
              <ResIcon r={res} size="1em" /> {pendingWhole}
            </span>
            {pendingFrac > 0 && <span className="text-xs text-jade-900/70">(+{pendingFrac.toFixed(2)} accumulating)</span>}
          </div>
          <div className="mb-3 text-xs text-jade-900/80">
            Current bonus on new rewards (当前加成): +{bonusPct(building, b.level)}%
          </div>
          <Button kind="secondary" className={`w-full !whitespace-normal text-center ${state.onboarding.tutorialStep === 3 && pendingWhole > 0 ? "tutorial-target" : ""}`} onClick={(e) => void claim(e.currentTarget)} disabled={pendingWhole <= 0}>
            {pendingWhole > 0 ? `Claim ${pendingWhole} (领取)` : "Nothing yet — go log practice (暂无可领取)"}
          </Button>
        </div>
      )}

      {building === "hall" && (
        <div className="mb-4 rounded-2xl bg-paper-100 p-3 text-sm">
          <L block zhClassName="text-ink-700" t={{ en: `Mine and array can reach Lv.${capLevel}.`, zh: `灵石矿和聚灵阵最高可到 ${capLevel} 级。` }} />
        </div>
      )}

      <div className="rounded-2xl border border-paper-200 p-4">
        <div className="mb-2 text-sm font-semibold">
          <L t={{ en: "Upgrade", zh: "升级" }} />
        </div>
        {cost ? (
          <>
            <div className="mb-2 flex flex-wrap gap-2 text-sm">
              {cost.stone > 0 && (
                <span className={state.balances.stone >= cost.stone ? "" : "text-cinnabar-600"}>
                  <ResIcon r="stone" /> {cost.stone} <span className="opacity-60">/ {state.balances.stone}</span>
                </span>
              )}
              {cost.qi > 0 && (
                <span className={state.balances.qi >= cost.qi ? "" : "text-cinnabar-600"}>
                  <ResIcon r="qi" /> {cost.qi} <span className="opacity-60">/ {state.balances.qi}</span>
                </span>
              )}
            </div>
            {stores && (
              <div className="mb-2 text-xs text-ink-700">
                Lv.{b.level + 1}: +{bonusPct(building, b.level + 1)}% on future rewards only{" "}
                <span lang="zh" className="opacity-70">
                  (只影响之后的记录)
                </span>
              </div>
            )}
            {block && (
              <div className="mb-2 text-xs text-cinnabar-600">
                <L t={ERRORS[block]} />
                {block === "insufficient" && stores && pendingWhole > 0 && " — claim first?"}
              </div>
            )}
            <Button className={`w-full ${state.onboarding.tutorialStep === 4 && !block ? "tutorial-target" : ""}`} onClick={upgrade} disabled={!!block}>
              Upgrade to Lv.{b.level + 1} (升级)
            </Button>
          </>
        ) : (
          <div className="text-sm text-jade-700">Max level reached ✨ (已达最高等级)</div>
        )}
      </div>
      {revealTo !== null && <UpgradeReveal building={building} to={revealTo} onClose={() => setRevealTo(null)} />}
    </div>
  );
}

/** Claimed rewards burst from the button into the HUD counter, with a chime. */
export function claimFx(origin: Origin, resource: "stone" | "qi", amount: number) {
  flyIcons(origin, hudTarget(resource), resource, amount);
  chime();
  buzz();
}
