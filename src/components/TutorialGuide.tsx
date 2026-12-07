import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { newRequestId } from "../api/backend";
import { SCALE, TUTORIAL_DONE, WELCOME_GIFT_WEN, companionStage } from "../game/rules";
import { TUTORIAL, TUTORIAL_CLAIM_HERE, TUTORIAL_STUDY_TIP, type Bi } from "../i18n";
import { useGameState } from "../state/GameContext";
import { Companion } from "./Companion";
import { isPracticePlace, placePath } from "./map/places";
import { L } from "./L";
import { Button } from "./ui";

/** Which map place the tutorial points at (used by the Sect page). */
export function tutorialPlace(step: number, pending: { mine: number; array: number }): "training" | "mine" | "array" | undefined {
  if (step === 1) return "training";
  if (step === 3) return pending.mine > 0 || pending.array === 0 ? "mine" : "array";
  if (step === 4) return "mine";
  return undefined;
}

/**
 * The first-loop guide (proposal-v2 §2.4). Steps advance from game state, so the
 * player just plays: 1 tap Training Grounds → 2 log a habit → 3 claim → 4 upgrade → 5 gift.
 */
export function TutorialGuide() {
  const { state, backend, run, toast } = useGameState();
  const location = useLocation();
  const navigate = useNavigate();
  const step = state.onboarding.tutorialStep;
  const active = state.onboarding.founded && step >= 1 && step < TUTORIAL_DONE;
  const pending = {
    mine: Math.floor(state.buildings.mine.pendingScaled / SCALE),
    array: Math.floor(state.buildings.array.pendingScaled / SCALE),
  };
  const anyPending = pending.mine > 0 || pending.array > 0;
  const upgraded = state.buildings.mine.level > 1 || state.buildings.array.level > 1 || state.buildings.hall.level > 1;
  const advancing = useRef(0);
  const placeId = location.pathname.startsWith("/place/") ? location.pathname.slice("/place/".length) : "";
  const onPractice = isPracticePlace(placeId);

  // advance automatically from what the player did
  useEffect(() => {
    if (!active) return;
    let to = 0;
    if (step === 1 && onPractice) to = 2;
    else if (step === 2 && anyPending) to = 3;
    else if (step === 3 && !anyPending) to = upgraded ? 5 : 4;
    else if (step === 4 && upgraded) to = 5;
    if (to && advancing.current !== to) {
      advancing.current = to;
      void backend.advanceTutorial(to).then(() => run(async () => undefined));
    }
  }, [active, step, onPractice, anyPending, upgraded, backend, run]);

  if (!active) return null;

  const fill = (b: Bi): Bi => ({
    en: b.en.replace("{sect}", state.sectName).replace("{fox}", state.companionName),
    zh: b.zh.replace("{sect}", state.sectName).replace("{fox}", state.companionName),
  });
  const studyOnly = step === 2 && !anyPending && (state.records.study?.value ?? 0) > 0;

  const finish = async (goGarden: boolean) => {
    const r = await run(
      () => backend.claimWelcomeGift(newRequestId()),
      (g) => (g.wen > 0 ? { en: `+${g.wen} Scholar's Heart — welcome gift!`, zh: `+${g.wen} 文心——见面礼！` } : null),
    );
    if (r && goGarden) navigate(placePath("garden"));
  };

  // Claim/upgrade can happen on the building's own page or in the Sect Hall.
  const target = tutorialPlace(step, pending);
  const atTarget = placeId === target || placeId === "hall" || (step === 4 && placeId === "array");
  const toSect = { label: "Return to Sect (回宗门)", onClick: () => navigate("/") };
  const text = studyOnly ? TUTORIAL_STUDY_TIP : step === 3 && atTarget ? TUTORIAL_CLAIM_HERE : fill(TUTORIAL[step]);
  let action: { label: string; onClick: () => void } | null = null;
  if (step === 1 && location.pathname !== "/") action = toSect;
  if (step === 2 && !onPractice) action = { label: "Go to Training Grounds (修炼场)", onClick: () => navigate(placePath("training")) };
  if ((step === 3 || step === 4) && location.pathname !== "/" && !atTarget) action = toSect;
  if (step === 5) action = { label: `Claim +${WELCOME_GIFT_WEN} & visit the Garden (领取见面礼)`, onClick: () => void finish(true) };

  return (
    <div
      className="pop fixed left-1/2 top-[64px] z-[60] w-[min(94vw,30rem)] -translate-x-1/2 rounded-2xl border-4 border-[#3b2a20] bg-[#fbf3df] p-3 shadow-2xl"
      role="status"
      aria-live="polite"
      data-tutorial-step={step}
    >
      <div className="flex items-start gap-2">
        <div className="shrink-0">
          <Companion kind={state.companion} stage={companionStage(state.realm)} mood={step === 5 ? "celebrate" : "welcome"} size={48} worn={state.wardrobe.worn} />
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-serif font-bold">{state.companionName}</span>
            <span className="text-[11px] text-ink-700">Step {Math.min(step, 5)} / 5</span>
          </div>
          <L block t={text} className="text-[13px] sm:text-sm" zhClassName="hidden text-xs text-ink-700 sm:block" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {action && (
              <Button className="min-h-[38px] px-3 py-1 text-xs" onClick={action.onClick}>
                {action.label}
              </Button>
            )}
            <button
              type="button"
              className="ml-auto text-xs font-semibold text-ink-700 underline"
              onClick={() => {
                void finish(false);
                toast("info", { en: "Tutorial skipped. You can explore freely!", zh: "已跳过引导，尽情探索吧！" });
              }}
            >
              Skip tutorial (跳过)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
