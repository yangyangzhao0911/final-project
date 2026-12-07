import { useEffect, useState, type ReactNode } from "react";
import { ArtImg, hasArt } from "../art";
import { CATEGORIES, SCALE, companionStage } from "../game/rules";
import type { Category } from "../game/types";
import { useHour } from "../hooks";
import { useGameState } from "../state/GameContext";
import { CloudWipe } from "./CloudWipe";
import { Companion } from "./Companion";
import { L } from "./L";
import { BACK_TO_PANEL, VIEW_SCENE } from "../i18n";
import { PLACE_BY_ID, type PlaceId } from "./map/layout";
import { SCENES } from "./map/places";
import { WorldMap, centerCameraOn, timeOfDay } from "./map/WorldMap";

/**
 * The frame every place page shares (proposal-v2 §3.4): a background scene, the
 * place's name plaque, and a paper-scroll panel holding the content.
 *
 * Background: the painted `scenes/<place>` when it exists; until then the sect
 * map itself, zoomed onto the place, so the page always shows where you are.
 */
export function ScenePage({ id, children }: { id: PlaceId; children: ReactNode }) {
  const place = PLACE_BY_ID[id];
  const scene = SCENES[id];
  const art = scene.art && hasArt(scene.art) ? scene.art : null;
  // Return to Sect lands with this place in view, however you got here
  useEffect(() => centerCameraOn("sect", id), [id]);
  // "View scene": slide the plaque and panel away to see the whole painting
  const [viewing, setViewing] = useState(false);
  useEffect(() => {
    if (!viewing) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setViewing(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewing]);

  return (
    <div className="relative min-h-[100dvh]" data-place={id}>
      <div className="fixed inset-0 z-0" aria-hidden>
        {art ? (
          <>
            <ArtImg id={art} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.12)_0%,transparent_22%,transparent_55%,rgba(251,243,223,0.55)_100%)]" />
          </>
        ) : (
          <MapBackdrop id={id} />
        )}
      </div>
      <CloudWipe />

      {viewing && (
        <button
          type="button"
          onClick={() => setViewing(false)}
          className="fixed bottom-6 left-1/2 z-40 flex min-h-[44px] -translate-x-1/2 items-center gap-1.5 rounded-full border-2 border-[#3b2a20] bg-paper-50/95 px-5 text-sm font-bold text-ink-900 shadow-lg hover:bg-white"
          data-back-to-panel
          autoFocus
        >
          ↑ {BACK_TO_PANEL.en} <span lang="zh" className="text-xs font-normal opacity-75">({BACK_TO_PANEL.zh})</span>
        </button>
      )}

      <div
        className={`relative z-10 mx-auto max-w-5xl px-3 pb-32 pt-[31vh] transition-[transform,opacity] duration-500 ease-in-out sm:px-4 md:pt-[36vh] ${viewing ? "pointer-events-none translate-y-[110vh] opacity-0" : ""}`}
        aria-hidden={viewing || undefined}
      >
        <div className="scene-in">
          <div className="relative mb-[-6px] flex items-end justify-between gap-3 px-1">
            <h1 className="min-w-0 rounded-2xl border-[3px] border-[#3b2a20] bg-[#3b2a20] px-4 py-1.5 font-serif text-xl font-black leading-tight text-gold-300 shadow-lg sm:text-2xl" data-place-title>
              {place.name.en}
              <span lang="zh" className="block whitespace-nowrap font-sans text-xs font-normal text-gold-300/80 sm:ml-2 sm:inline sm:text-base">
                ({place.name.zh})
              </span>
            </h1>
            {art && (
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0 });
                  setViewing(true);
                }}
                className="mb-2 ml-auto shrink-0 rounded-full border-2 border-[#3b2a20] bg-paper-50/90 px-3 py-1 text-xs font-bold text-ink-900 shadow-md hover:bg-white"
                data-view-scene
                aria-label={`${VIEW_SCENE.en} (${VIEW_SCENE.zh})`}
                title={`${VIEW_SCENE.en} (${VIEW_SCENE.zh})`}
              >
                👁<span className="hidden sm:inline">
                  {" "}
                  {VIEW_SCENE.en} <span lang="zh" className="font-normal opacity-75">({VIEW_SCENE.zh})</span>
                </span>
              </button>
            )}
            {scene.kind !== "companion" && <PeekingCompanion />}
          </div>
          <div className="relative">
            {/* scroll rods */}
            <div className="absolute -left-1.5 -right-1.5 -top-1.5 h-3.5 rounded-full border-2 border-[#3b2a20] bg-[#8a5a35] shadow" aria-hidden />
            <div className="absolute -bottom-1.5 -left-1.5 -right-1.5 h-3.5 rounded-full border-2 border-[#3b2a20] bg-[#8a5a35] shadow" aria-hidden />
            <section className="rounded-[1.25rem] border-[3px] border-[#3b2a20] bg-[#fbf3df]/[.97] px-3 pb-5 pt-5 shadow-2xl sm:px-5">
              <L block className="mb-4 text-sm italic text-ink-800" zhClassName="not-italic text-ink-700" t={scene.blurb} />
              {children}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The player's companion peeking over the edge of the panel. */
function PeekingCompanion() {
  const { state } = useGameState();
  return (
    <div className="pointer-events-none -mb-2 shrink-0 drop-shadow-md">
      <Companion kind={state.companion} stage={companionStage(state.realm)} mood="welcome" size={84} worn={state.wardrobe.worn} />
    </div>
  );
}

/** Fallback background: the sect map, held still and zoomed onto this place, fading into paper below. */
function MapBackdrop({ id }: { id: PlaceId }) {
  const { state } = useGameState();
  const hour = useHour(state.user.timezone);
  const slots: Record<number, string> = {};
  for (const d of state.decorations) if (d.slot) slots[d.slot] = d.itemId;
  const logged = Object.fromEntries(CATEGORIES.map((c) => [c, (state.records[c]?.value ?? 0) > 0])) as Record<Category, boolean>;
  const time = timeOfDay(hour);
  const below = time === "night" ? "#2b3150" : time === "dusk" ? "#f3e3cf" : "#e9eef0";
  return (
    <div className="absolute inset-0" style={{ background: below }}>
      <WorldMap
        still
        className="absolute inset-x-0 top-0 h-[46vh] md:h-[60vh]"
        levels={{ hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level }}
        decorations={slots}
        pending={{
          mine: Math.floor(state.buildings.mine.pendingScaled / SCALE),
          array: Math.floor(state.buildings.array.pendingScaled / SCALE),
        }}
        time={time}
        logged={logged}
        companion={{ kind: state.companion, stage: companionStage(state.realm), worn: state.wardrobe.worn }}
        focus={id}
        zoom={SCENES[id].zoom}
      />
      <div className="absolute inset-x-0 top-[30vh] h-[17vh] md:top-[42vh] md:h-[19vh]" style={{ background: `linear-gradient(180deg, transparent, ${below})` }} />
    </div>
  );
}
