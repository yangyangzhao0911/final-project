import { ArtImg } from "../art";
import { MAX_LEVEL, bonusPct } from "../game/rules";
import type { BuildingType } from "../game/types";
import { SECT_RANKS } from "../i18n";
import { L } from "./L";

const FALLBACK: Record<BuildingType, string> = { hall: "🏯", mine: "⛏️", array: "🌀" };

/**
 * All levels of a building side by side, like the companion's evolution path:
 * reached levels in colour, the current one ringed, later ones locked and grey.
 * With `onPick` (cheat mode) every level is a button.
 */
export function BuildingPath({ building, level, onPick, size = 76 }: { building: BuildingType; level: number; onPick?: (level: number) => void; size?: number }) {
  const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
  return (
    <ol className="flex items-end justify-between gap-1" aria-label={`${building} levels`} data-building-path={building}>
      {levels.map((n) => {
        const reached = n <= level;
        const current = n === level;
        const what = building === "hall" ? SECT_RANKS[n - 1] : { en: `+${bonusPct(building, n)}%`, zh: `加成 ${bonusPct(building, n)}%` };
        const body = (
          <>
            <div
              className={`grid place-items-center rounded-2xl p-1 ${current ? "bg-gold-300/50 ring-2 ring-gold-500" : ""}`}
              style={{ filter: reached ? undefined : "grayscale(1)", opacity: reached ? 1 : 0.4, width: "100%", maxWidth: size + 8, aspectRatio: "1" }}
            >
              <ArtImg
                id={`buildings/${building}-${n}`}
                className="h-full w-full object-contain"
                fallback={<span style={{ fontSize: size * 0.5 }}>{FALLBACK[building]}</span>}
              />
            </div>
            <div className="mt-1 text-[11px] font-bold leading-tight text-ink-900">
              {reached ? "" : "🔒 "}Lv.{n}
            </div>
            <L block className="break-words text-[10px] leading-tight text-ink-700" zhClassName="opacity-80" t={what} />
          </>
        );
        return (
          <li key={n} className="flex min-w-0 flex-1 flex-col items-center text-center">
            {onPick ? (
              <button
                type="button"
                onClick={() => onPick(n)}
                aria-pressed={current}
                aria-label={`Lv.${n}`}
                className="flex w-full flex-col items-center rounded-xl p-0.5 hover:bg-paper-200 focus-visible:outline"
                data-pick-level={`${building}-${n}`}
              >
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}
