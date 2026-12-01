import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SectScene, timeOfDay, type Hotspot } from "../components/SectScene";
import { BuildingModal } from "../components/BuildingModal";
import { Fox } from "../components/Fox";
import { Card, L, ProgressBar } from "../components/ui";
import { CATEGORIES, CATEGORY_RULES, SCALE, petMood, tailsFor } from "../game/rules";
import { solarTermFor } from "../game/solarTerms";
import { CATEGORY, PET_LINES, REALM } from "../i18n";
import { pickByDate, useHour, useMediaQuery } from "../hooks";
import { useGameState } from "../state/GameContext";
import type { BuildingType } from "../game/types";

export function SectPage() {
  const { state, lastRecordAt } = useGameState();
  const navigate = useNavigate();
  const narrow = useMediaQuery("(max-width: 640px)");
  const hour = useHour(state.user.timezone);
  const [open, setOpen] = useState<BuildingType | null>(null);

  const levels = { hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level };
  const slots: Record<number, string> = {};
  for (const d of state.decorations) if (d.slot) slots[d.slot] = d.itemId;
  const pending = {
    mine: Math.floor(state.buildings.mine.pendingScaled / SCALE),
    array: Math.floor(state.buildings.array.pendingScaled / SCALE),
  };
  const term = solarTermFor(state.today);
  const logged = CATEGORIES.filter((c) => (state.records[c]?.value ?? 0) > 0).length;
  const mood = petMood(state.records, state.goalsToday, Date.now() - lastRecordAt < 60_000);
  const line = pickByDate(PET_LINES[mood], state.today);

  const select = (h: Hotspot) => {
    if (h === "pet") navigate("/pet");
    else if (h === "garden") navigate("/garden");
    else setOpen(h);
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-jade-700 px-3 py-1 font-serif font-bold text-white">
          {term.en}{" "}
          <span lang="zh" className="font-sans text-xs font-normal opacity-80">
            ({term.zh})
          </span>
        </span>
        <span className="text-ink-700">
          {term.tipEn}{" "}
          <span lang="zh" className="opacity-70">
            ({term.tipZh})
          </span>
        </span>
        <span className="ml-auto rounded-full border border-gold-500/50 bg-paper-50 px-3 py-1 text-xs font-semibold">
          {state.user.username} · <L t={REALM[state.realm]} />
        </span>
      </div>

      <div className="overflow-hidden rounded-3xl border border-paper-200 shadow-md">
        <SectScene
          levels={levels}
          decorations={slots}
          pending={pending}
          time={timeOfDay(hour)}
          onSelect={select}
          compact={narrow}
          title={`${state.user.username}'s sect`}
        />
      </div>
      <p className="-mt-2 text-center text-xs text-ink-700/80">
        Tap a building to claim or upgrade{" "}
        <span lang="zh" className="opacity-80">
          (点击建筑领取资源或升级)
        </span>
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold">
              <L t={{ en: "Today's Practice", zh: "今日修行" }} zhClassName="font-sans text-sm" />
            </h2>
            <span className="text-sm font-semibold text-jade-700">{logged} / 6</span>
          </div>
          <ProgressBar value={logged} max={6} />
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {CATEGORIES.map((c) => {
              const done = (state.records[c]?.value ?? 0) > 0;
              const res = CATEGORY_RULES[c].resource;
              return (
                <span key={c} className={`rounded-full px-2 py-1 ${done ? "bg-jade-100 text-jade-900" : "bg-paper-200 text-ink-700"}`}>
                  {done ? "✓ " : ""}
                  {CATEGORY[c].en}
                  <span className="opacity-60"> {res === "stone" ? "💎" : res === "qi" ? "✨" : "📜"}</span>
                </span>
              );
            })}
          </div>
          <Link to="/practice" className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-cinnabar-500 px-4 text-sm font-semibold text-white hover:bg-cinnabar-600">
            Log practice (去打卡) →
          </Link>
        </Card>
        <Link to="/pet" className="group">
          <Card className="flex h-full items-center gap-3 transition group-hover:border-gold-500">
            <Fox mood={mood} size={110} tails={tailsFor(state.realm)} />
            <div className="text-sm">
              <div className="mb-1 font-serif font-bold">
                <L t={{ en: "Spirit Fox", zh: "小灵狐" }} />
              </div>
              <L block t={line} zhClassName="text-ink-700" />
              {state.blessingsToday > 0 && (
                <p className="mt-1 text-xs text-cinnabar-600">
                  🌸 {state.blessingsToday} blessing(s) from friends today (仙友祝福)
                </p>
              )}
            </div>
          </Card>
        </Link>
      </div>

      <BuildingModal building={open} onClose={() => setOpen(null)} />
    </div>
  );
}
