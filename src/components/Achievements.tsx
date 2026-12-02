/**
 * Book of Fate (仙缘录, proposal-v2 §5.2): the seals page at the Treasure Pavilion,
 * the seal badge (painted `achievements/<id>` or a drawn cinnabar seal), and a
 * watcher that celebrates newly earned seals.
 */
import { useEffect, useRef } from "react";
import { ArtImg } from "../art";
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from "../game/achievements";
import { chime } from "../fx/sound";
import { FATE, fateEarned, newSeal, type Bi } from "../i18n";
import { useGameState } from "../state/GameContext";
import { L } from "./L";
import { unlockLevel } from "./map/places";
import { Card, ProgressBar } from "./ui";

/** A seal stamp: painted art when it exists, else two characters in a cinnabar square. */
export function SealBadge({ id, earned, size = 72 }: { id: string; earned: boolean; size?: number }) {
  const def = ACHIEVEMENT_BY_ID[id];
  const drawn = (
    <span
      className={`grid place-items-center rounded-[18%] font-serif font-black leading-[1.05] ${
        earned ? "stamp bg-cinnabar-500 text-paper-50 shadow-[inset_0_0_0_3px_rgba(255,255,255,.55)]" : "border-2 border-dashed border-ink-700/30 bg-paper-100 text-ink-700/30"
      }`}
      style={{ width: size, height: size, fontSize: size * 0.3 }}
      aria-hidden
    >
      <span className="text-center">
        {def.seal[0]}
        <br />
        {def.seal[1]}
      </span>
    </span>
  );
  return (
    <ArtImg
      id={`achievements/${id}`}
      className={`object-contain ${earned ? "" : "opacity-30 grayscale"}`}
      style={{ width: size, height: size }}
      fallback={drawn}
    />
  );
}

/** The name of a seal used as a title, e.g. on the leaderboard. */
export function titleName(id: string | null | undefined): Bi | null {
  return id && ACHIEVEMENT_BY_ID[id] ? ACHIEVEMENT_BY_ID[id].name : null;
}

/** Treasure Pavilion: all sixteen seals, progress, and the title picker. */
export function FateContent() {
  const { state, backend, run } = useGameState();
  const earned = state.achievements.filter((a) => a.earnedOn);
  return (
    <div className="grid gap-4">
      <Card>
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-serif text-2xl font-black">
            <L t={FATE.title} zhClassName="font-sans text-base font-medium" />
          </h2>
          <span className="text-sm font-bold tabular-nums" data-fate-count>
            {earned.length} / {ACHIEVEMENTS.length} <L t={FATE.sealsLabel} className="font-normal" />
          </span>
        </div>
        <ProgressBar value={earned.length} max={ACHIEVEMENTS.length} color="bg-cinnabar-500" />
        <L block className="mt-2 text-sm text-ink-700" t={FATE.intro} />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor="fate-title" className="text-sm font-semibold">
            <L t={FATE.yourTitle} />
          </label>
          <select
            id="fate-title"
            className="input w-auto min-w-[12rem] flex-1 sm:flex-none"
            value={state.title ?? ""}
            onChange={(e) => run(() => backend.setTitle(e.target.value || null))}
            data-fate-title
          >
            <option value="">{`${FATE.noTitle.en} (${FATE.noTitle.zh})`}</option>
            {earned.map((a) => {
              const n = ACHIEVEMENT_BY_ID[a.id].name;
              return (
                <option key={a.id} value={a.id}>
                  {`${n.en} (${n.zh})`}
                </option>
              );
            })}
          </select>
          <L className="w-full text-xs text-ink-700" t={FATE.titleHint} />
        </div>
      </Card>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {state.achievements.map((a) => {
          const def = ACHIEVEMENT_BY_ID[a.id];
          const done = !!a.earnedOn;
          return (
            <li
              key={a.id}
              className={`flex flex-col items-center rounded-2xl border p-3 text-center ${done ? "border-cinnabar-400/50 bg-[#fff7ee]" : "border-paper-200 bg-paper-50"}`}
              data-seal={a.id}
              data-earned={done || undefined}
            >
              <SealBadge id={a.id} earned={done} />
              <L block className="mt-2 font-serif text-sm font-bold leading-tight" zhClassName="font-sans text-xs font-normal" t={def.name} />
              <L block className="mt-1 text-[11px] text-ink-700" zhClassName="hidden sm:block" t={def.how} />
              <div className="mt-auto w-full pt-2">
                {done ? (
                  <L className="text-[11px] font-semibold text-cinnabar-600" t={fateEarned(a.earnedOn!)} />
                ) : (
                  <>
                    <ProgressBar value={a.progress} max={a.target} color="bg-gold-400" />
                    <div className="mt-0.5 text-[11px] tabular-nums text-ink-700">
                      {a.progress}/{a.target}
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Toasts each newly earned seal once (seals already earned when the app opens stay quiet). */
export function AchievementWatcher() {
  const { state, toast } = useGameState();
  const seen = useRef<Set<string> | null>(null);
  const earned = state.achievements.filter((a) => a.earnedOn).map((a) => a.id);
  const key = earned.join(",");
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(earned);
      return;
    }
    const fresh = earned.filter((id) => !seen.current!.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => seen.current!.add(id));
    const open = state.buildings.hall.level >= unlockLevel("treasure");
    fresh.forEach((id) => toast("success", newSeal(ACHIEVEMENT_BY_ID[id].name, open)));
    chime();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
