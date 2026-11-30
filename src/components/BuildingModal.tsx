import { newRequestId } from "../api/backend";
import { BUILDING, ERRORS, RESOURCE } from "../i18n";
import { MAX_LEVEL, SCALE, bonusPct, upgradeBlock, upgradeCost } from "../game/rules";
import type { BuildingType } from "../game/types";
import { useGameState } from "../state/GameContext";
import { Button, Modal, RESOURCE_ICON } from "./ui";

export function BuildingModal({ building, onClose }: { building: BuildingType | null; onClose: () => void }) {
  const { state, backend, run } = useGameState();
  if (!building) return null;
  const info = BUILDING[building];
  const b = state.buildings[building];
  const levels = { hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level };
  const cost = upgradeCost(building, b.level);
  const block = upgradeBlock(building, levels, state.balances);
  const stores = building === "mine" || building === "array";
  const res = building === "mine" ? "stone" : "qi";
  const pendingWhole = Math.floor(b.pendingScaled / SCALE);
  const pendingFrac = (b.pendingScaled % SCALE) / SCALE;

  const claim = () =>
    run(
      () => backend.claimBuildingRewards(newRequestId(), building as "mine" | "array"),
      (r) => (r.claimed > 0 ? { zh: `领取了 ${r.claimed} ${RESOURCE[res].zh}`, en: `Claimed ${r.claimed} ${RESOURCE[res].en}` } : null),
    );
  const upgrade = () =>
    run(
      () => backend.upgradeBuilding(newRequestId(), building),
      (r) => ({ zh: `${info.zh} 升至 ${r.level} 级！`, en: `${info.en} is now level ${r.level}!` }),
    );

  return (
    <Modal open onClose={onClose} label={info.en}>
      <div className="mb-1 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl font-black text-ink-900">{info.zh}</h2>
          <div className="text-sm text-ink-700">{info.en}</div>
        </div>
        <span className="rounded-full bg-gold-300 px-3 py-1 text-sm font-bold text-ink-900">
          Lv.{b.level}
          <span className="font-normal opacity-70">/{MAX_LEVEL}</span>
        </span>
      </div>
      <p className="mb-4 text-sm text-ink-800">
        {info.desc.zh}
        <br />
        <span className="text-ink-700/80">{info.desc.en}</span>
      </p>

      {stores && (
        <div className="mb-4 rounded-2xl bg-jade-50 p-4">
          <div className="text-sm font-semibold text-jade-900">
            待领取 <span className="font-normal opacity-70">Ready to claim</span>
          </div>
          <div className="my-1 flex items-baseline gap-2">
            <span className="text-3xl font-black tabular-nums text-jade-700">
              {RESOURCE_ICON[res]} {pendingWhole}
            </span>
            {pendingFrac > 0 && <span className="text-xs text-jade-900/70">(+{pendingFrac.toFixed(2)} 累积中 accumulating)</span>}
          </div>
          <div className="mb-3 text-xs text-jade-900/80">
            当前加成 +{bonusPct(building, b.level)}% · Current bonus on new rewards
          </div>
          <Button kind="secondary" className="w-full" onClick={claim} disabled={pendingWhole <= 0}>
            {pendingWhole > 0 ? `领取 Claim ${pendingWhole}` : "暂无可领取 Nothing yet — go log practice"}
          </Button>
        </div>
      )}

      {building === "hall" && (
        <div className="mb-4 rounded-2xl bg-paper-100 p-3 text-sm">
          灵石矿和聚灵阵最高可到 Lv.{Math.min(MAX_LEVEL, b.level + 1)}。
          <span className="text-ink-700/80"> Mine and array can reach Lv.{Math.min(MAX_LEVEL, b.level + 1)}.</span>
        </div>
      )}

      <div className="rounded-2xl border border-paper-200 p-4">
        <div className="mb-2 text-sm font-semibold">
          升级 <span className="font-normal opacity-70">Upgrade</span>
        </div>
        {cost ? (
          <>
            <div className="mb-2 flex flex-wrap gap-2 text-sm">
              {cost.stone > 0 && (
                <span className={state.balances.stone >= cost.stone ? "" : "text-cinnabar-600"}>
                  💎 {cost.stone} <span className="opacity-60">/ {state.balances.stone}</span>
                </span>
              )}
              {cost.qi > 0 && (
                <span className={state.balances.qi >= cost.qi ? "" : "text-cinnabar-600"}>
                  ✨ {cost.qi} <span className="opacity-60">/ {state.balances.qi}</span>
                </span>
              )}
            </div>
            {stores && (
              <div className="mb-2 text-xs text-ink-700">
                Lv.{b.level + 1}: 新奖励 +{bonusPct(building, b.level + 1)}%（只影响之后的记录） · future rewards only
              </div>
            )}
            {block && (
              <div className="mb-2 text-xs text-cinnabar-600">
                {ERRORS[block].zh} · {ERRORS[block].en}
                {block === "insufficient" && stores && pendingWhole > 0 && " — 先领取 claim first?"}
              </div>
            )}
            <Button className="w-full" onClick={upgrade} disabled={!!block}>
              升至 Lv.{b.level + 1} · Upgrade
            </Button>
          </>
        ) : (
          <div className="text-sm text-jade-700">已达最高等级 · Max level reached ✨</div>
        )}
      </div>
    </Modal>
  );
}
