import { useGameState } from "../state/GameContext";
import { Card, SectionTitle } from "./ui";

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];
const WEEKDAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * 修行印谱 — one cinnabar seal per day this week. Deliberately no streak counter:
 * a missed day is just an empty space, never a broken chain.
 */
export function SealJournal() {
  const { state } = useGameState();
  return (
    <Card>
      <SectionTitle t={{ zh: "本周印谱", en: "This week's seals" }} />
      <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
        {state.weekScores.map(({ date, score }, i) => {
          const total = score.wellness + score.study;
          const tier = total >= 60 ? 3 : total >= 30 ? 2 : total > 0 ? 1 : 0;
          const isToday = date === state.today;
          const future = date > state.today;
          return (
            <div key={date} className="flex flex-col items-center gap-1">
              <div className={`text-xs ${isToday ? "font-bold text-cinnabar-600" : "text-ink-700"}`}>
                {WEEKDAYS[i]}
                <span className="hidden sm:inline"> {WEEKDAYS_EN[i]}</span>
              </div>
              <Seal tier={tier} faded={future} />
              <div className="text-[10px] tabular-nums text-ink-700/70">{future ? "" : total}</div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-700/80">
        有为 · 精进 · 圆满 — 每天的修行积分盖一枚印。空着的日子也没关系。 Each day's points earn a seal; empty days are fine too.
      </p>
    </Card>
  );
}

function Seal({ tier, faded }: { tier: number; faded: boolean }) {
  const label = ["", "有为", "精进", "圆满"][tier];
  if (tier === 0)
    return <div className={`aspect-square w-full max-w-[56px] rounded-lg border-2 border-dashed border-paper-200 ${faded ? "opacity-40" : ""}`} />;
  const bg = tier === 3 ? "bg-cinnabar-500 text-white" : tier === 2 ? "bg-cinnabar-400/80 text-white" : "border-2 border-cinnabar-400 text-cinnabar-500";
  return (
    <div className={`stamp grid aspect-square w-full max-w-[56px] place-items-center rounded-lg font-serif text-xs font-black sm:text-sm ${bg}`} style={{ writingMode: "vertical-rl" }} title={label}>
      {label}
    </div>
  );
}
