import { useState, type ReactNode } from "react";
import { ArtImg } from "../art";
import { Fox } from "../components/Fox";
import { L } from "../components/L";
import { WorldMap } from "../components/map/WorldMap";
import { Petals } from "../components/Petals";
import { PROLOGUE } from "../i18n";

const FULL = { hall: 4, mine: 4, array: 4 };
const DECOR = { 1: "peach", 2: "peach", 3: "spring", 4: "peony", 5: "bamboo", 6: "peach" };

/** Code-drawn stand-ins until Codex's prologue paintings exist. */
const FALLBACKS: ReactNode[] = [
  <div key="1" className="h-full w-full" style={{ filter: "saturate(0.45) brightness(0.85)" }}>
    <WorldMap still className="h-full w-full" levels={{ hall: 1, mine: 1, array: 1 }} decorations={{}} time="night" focus="island" />
  </div>,
  <div key="2" className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_55%,#ffe9b0_0,#f4b98c_35%,#4b3a5e_100%)]">
    <div className="relative">
      <svg className="absolute -right-16 -top-2" width="70" height="150" viewBox="0 0 70 150" aria-hidden>
        <circle cx="35" cy="78" r="44" fill="#ffd98a" opacity="0.55" />
        <line x1="35" y1="0" x2="35" y2="40" stroke="#3b2a20" strokeWidth="3" />
        <rect x="22" y="38" width="26" height="8" rx="2" fill="#e9c25a" stroke="#3b2a20" strokeWidth="3" />
        <ellipse cx="35" cy="76" rx="26" ry="32" fill="#e0482f" stroke="#3b2a20" strokeWidth="4" />
        <path d="M22,76 h26 M35,46 v60" stroke="#a5301f" strokeWidth="2" opacity="0.7" />
        <rect x="22" y="104" width="26" height="8" rx="2" fill="#e9c25a" stroke="#3b2a20" strokeWidth="3" />
        <path d="M30,112 v24 M35,112 v30 M40,112 v24" stroke="#c8402b" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <Fox mood="welcome" size={280} />
    </div>
  </div>,
  <div key="3" className="relative h-full w-full">
    <WorldMap still className="h-full w-full" levels={FULL} decorations={DECOR} time="day" focus="island" />
    <Petals count={20} />
  </div>,
];

/** Three-panel story shown before founding (first time on this browser). Tap to advance; Skip anytime. */
export function Prologue({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const next = () => (i < PROLOGUE.length - 1 ? setI(i + 1) : onDone());
  const panel = PROLOGUE[i];
  return (
    <div
      className="relative h-[100dvh] w-full cursor-pointer overflow-hidden bg-ink-900"
      onClick={next}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") && next()}
      role="button"
      tabIndex={0}
      aria-label="Next (继续)"
    >
      <div key={i} className="fade-in absolute inset-0">
        <ArtImg id={panel.art} className="h-full w-full object-cover" fallback={FALLBACKS[i]} />
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDone();
        }}
        className="absolute right-4 top-4 z-10 rounded-full border-2 border-[#3b2a20] bg-paper-50/90 px-4 py-2 text-sm font-bold text-ink-900 shadow-md"
      >
        Skip (跳过) ›
      </button>
      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center p-4 pb-8">
        <div key={`t${i}`} className="w-full max-w-2xl rounded-3xl border-4 border-[#3b2a20] bg-[#fbf3df]/95 px-6 py-5 text-center shadow-xl">
          <L block t={panel.line} className="brush-reveal font-serif text-lg font-bold text-ink-900 sm:text-xl" zhClassName="mt-1 font-sans text-sm font-normal text-ink-700" />
          <div className="mt-3 flex items-center justify-center gap-2" aria-hidden>
            {PROLOGUE.map((_, j) => (
              <span key={j} className={`h-2.5 w-2.5 rounded-full ${j === i ? "bg-cinnabar-500" : "bg-paper-200"}`} />
            ))}
          </div>
          <div className="mt-2 text-xs text-ink-700">{i < PROLOGUE.length - 1 ? "Tap to continue (点击继续)" : "Tap to begin (点击开始)"}</div>
        </div>
      </div>
    </div>
  );
}
