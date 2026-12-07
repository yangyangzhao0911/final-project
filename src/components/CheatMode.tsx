import { useState } from "react";
import { MAX_LEVEL, REALMS, cheatLevels, companionStage } from "../game/rules";
import type { BuildingType } from "../game/types";
import { BUILDING, CHEAT, REALM, levelsSet } from "../i18n";
import { Companion } from "./Companion";
import { bell } from "../fx/sound";
import { useGameState } from "../state/GameContext";
import { BuildingPath } from "./BuildingPath";
import { L } from "./L";
import { Button, Modal } from "./ui";

/**
 * Cheat mode (owner request): a button in the upper right, under the resources,
 * that opens a sheet to set building levels instantly — "max out everything" for
 * demos, or tap any level on a building's level path. Uses backend.demo, so it only
 * exists in the local (demo) backend.
 */
export function CheatMode() {
  const { state, backend, run } = useGameState();
  const [open, setOpen] = useState(false);
  if (!backend.demo) return null;
  const levels = { hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level };
  const apply = async (next: Record<BuildingType, number>) => {
    const r = await run(async () => {
      await backend.demo!.setBuildingLevels(next);
      return true;
    }, () => levelsSet);
    if (r && next.hall > levels.hall) bell();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-2 top-[3.6rem] z-40 flex min-h-[36px] items-center gap-1 rounded-full border-2 border-[#3b2a20] bg-[#2b2f55] px-3 text-xs font-bold text-gold-300 shadow-md hover:bg-[#3d3566] sm:right-3 sm:top-[4.1rem]"
        aria-label={`${CHEAT.title.en} (${CHEAT.title.zh})`}
        data-cheat-button
      >
        <span aria-hidden>⚡</span> {CHEAT.button.en} <span lang="zh" className="font-normal opacity-80">({CHEAT.button.zh})</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} label="Cheat mode">
        <div data-cheat-sheet>
          <h2 className="mb-1 font-serif text-xl font-black">
            ⚡ <L t={CHEAT.title} zhClassName="font-sans text-sm" />
          </h2>
          <L block className="mb-3 text-xs text-ink-700" t={CHEAT.intro} />
          <div className="mb-4 grid grid-cols-2 gap-2">
            <Button
              className="!whitespace-normal"
              disabled={levels.hall === MAX_LEVEL && levels.mine === MAX_LEVEL && levels.array === MAX_LEVEL}
              onClick={() => apply({ hall: MAX_LEVEL, mine: MAX_LEVEL, array: MAX_LEVEL })}
              data-cheat-max
            >
              <L t={CHEAT.maxAll} />
            </Button>
            <Button kind="ghost" className="!whitespace-normal" onClick={() => apply({ hall: 1, mine: 1, array: 1 })} data-cheat-reset>
              <L t={CHEAT.resetAll} />
            </Button>
          </div>
          <h3 className="mb-1 text-sm font-bold">
            <L t={CHEAT.buildings} />
          </h3>
          <L block className="mb-2 text-xs text-ink-700" t={CHEAT.pick} />
          <div className="grid gap-3">
            {(["hall", "mine", "array"] as const).map((b) => (
              <section key={b} className="rounded-xl bg-paper-100 p-2">
                <div className="mb-1 text-sm font-semibold">
                  <L t={BUILDING[b]} /> <span className="text-xs font-normal text-ink-700">· Lv.{levels[b]}</span>
                </div>
                <BuildingPath building={b} level={levels[b]} size={52} onPick={(n) => n !== levels[b] && apply(cheatLevels(levels, b, n))} />
              </section>
            ))}
          </div>
          <CompanionFormPicker />
        </div>
      </Modal>
    </>
  );
}

/** Cheat mode: jump the companion to any of its five forms (by moving the realm). */
function CompanionFormPicker() {
  const { state, backend, run } = useGameState();
  const form = companionStage(state.realm);
  const set = (f: number | null) =>
    run(async () => {
      await backend.demo!.setCompanionForm(f);
      return true;
    });
  return (
    <section className="mt-4 rounded-xl bg-paper-100 p-2" data-cheat-companion>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <span>
          <L t={CHEAT.companion} /> <span className="text-xs font-normal text-ink-700">· {state.companionName} · {form}/5</span>
        </span>
        {state.realmCheated && (
          <button type="button" className="text-xs font-semibold text-jade-700 underline" onClick={() => set(null)} data-cheat-real>
            <L t={CHEAT.realProgress} />
          </button>
        )}
      </div>
      <L block className="mb-2 text-xs text-ink-700" t={CHEAT.companionHint} />
      <ol className="flex items-end justify-between gap-1">
        {REALMS.map((r, i) => {
          const n = i + 1;
          const current = n === form;
          return (
            <li key={r.id} className="flex min-w-0 flex-1">
              <button
                type="button"
                onClick={() => !current && set(n)}
                aria-pressed={current}
                className={`flex w-full flex-col items-center rounded-xl p-1 text-center hover:bg-paper-200 ${current ? "bg-gold-300/50 ring-2 ring-gold-500" : ""}`}
                data-pick-form={n}
              >
                <Companion kind={state.companion} stage={n} size={46} plain worn={state.wardrobe.worn} />
                <span className="mt-0.5 text-[11px] font-bold">{n}</span>
                <L block className="break-words text-[10px] leading-tight text-ink-700" zhClassName="opacity-80" t={REALM[r.id]} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
