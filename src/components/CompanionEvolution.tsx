import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { companionStage } from "../game/rules";
import { reducedMotion } from "../fx/flight";
import { bell, buzz } from "../fx/sound";
import { CONTINUE, GROWTH, REALM, evolvedLine } from "../i18n";
import { useGameState } from "../state/GameContext";
import { Companion } from "./Companion";
import { L } from "./L";

/**
 * The growing ceremony (F4, proposal-v2 §5.4): when the realm rises and the
 * companion reaches a new form, its old form glows, light bursts, and the new
 * form appears. Only when it happens during play (never on app load).
 */
export function CompanionEvolution() {
  const { state } = useGameState();
  const stage = companionStage(state.realm);
  const prev = useRef<number | null>(null);
  const [show, setShow] = useState<{ from: number; to: number } | null>(null);
  useEffect(() => {
    if (prev.current !== null && stage > prev.current) setShow({ from: prev.current, to: stage });
    prev.current = stage;
  }, [stage]);
  if (!show) return null;
  return <Ceremony from={show.from} to={show.to} onClose={() => setShow(null)} />;
}

function Ceremony({ from, to, onClose }: { from: number; to: number; onClose: () => void }) {
  const { state } = useGameState();
  const [phase, setPhase] = useState<0 | 1>(() => (reducedMotion() ? 1 : 0));
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const t = [
      setTimeout(() => {
        setPhase(1);
        bell();
        buzz(30);
      }, reducedMotion() ? 0 : 1400),
      setTimeout(() => close.current(), 9000),
    ];
    return () => t.forEach(clearTimeout);
  }, []);
  const props = { kind: state.companion, worn: state.wardrobe.worn, size: 220 } as const;
  return createPortal(
    <div
      className="fixed inset-0 z-[58] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_42%,rgba(255,244,200,0.97)_0,rgba(43,33,24,0.9)_64%)] px-4"
      onClick={() => close.current()}
      role="dialog"
      aria-label={`${state.companionName}: new form`}
      data-evolution={phase}
    >
      <div className="relative grid h-[260px] w-[260px] place-items-center">
        {phase === 0 ? (
          <div className="reveal-shake">
            <Companion {...props} stage={from} mood="celebrate" />
          </div>
        ) : (
          <>
            <span className="reveal-burst absolute left-1/2 top-1/2 -ml-[130px] -mt-[130px] block h-[260px] w-[260px] rounded-full bg-[radial-gradient(circle,#fff_0,#ffe27a_40%,transparent_70%)]" />
            <div className="reveal-pop">
              <Companion {...props} stage={to} mood="celebrate" />
            </div>
          </>
        )}
      </div>
      {phase === 1 && (
        <div className="reveal-pop mt-2 w-[min(92vw,26rem)] rounded-2xl border-[3px] border-[#3b2a20] bg-[#fbf3df] p-4 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <L block className="text-xs font-semibold uppercase tracking-wide text-cinnabar-600" t={GROWTH.evolved} />
          <h2 className="font-serif text-2xl font-black text-ink-900">{state.companionName}</h2>
          <L block className="mt-1 text-sm" zhClassName="text-xs text-ink-700" t={evolvedLine(state.companionName, to, REALM[state.realm])} />
          <button
            type="button"
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-jade-700 px-4 text-sm font-semibold text-white hover:bg-jade-900"
            onClick={() => close.current()}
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
