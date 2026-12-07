/**
 * Sect Missions (宗门任务, proposal-v2 §5.3): the weekly mission board (Lotus Lake,
 * or the Sect Hall before Lotus Lake's clouds part) and a toast when one is done.
 */
import { useEffect, useRef } from "react";
import { newRequestId } from "../api/backend";
import { MISSION_BY_ID } from "../game/missions";
import { MISSION_REWARD_WEN, MISSION_WEEK_CAP_WEN } from "../game/rules";
import { addDays } from "../game/time";
import { flyIcons, hudTarget, snapshot } from "../fx/flight";
import { chime } from "../fx/sound";
import { MISSIONS, missionDone, missionWeek, type Bi } from "../i18n";
import { useGameState } from "../state/GameContext";
import { L } from "./L";
import { PLACE_BY_ID } from "./map/layout";
import { unlockLevel } from "./map/places";
import { Button, Card, ProgressBar, ResIcon, SectionTitle } from "./ui";

export function MissionBoard({ note }: { note?: Bi }) {
  const { state, backend, run } = useGameState();
  const m = state.missions;
  const collect = async (id: string, el: Element) => {
    const origin = snapshot(el);
    const r = await run(
      () => backend.claimMission(newRequestId(), id),
      (x) => ({ en: `+${x.wen} Scholar's Heart from “${MISSION_BY_ID[id].name.en}”`, zh: `从「${MISSION_BY_ID[id].name.zh}」获得 ${x.wen} 文心` }),
    );
    if (r && r.wen > 0) {
      flyIcons(origin, hudTarget("wen"), "wen", r.wen);
      chime();
    }
  };
  return (
    <Card id="missions">
      <SectionTitle t={MISSIONS.title} right={<span className="text-xs text-ink-700">{m.weekStart} – {addDays(m.weekStart, 6)}</span>} />
      <L block className="mb-3 text-xs text-ink-700" t={MISSIONS.intro} />
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold" data-mission-week>
        <ResIcon r="wen" /> <L t={missionWeek(m.earnedWen, MISSION_WEEK_CAP_WEN)} />
      </div>
      <ul className="grid gap-2">
        {m.items.map((it) => {
          const def = MISSION_BY_ID[it.id];
          const ready = it.progress >= it.target && !it.claimed;
          return (
            <li
              key={it.id}
              className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${it.claimed ? "border-jade-300 bg-jade-50" : ready ? "border-gold-500 bg-gold-300/30" : "border-paper-200 bg-paper-50"}`}
              data-mission={it.id}
              data-mission-state={it.claimed ? "claimed" : ready ? "ready" : "open"}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-2xl" aria-hidden>
                {def.icon}
              </span>
              <div className="min-w-0 flex-1 basis-[12rem]">
                <L block className="font-serif text-sm font-bold leading-tight" zhClassName="font-sans text-xs font-normal" t={def.name} />
                <L className="text-xs text-ink-700" t={def.how} />
                {!it.claimed && (
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1">
                      <ProgressBar value={it.progress} max={it.target} color={ready ? "bg-gold-400" : "bg-jade-500"} />
                    </div>
                    <span className="text-[11px] tabular-nums text-ink-700">
                      {it.progress}/{it.target}
                    </span>
                  </div>
                )}
              </div>
              {it.claimed ? (
                <span className="w-full text-right text-xs font-bold text-jade-700 sm:w-auto">
                  ✓ <L t={MISSIONS.collected} />
                </span>
              ) : (
                <Button
                  kind={ready ? "primary" : "ghost"}
                  className={`min-h-[40px] w-full px-3 py-1 sm:w-auto ${ready ? "tutorial-target" : ""}`}
                  disabled={!ready}
                  onClick={(e) => void collect(it.id, e.currentTarget)}
                >
                  +{MISSION_REWARD_WEN} <ResIcon r="wen" /> <L t={MISSIONS.collect} zhClassName="text-[10px]" />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {note && <L block className="mt-3 text-xs text-ink-700" t={note} />}
    </Card>
  );
}

/** Toasts once when a mission becomes ready to collect (missions done before the app opened stay quiet). */
export function MissionWatcher() {
  const { state, toast } = useGameState();
  const seen = useRef<Set<string> | null>(null);
  const ready = state.missions.items.filter((i) => i.progress >= i.target && !i.claimed).map((i) => `${state.missions.weekStart}:${i.id}`);
  const key = ready.join(",");
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(ready);
      return;
    }
    const fresh = ready.filter((k) => !seen.current!.has(k));
    if (!fresh.length) return;
    fresh.forEach((k) => seen.current!.add(k));
    const where = state.buildings.hall.level >= unlockLevel("lotus") ? PLACE_BY_ID.lotus.name : PLACE_BY_ID.hall.name;
    fresh.forEach((k) => toast("success", missionDone(MISSION_BY_ID[k.split(":")[1]].name, where)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
