import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { WorldMap, timeOfDay } from "../components/map/WorldMap";
import { PLACES, type PlaceDef, type PlaceId } from "../components/map/layout";
import { CloudWipe } from "../components/CloudWipe";
import { Companion } from "../components/Companion";
import { placePath } from "../components/map/places";
import { tutorialPlace } from "../components/TutorialGuide";
import { L, Modal } from "../components/ui";
import { CATEGORIES, SCALE, companionStage, habitDone, petMood, upgradeBlock } from "../game/rules";
import { seasonFor, solarTermFor, type Season } from "../game/solarTerms";
import { ALL_DONE, LOCKED_PLACE, PET_LINES, PLACES_LABEL } from "../i18n";
import { Drift, type DriftKind } from "../components/Petals";
import { subscribeFlows, takeFlows, type Flow } from "../fx/flows";
import { pickByDate, useHour } from "../hooks";
import { useGameState } from "../state/GameContext";
import type { Category } from "../game/types";

export function SectPage() {
  const { state, lastRecordAt, toast } = useGameState();
  const navigate = useNavigate();
  const hour = useHour(state.user.timezone);
  const [placesOpen, setPlacesOpen] = useState(false);

  const levels = { hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level };
  const slots: Record<number, string> = {};
  for (const d of state.decorations) if (d.slot) slots[d.slot] = d.itemId;
  const pending = {
    mine: Math.floor(state.buildings.mine.pendingScaled / SCALE),
    array: Math.floor(state.buildings.array.pendingScaled / SCALE),
  };
  const logged = Object.fromEntries(CATEGORIES.map((c) => [c, (state.records[c]?.value ?? 0) > 0])) as Record<Category, boolean>;
  const upgradable = (["hall", "mine", "array"] as const).filter((b) => !upgradeBlock(b, levels, state.balances));
  const term = solarTermFor(state.today);
  const loggedCount = CATEGORIES.filter((c) => logged[c]).length;
  const mood = petMood(state.records, state.goalsToday, Date.now() - lastRecordAt < 60_000);
  const line = pickByDate(PET_LINES[mood], state.today);
  const tutorialTarget = state.onboarding.tutorialStep < 6 ? tutorialPlace(state.onboarding.tutorialStep, pending) : undefined;
  const met = Object.fromEntries(CATEGORIES.map((c) => [c, habitDone(c, state.records[c]?.value ?? 0, state.goalsToday[c])])) as Record<Category, boolean>;
  const time = timeOfDay(hour);
  const allDone = loggedCount === CATEGORIES.length;
  const drift = allDone ? (time === "night" ? "firefly" : "petal") : seasonalDrift(seasonFor(state.today), time === "night");
  const flows = useMapFlows();

  // every place opens its own page; cloud-locked ones explain how to clear the clouds
  const select = (id: PlaceId) => {
    setPlacesOpen(false);
    const place = PLACES.find((p) => p.id === id)!;
    if ((place.unlockHall ?? 0) > levels.hall) return toast("info", LOCKED_PLACE(place.unlockHall!));
    navigate(placePath(id));
  };

  return (
    <div className="relative">
      <WorldMap
        className="h-[100dvh] w-full"
        controlsClassName="bottom-[6.25rem] right-3"
        levels={levels}
        decorations={slots}
        pending={pending}
        time={time}
        met={met}
        cranes={state.blessingsToday}
        flows={flows.list}
        onFlowDone={flows.done}
        logged={logged}
        upgradable={upgradable}
        companion={{ kind: state.companion, stage: companionStage(state.realm), worn: state.wardrobe.worn }}
        onSelect={select}
        focus="hall"
        cameraKey="sect"
        highlight={tutorialTarget}
        flyTo={tutorialTarget}
        title={`${state.user.username}'s sect`}
      >
        {/* top-left, under the HUD: season, today's progress, the list of places */}
        <div className="absolute left-2 top-[3.9rem] flex max-w-[70%] flex-col items-start gap-1.5 sm:left-3 sm:top-[4.4rem]">
          <span className="rounded-full border-2 border-[#3b2a20] bg-jade-700 px-3 py-1 font-serif text-sm font-bold text-white shadow-md" title={`${term.tipEn} (${term.tipZh})`}>
            {term.en}{" "}
            <span lang="zh" className="font-sans text-xs font-normal opacity-80">
              ({term.zh})
            </span>
          </span>
          <Link
            to={placePath("training")}
            className={`rounded-full border-2 border-[#3b2a20] px-3 py-1 text-xs font-bold shadow-md ${allDone ? "bg-gold-300 text-ink-900 hover:bg-gold-400" : "bg-paper-50/95 text-ink-900 hover:bg-white"}`}
            data-today={loggedCount}
          >
            {allDone ? (
              <>
                ✦ {ALL_DONE.en} <span lang="zh">({ALL_DONE.zh})</span> 6/6
              </>
            ) : (
              <>Today (今日) {loggedCount}/6 · Training Grounds →</>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setPlacesOpen(true)}
            className="flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-[#3b2a20] bg-cinnabar-500 px-3 text-xs font-bold text-white shadow-md hover:bg-cinnabar-600"
            aria-label="Places list (地点)"
          >
            <span aria-hidden>☰</span> <L t={PLACES_LABEL} />
          </button>
        </div>

        {/* bottom-left: the fox and its line */}
        <Link to={placePath("fox")} className={`absolute bottom-3 left-3 max-w-[calc(100%-6rem)] items-end gap-1 ${tutorialTarget ? "hidden" : "flex"}`}>
          <span className="shrink-0">
            <Companion kind={state.companion} stage={companionStage(state.realm)} mood={mood} size={64} worn={state.wardrobe.worn} />
          </span>
          <span className="mb-3 max-w-[190px] rounded-2xl border-2 border-[#3b2a20] bg-white/95 px-3 py-2 text-[11px] leading-snug shadow-md sm:max-w-[240px] sm:text-xs">
            <span className="block font-serif font-bold">{state.companionName}</span>
            <L block t={line} zhClassName="hidden text-ink-700 sm:block" />
            {state.blessingsToday > 0 && <span className="mt-1 block text-cinnabar-600">🌸 {state.blessingsToday} blessing(s) today</span>}
          </span>
        </Link>

      </WorldMap>

      <Modal open={placesOpen} onClose={() => setPlacesOpen(false)} label="Places">
        <h2 className="mb-3 font-serif text-xl font-black">
          <L t={PLACES_LABEL} zhClassName="font-sans text-sm" />
        </h2>
        <ul className="grid gap-1.5">
          {[...PLACES].sort(placeOrder).map((p) => {
            const isLocked = (p.unlockHall ?? 0) > levels.hall;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => select(p.id)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl bg-paper-100 px-3 py-2 text-left text-sm hover:bg-paper-200"
                >
                  <L t={p.name} className="font-semibold" />
                  <span className="text-xs text-ink-700">
                    {isLocked
                      ? `🔒 Hall Lv.${p.unlockHall}`
                      : p.habit
                        ? logged[p.habit]
                          ? "✓"
                          : "✦"
                        : (p.id === "mine" || p.id === "array") && pending[p.id] > 0
                          ? `+${pending[p.id]}`
                          : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Modal>

      {drift && (
        <div className="pointer-events-none absolute inset-0 z-[5]">
          <Drift kind={drift} count={allDone ? 26 : 16} />
        </div>
      )}
      <CloudWipe />
    </div>
  );
}

const ORDER: PlaceId[] = ["training", "hall", "mine", "array", "kitchen", "martial", "terrace", "moon", "well", "scripture", "fox", "garden", "pier", "stele", "treasure", "lotus", "summit"];
function placeOrder(a: PlaceDef, b: PlaceDef) {
  return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
}

/** Seasonal ambience from the solar term (proposal-v2 §4). Summer is quiet by day, fireflies at night. */
function seasonalDrift(season: Season, night: boolean): DriftKind | null {
  if (season === "winter") return "snow";
  if (season === "spring") return "petal";
  if (season === "autumn") return "leaf";
  return night ? "firefly" : null;
}

/**
 * Reward wisps waiting from other pages (fx/flows). They play once the clouds have
 * parted and no sheet covers the map (e.g. right after closing the Quick Log).
 */
function useMapFlows() {
  const [list, setList] = useState<Flow[]>([]);
  useEffect(() => {
    let ready = false;
    const pull = () => {
      if (!ready || document.querySelector('[role="dialog"]')) return;
      const f = takeFlows();
      if (f.length) setList((l) => [...l, ...f]);
    };
    const warm = setTimeout(() => {
      ready = true;
      pull();
    }, 850);
    const poll = setInterval(pull, 400);
    const unsub = subscribeFlows(pull);
    return () => {
      clearTimeout(warm);
      clearInterval(poll);
      unsub();
    };
  }, []);
  const done = useCallback((id: number) => setList((l) => l.filter((f) => f.id !== id)), []);
  return { list, done };
}
