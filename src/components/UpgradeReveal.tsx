import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArtImg } from "../art";
import { MAX_LEVEL, bonusPct } from "../game/rules";
import type { BuildingType } from "../game/types";
import { reducedMotion } from "../fx/flight";
import { bell, buzz } from "../fx/sound";
import { BUILDING, CONTINUE, REVEAL_TITLE, SECT_RANKS, revealBonus, revealCap, revealRank, revealUnlock } from "../i18n";
import { L } from "./L";
import { PLACES } from "./map/layout";
import { unlockLevel } from "./map/places";

const FALLBACK: Record<BuildingType, string> = { hall: "🏯", mine: "⛏️", array: "🌀" };

/**
 * The upgrade moment (proposal-v2 §4): the old building, bamboo scaffolding and
 * dust (`buildings/construction-overlay`), a burst of light, then the new level's
 * art and what it brings. Tap anywhere or Continue to close; it also closes itself.
 * Reduced motion: straight to the result.
 */
export function UpgradeReveal({ building, to, onClose }: { building: BuildingType; to: number; onClose: () => void }) {
  const [stage, setStage] = useState<0 | 1 | 2>(() => (reducedMotion() ? 2 : 0));
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const timers = [
      setTimeout(() => setStage((s) => (s < 1 ? 1 : s)), 650),
      setTimeout(() => {
        setStage(2);
        bell();
        buzz(30);
      }, reducedMotion() ? 0 : 1700),
      setTimeout(() => close.current(), reducedMotion() ? 6000 : 7000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const from = to - 1;
  const notes =
    building === "hall"
      ? [
          revealRank(SECT_RANKS[to - 1]),
          revealCap(Math.min(MAX_LEVEL, to + 1)),
          ...PLACES.filter((p) => unlockLevel(p.id) === to).map((p) => revealUnlock(p.name)),
        ]
      : [revealBonus(bonusPct(building, to))];
  const sprite = (lv: number, cls = "") => (
    <ArtImg
      id={`buildings/${building}-${lv}`}
      className={`absolute inset-0 h-full w-full object-contain ${cls}`}
      fallback={<span className={`absolute inset-0 grid place-items-center text-[120px] ${cls}`}>{FALLBACK[building]}</span>}
    />
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[58] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_45%,rgba(255,244,200,0.96)_0,rgba(43,33,24,0.88)_62%)] px-4"
      onClick={onClose}
      role="dialog"
      aria-label={`${BUILDING[building].en} Lv.${to}`}
      data-upgrade-reveal={stage}
    >
      <div className="relative h-[min(70vw,340px)] w-[min(86vw,420px)]">
        {stage < 2 ? (
          <div className={`absolute inset-0 ${stage === 1 ? "reveal-shake" : ""}`}>
            {sprite(from)}
            {stage === 1 && (
              <>
                <ArtImg id="buildings/construction-overlay" className="pop absolute inset-0 h-full w-full object-contain" />
                {[
                  [12, 62],
                  [70, 70],
                  [40, 78],
                  [84, 52],
                ].map(([x, y], i) => (
                  <span
                    key={i}
                    className="dust-puff absolute block h-28 w-36 rounded-full bg-[radial-gradient(closest-side,rgba(255,250,236,0.95),rgba(251,243,223,0.7)_55%,transparent)]"
                    style={{ left: `${x}%`, top: `${y}%`, marginLeft: -72, marginTop: -40, animationDelay: `${i * 0.18}s` }}
                  />
                ))}
              </>
            )}
          </div>
        ) : (
          <>
            <span className="reveal-burst absolute left-1/2 top-1/2 -ml-[120px] -mt-[120px] block h-[240px] w-[240px] rounded-full bg-[radial-gradient(circle,#fff_0,#ffe27a_40%,transparent_70%)]" />
            <div className="reveal-pop absolute inset-0">{sprite(to)}</div>
          </>
        )}
      </div>

      {stage === 2 && (
        <div className="reveal-pop mt-2 w-[min(92vw,26rem)] rounded-2xl border-[3px] border-[#3b2a20] bg-[#fbf3df] p-4 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <L block className="text-xs font-semibold uppercase tracking-wide text-cinnabar-600" t={REVEAL_TITLE} />
          <h2 className="font-serif text-2xl font-black text-ink-900">
            {BUILDING[building].en} · Lv.{to}
            <span lang="zh" className="block font-sans text-sm font-normal text-ink-700">
              ({BUILDING[building].zh} · {to} 级)
            </span>
          </h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {notes.map((n) => (
              <li key={n.en}>
                <L block t={n} zhClassName="text-xs text-ink-700" />
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-jade-700 px-4 text-sm font-semibold text-white hover:bg-jade-900"
            onClick={onClose}
            autoFocus
          >
            {CONTINUE.en} ({CONTINUE.zh})
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
