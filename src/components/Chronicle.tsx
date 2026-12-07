import { useEffect, useState } from "react";
import { CHRONICLE_ICON, chronicleText, type ChronicleEvent } from "../game/chronicle";
import { CHRONICLE } from "../i18n";
import { useGameState } from "../state/GameContext";
import { L } from "./L";
import { Button, Card, SectionTitle } from "./ui";

const PAGE = 8; // days shown at first

function dayLabel(date: string) {
  const d = new Date(date + "T00:00:00Z");
  const en = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  return { en, zh: `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日` };
}

/** Sect Chronicle (宗门志, proposal-v2 §5.6): a timeline in the Sect Hall, newest day first. */
export function ChronicleCard() {
  const { state, backend } = useGameState();
  const [events, setEvents] = useState<ChronicleEvent[] | null>(null);
  const [days, setDays] = useState(PAGE);

  // refresh whenever the game state changes (a new upgrade, seal, friend…)
  useEffect(() => {
    let live = true;
    void backend.getChronicle().then((e) => live && setEvents(e));
    return () => {
      live = false;
    };
  }, [backend, state]);

  const byDay = new Map<string, ChronicleEvent[]>();
  for (const e of [...(events ?? [])].reverse()) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const dates = [...byDay.keys()];
  const names = { sect: state.sectName, companion: state.companionName };

  return (
    <Card className="md:col-span-2" id="chronicle">
      <SectionTitle t={CHRONICLE.title} />
      <L block className="mb-3 text-xs text-ink-700" t={CHRONICLE.intro} />
      <ol className="relative ml-2 border-l-2 border-[#c9a46a]/60 pl-5" data-chronicle>
        {dates.slice(0, days).map((date) => {
          const label = dayLabel(date);
          return (
            <li key={date} className="relative mb-4 last:mb-0">
              <span className="absolute -left-[1.72rem] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-[#3b2a20] bg-cinnabar-500" aria-hidden />
              <div className="mb-1 font-serif text-sm font-bold text-ink-900">
                {label.en}{" "}
                <span lang="zh" className="font-sans text-xs font-normal text-ink-700">
                  ({label.zh})
                </span>
              </div>
              <ul className="grid gap-1">
                {byDay.get(date)!.map((e, i) => (
                  <li key={i} className="flex gap-2 text-sm" data-chronicle-kind={e.kind}>
                    <span aria-hidden className="shrink-0">
                      {CHRONICLE_ICON[e.kind]}
                    </span>
                    <L block className="min-w-0" zhClassName="text-xs text-ink-700" t={chronicleText(e, names)} />
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {dates.length > days && (
        <Button kind="ghost" className="mt-3" onClick={() => setDays((d) => d + PAGE)} data-chronicle-older>
          <L t={CHRONICLE.older} />
        </Button>
      )}
    </Card>
  );
}
