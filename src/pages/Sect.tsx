import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { WorldMap, timeOfDay } from "../components/map/WorldMap";
import { PLACES, type PlaceDef, type PlaceId } from "../components/map/layout";
import { BuildingModal } from "../components/BuildingModal";
import { Companion } from "../components/Companion";
import { tutorialPlace } from "../components/TutorialGuide";
import { L, Modal } from "../components/ui";
import { CATEGORIES, SCALE, companionStage, petMood, upgradeBlock } from "../game/rules";
import { solarTermFor } from "../game/solarTerms";
import { PET_LINES, REALM } from "../i18n";
import { pickByDate, useHour } from "../hooks";
import { useGameState } from "../state/GameContext";
import type { BuildingType, Category } from "../game/types";

const COMING_SOON: Partial<Record<PlaceId, { en: string; zh: string }>> = {
  treasure: { en: "The Book of Fate (achievements) is coming soon.", zh: "仙缘录即将开放。" },
  lotus: { en: "Sect Missions and festivals are coming soon.", zh: "宗门任务与节庆即将开放。" },
  summit: { en: "Photo mode is coming soon.", zh: "拍照模式即将开放。" },
};

export function SectPage() {
  const { state, lastRecordAt, toast } = useGameState();
  const navigate = useNavigate();
  const hour = useHour(state.user.timezone);
  const [open, setOpen] = useState<BuildingType | null>(null);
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

  const select = (id: PlaceId) => {
    setPlacesOpen(false);
    const place = PLACES.find((p) => p.id === id)!;
    if ((place.unlockHall ?? 0) > levels.hall) {
      toast("info", {
        en: `Clouds hide this place. They part when your Sect Hall reaches Lv.${place.unlockHall}.`,
        zh: `云雾缭绕。宗门大殿升至 ${place.unlockHall} 级时云开雾散。`,
      });
      return;
    }
    if (COMING_SOON[id]) return toast("info", COMING_SOON[id]!);
    if (id === "hall" || id === "mine" || id === "array") return setOpen(id);
    if (place.habit) return navigate(`/practice?focus=${place.habit}`);
    const routes: Partial<Record<PlaceId, string>> = {
      training: "/practice",
      fox: "/pet",
      garden: "/garden",
      pier: "/friends",
      stele: "/friends?focus=leaderboard",
    };
    if (routes[id]) navigate(routes[id]!);
  };

  return (
    <div className="relative">
      <WorldMap
        className="h-[calc(100dvh-57px-61px)] w-full md:h-[calc(100dvh-57px)]"
        levels={levels}
        decorations={slots}
        pending={pending}
        time={timeOfDay(hour)}
        logged={logged}
        upgradable={upgradable}
        companion={{ kind: state.companion, stage: companionStage(state.realm) }}
        onSelect={select}
        focus="hall"
        cameraKey="sect"
        highlight={tutorialTarget}
        flyTo={tutorialTarget}
        title={`${state.user.username}'s sect`}
      >
        {/* top-left: season + today's progress */}
        <div className="absolute left-3 top-3 flex max-w-[70%] flex-col items-start gap-1.5">
          <span className="rounded-full border-2 border-[#3b2a20] bg-jade-700 px-3 py-1 font-serif text-sm font-bold text-white shadow-md" title={`${term.tipEn} (${term.tipZh})`}>
            {term.en}{" "}
            <span lang="zh" className="font-sans text-xs font-normal opacity-80">
              ({term.zh})
            </span>
          </span>
          <Link
            to="/practice"
            className="rounded-full border-2 border-[#3b2a20] bg-paper-50/95 px-3 py-1 text-xs font-bold text-ink-900 shadow-md hover:bg-white"
          >
            Today (今日) {loggedCount}/6 · Log practice →
          </Link>
        </div>

        {/* top-right: who and what realm */}
        <div className="absolute right-3 top-3 hidden rounded-full border-2 border-[#3b2a20] bg-paper-50/95 px-3 py-1 text-xs font-bold shadow-md sm:block">
          {state.sectName} · <L t={REALM[state.realm]} />
        </div>

        {/* bottom-left: the fox and its line */}
        <Link to="/pet" className={`absolute bottom-3 left-3 max-w-[calc(100%-5.5rem)] items-end gap-1 ${tutorialTarget ? "hidden" : "flex"}`}>
          <span className="shrink-0">
            <Companion kind={state.companion} stage={companionStage(state.realm)} mood={mood} size={64} />
          </span>
          <span className="mb-3 max-w-[190px] rounded-2xl border-2 border-[#3b2a20] bg-white/95 px-3 py-2 text-[11px] leading-snug shadow-md sm:max-w-[240px] sm:text-xs">
            <span className="block font-serif font-bold">{state.companionName}</span>
            <L block t={line} zhClassName="hidden text-ink-700 sm:block" />
            {state.blessingsToday > 0 && <span className="mt-1 block text-cinnabar-600">🌸 {state.blessingsToday} blessing(s) today</span>}
          </span>
        </Link>

        {/* right side, above the zoom buttons: list of places */}
        <button
          type="button"
          onClick={() => setPlacesOpen(true)}
          className="absolute bottom-[10.5rem] right-3 grid h-11 w-11 place-items-center rounded-full border-2 border-[#3b2a20] bg-cinnabar-500 text-lg text-white shadow-md hover:bg-cinnabar-600"
          aria-label="Places list (地点)"
          title="Places (地点)"
        >
          ☰
        </button>
      </WorldMap>

      <Modal open={placesOpen} onClose={() => setPlacesOpen(false)} label="Places">
        <h2 className="mb-3 font-serif text-xl font-black">
          <L t={{ en: "Places", zh: "地点" }} zhClassName="font-sans text-sm" />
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

      <BuildingModal building={open} onClose={() => setOpen(null)} />
    </div>
  );
}

const ORDER: PlaceId[] = ["training", "hall", "mine", "array", "kitchen", "martial", "terrace", "moon", "well", "scripture", "fox", "garden", "pier", "stele", "treasure", "lotus", "summit"];
function placeOrder(a: PlaceDef, b: PlaceDef) {
  return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
}
