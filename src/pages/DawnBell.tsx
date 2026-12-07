import { useState } from "react";
import { ArtImg } from "../art";
import { Companion } from "../components/Companion";
import { L } from "../components/L";
import { WorldMap } from "../components/map/WorldMap";
import { Seal, sealTier } from "../components/SealJournal";
import { Button } from "../components/ui";
import { companionStage, petMood } from "../game/rules";
import { solarTermFor } from "../game/solarTerms";
import { DAWN_BELL, ENTER_SECT, PET_LINES, PROVERBS, WELCOME_BACK } from "../i18n";
import { pickByDate } from "../hooks";
import { useGameState } from "../state/GameContext";
import { bell } from "../fx/sound";

/** Once per local day: a calm morning card. No streaks, no guilt. */
export function DawnBellPage() {
  const { state, backend, run } = useGameState();
  const [busy, setBusy] = useState(false);
  const term = solarTermFor(state.today);
  const proverb = pickByDate(PROVERBS, state.today, 7);
  const away = (state.daysSinceLastLog ?? 0) >= 3;
  const greeting = away ? WELCOME_BACK : pickByDate(PET_LINES[petMood(state.records, state.goalsToday, false)], state.today);
  const y = state.yesterdayScore;
  const tier = sealTier(y.wellness + y.study);

  const enter = async () => {
    setBusy(true);
    bell(); // the tap is the gesture browsers need before audio; silent unless sound is on
    window.location.hash = "#/";
    await run(() => backend.ringDawnBell());
    setBusy(false);
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#f6cfae]">
      <div className="absolute inset-0">
        <ArtImg
          id="dawn/bell"
          className="h-full w-full object-cover"
          fallback={
            <WorldMap still className="h-full w-full" levels={state.buildings ? { hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level } : { hall: 1, mine: 1, array: 1 }} decorations={{}} time="dusk" focus="hall" />
          }
        />
      </div>
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center p-4">
        <div className="pop w-full max-w-md rounded-3xl border-4 border-[#3b2a20] bg-[#fbf3df] p-6 text-center shadow-2xl">
          <div className="bell-swing mx-auto mb-1 text-5xl" aria-hidden>
            🔔
          </div>
          <h1 className="font-serif text-2xl font-black">
            <L t={DAWN_BELL} zhClassName="font-sans text-base" />
          </h1>
          <p className="text-sm text-ink-700">
            {state.today} · {state.sectName}
          </p>

          <div className="mt-3 inline-block rounded-full border-2 border-[#3b2a20] bg-jade-700 px-3 py-1 font-serif text-sm font-bold text-white">
            {term.en} <span lang="zh" className="font-sans text-xs font-normal opacity-80">({term.zh})</span>
          </div>
          <L block className="mt-1 text-sm text-ink-700" t={{ en: term.tipEn, zh: term.tipZh }} />

          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/80 p-3 text-left">
            <Companion kind={state.companion} stage={companionStage(state.realm)} mood="welcome" size={72} worn={state.wardrobe.worn} />
            <div className="text-sm">
              <div className="font-serif font-bold">{state.companionName}</div>
              <L block t={greeting} zhClassName="text-xs text-ink-700" />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="flex flex-col items-center rounded-2xl bg-white/80 p-3">
              <div className="mb-1 text-xs font-semibold text-ink-700">Yesterday (昨日)</div>
              <div className="w-14">
                <Seal tier={tier} faded={false} />
              </div>
              <div className="mt-1 text-xs text-ink-700">{tier ? `${y.wellness + y.study} pts` : "A quiet day — that's fine"}</div>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white/80 p-3">
              <div className="mb-1 text-xs font-semibold text-ink-700">Blessings (祝福)</div>
              <div className="text-2xl">🌸 {state.blessingsYesterday}</div>
              <div className="mt-1 text-xs text-ink-700">from friends yesterday</div>
            </div>
          </div>

          <div className="mt-3 rounded-2xl bg-[linear-gradient(135deg,#fbf8f1,#f4e7c9)] p-3">
            <div className="text-xs font-semibold text-ink-700">Fortune slip (灵签)</div>
            <p className="font-serif font-bold">{proverb.en}</p>
            <p lang="zh" className="text-sm text-ink-700">
              {proverb.zh}
            </p>
          </div>

          <Button className="mt-4 w-full text-base" onClick={enter} disabled={busy} autoFocus>
            {ENTER_SECT.en} ({ENTER_SECT.zh}) →
          </Button>
        </div>
      </div>
    </div>
  );
}
