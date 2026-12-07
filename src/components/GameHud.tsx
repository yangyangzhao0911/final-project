import { Link, useLocation } from "react-router-dom";
import { ArtIcon } from "../art";
import { RESOURCE, RETURN_TO_SECT, REALM, VISIT, label } from "../i18n";
import type { Resource } from "../game/types";
import { useGameState } from "../state/GameContext";
import { useCountUp } from "../fx/useCountUp";
import { RESOURCE_ICON } from "./ui";

const CHIP = "pointer-events-auto rounded-full border-2 border-[#3b2a20] bg-paper-50/95 shadow-md";

/**
 * The game HUD (proposal-v2 §3.2), floating over the map and every place page.
 * On the map: who you are (tap for settings). Elsewhere: Return to Sect.
 * Always: your three resources.
 */
export function GameHud({ onSettings }: { onSettings: () => void }) {
  const { state } = useGameState();
  const { pathname } = useLocation();
  const onMap = pathname === "/";
  const visiting = pathname.startsWith("/visit/");
  const realm = REALM[state.realm];

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between gap-2 p-2 sm:p-3" data-hud>
      {onMap ? (
        <button
          type="button"
          onClick={onSettings}
          className={`${CHIP} flex min-w-0 items-center gap-2 py-1 pl-1 pr-3 text-left hover:bg-white`}
          aria-label={`Me / settings (我的) — ${state.user.username}, ${label(realm)}`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-gold-400 bg-jade-700 font-serif text-base font-bold text-white">
            {state.user.username.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block max-w-[34vw] truncate font-serif text-sm font-bold text-ink-900 sm:max-w-[16rem]">{state.sectName}</span>
            <span className="block truncate text-[11px] text-ink-700">
              {realm.en} <span lang="zh">({realm.zh})</span>
            </span>
          </span>
        </button>
      ) : (
        <Link
          to={visiting ? "/place/pier" : "/"}
          className="pointer-events-auto flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-[#3b2a20] bg-cinnabar-500 px-3 text-sm font-bold text-white shadow-md hover:bg-cinnabar-600"
          data-return
        >
          <span aria-hidden>←</span>
          {visiting ? (
            <>
              <span className="sm:hidden">{VISIT.backShort.en}</span>
              <span className="hidden sm:inline">{VISIT.back.en}</span>
              <span lang="zh" className="text-xs font-normal opacity-85">
                ({VISIT.back.zh})
              </span>
            </>
          ) : (
            <>
              <span className="sm:hidden">{RETURN_TO_SECT.en.replace(" to Sect", "")}</span>
              <span className="hidden sm:inline">{RETURN_TO_SECT.en}</span>
              <span lang="zh" className="text-xs font-normal opacity-85">
                ({RETURN_TO_SECT.zh})
              </span>
            </>
          )}
        </Link>
      )}

      <div className={`${CHIP} flex shrink-0 items-center gap-2.5 px-3 py-1.5 sm:gap-3`} data-resources>
        {(["stone", "qi", "wen"] as Resource[]).map((r) => (
          <Counter key={r} resource={r} value={state.balances[r]} />
        ))}
      </div>
    </header>
  );
}

/** One resource in the HUD; the number rolls up when it changes (flying icons land here). */
function Counter({ resource, value }: { resource: Resource; value: number }) {
  const shown = useCountUp(value);
  return (
    <span className="flex items-center gap-1 text-sm font-bold tabular-nums text-ink-900" title={label(RESOURCE[resource])} data-resource={resource} data-value={value}>
      <ArtIcon id={`icons/${resource}`} emoji={RESOURCE_ICON[resource]} label={label(RESOURCE[resource])} />
      {shown}
    </span>
  );
}
