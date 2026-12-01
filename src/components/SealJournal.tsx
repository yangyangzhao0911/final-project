import { useGameState } from "../state/GameContext";
import { Card, L, SectionTitle } from "./ui";

const WEEKDAYS: [string, string][] = [
  ["Mon", "一"],
  ["Tue", "二"],
  ["Wed", "三"],
  ["Thu", "四"],
  ["Fri", "五"],
  ["Sat", "六"],
  ["Sun", "日"],
];

/** In-world seal stamps keep their Chinese characters; the meaning is given in English. */
const SEALS: { zh: string; en: string }[] = [
  { zh: "", en: "" },
  { zh: "有为", en: "Effort" },
  { zh: "精进", en: "Progress" },
  { zh: "圆满", en: "Complete" },
];

/**
 * 修行印谱 — one cinnabar seal per day this week. Deliberately no streak counter:
 * a missed day is just an empty space, never a broken chain.
 */
export function SealJournal() {
  const { state } = useGameState();
  return (
    <Card>
      <SectionTitle t={{ en: "This Week's Seals", zh: "本周印谱" }} />
      <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
        {state.weekScores.map(({ date, score }, i) => {
          const total = score.wellness + score.study;
          const tier = sealTier(total);
          const isToday = date === state.today;
          const future = date > state.today;
          return (
            <div key={date} className="flex flex-col items-center gap-1">
              <div className={`text-center text-xs leading-tight ${isToday ? "font-bold text-cinnabar-600" : "text-ink-700"}`}>
                {WEEKDAYS[i][0]}
                <span lang="zh" className="block text-[10px] opacity-70 sm:inline sm:pl-0.5">
                  ({WEEKDAYS[i][1]})
                </span>
              </div>
              <Seal tier={tier} faded={future} />
              <div className="text-[10px] tabular-nums text-ink-700/70">{future ? "" : total}</div>
            </div>
          );
        })}
      </div>
      <L
        block
        className="mt-2 text-xs text-ink-700/80"
        t={{
          en: "Effort · Progress · Complete — each day's points earn a seal. Empty days are fine too.",
          zh: "有为 · 精进 · 圆满 — 每天的修行积分盖一枚印。空着的日子也没关系。",
        }}
      />
    </Card>
  );
}

/** Seal tier for a day's total points (wellness + study): 0 none, 1 Effort, 2 Progress, 3 Complete. */
export function sealTier(total: number): number {
  return total >= 60 ? 3 : total >= 30 ? 2 : total > 0 ? 1 : 0;
}

export function Seal({ tier, faded }: { tier: number; faded: boolean }) {
  const seal = SEALS[tier];
  if (tier === 0)
    return <div className={`aspect-square w-full max-w-[56px] rounded-lg border-2 border-dashed border-paper-200 ${faded ? "opacity-40" : ""}`} />;
  const bg = tier === 3 ? "bg-cinnabar-500 text-white" : tier === 2 ? "bg-cinnabar-400/80 text-white" : "border-2 border-cinnabar-400 text-cinnabar-500";
  return (
    <div
      lang="zh"
      className={`stamp grid aspect-square w-full max-w-[56px] place-items-center rounded-lg font-serif text-xs font-black sm:text-sm ${bg}`}
      style={{ writingMode: "vertical-rl" }}
      title={`${seal.en} (${seal.zh})`}
      aria-label={`${seal.en} (${seal.zh})`}
    >
      {seal.zh}
    </div>
  );
}
