import { artUrl } from "../art";
import { REALMS, type PetMood } from "../game/rules";
import type { CompanionId } from "../game/types";
import { COMPANION, REALM, label } from "../i18n";
import { Fox } from "./Fox";

/**
 * The player's spirit companion at a given form (1–5, from the realm).
 * Painted forms come from Codex's evolution sheets (companions/<id>-<stage>);
 * the fox falls back to the hand-drawn SVG fox, others to their emoji.
 */
export function Companion({
  kind,
  stage,
  mood = "welcome",
  size = 120,
  plain = false,
}: {
  kind: CompanionId;
  stage: number;
  mood?: PetMood;
  size?: number;
  /** Static preview: no animation, no mood overlays. */
  plain?: boolean;
}) {
  const s = Math.min(5, Math.max(1, stage));
  const url = artUrl(`companions/${kind}-${s}`);
  const name = label(COMPANION[kind]);
  if (!url) {
    if (kind === "fox") return <Fox mood={mood} size={size} tails={s} />;
    return (
      <span role="img" aria-label={name} className="grid place-items-center" style={{ width: size, height: size, fontSize: size * 0.6 }}>
        {COMPANION[kind].emoji}
      </span>
    );
  }
  const anim = plain ? "" : mood === "celebrate" ? "bounce" : mood === "rest" ? "" : "breathe";
  return (
    <div className={`relative ${anim}`} style={{ width: size, height: size }} role="img" aria-label={name}>
      <img
        src={url}
        alt=""
        draggable={false}
        className="h-full w-full object-contain"
        style={{
          transform: mood === "reminder" ? "rotate(-5deg)" : undefined,
          filter: mood === "rest" ? "saturate(0.85) brightness(0.95)" : undefined,
          transformOrigin: "50% 95%",
        }}
      />
      {!plain && mood === "rest" && (
        <span className="float absolute right-[8%] top-[4%] font-serif font-bold text-ink-700" style={{ fontSize: Math.max(12, size * 0.14) }}>
          Zz
        </span>
      )}
      {!plain && mood === "celebrate" && (
        <span className="twinkle absolute left-[6%] top-[8%]" style={{ fontSize: Math.max(12, size * 0.16) }} aria-hidden>
          ✨
        </span>
      )}
    </div>
  );
}

/** Five forms in a row, growing in size; future forms are dimmed with the realm that unlocks them. */
export function EvolutionPath({ kind, stage, base = 64 }: { kind: CompanionId; stage: number; base?: number }) {
  return (
    <ol className="flex items-end justify-between gap-1" aria-label={`${COMPANION[kind].en} evolution`}>
      {REALMS.map((r, i) => {
        const n = i + 1;
        const size = Math.round(base * (0.62 + 0.095 * n));
        const reached = n <= stage;
        return (
          <li key={r.id} className={`flex flex-col items-center text-center ${n === stage ? "" : ""}`}>
            <div
              className={`rounded-2xl p-1 ${n === stage ? "bg-gold-300/50 ring-2 ring-gold-500" : ""}`}
              style={{ filter: reached ? undefined : "grayscale(1)", opacity: reached ? 1 : 0.35 }}
            >
              <Companion kind={kind} stage={n} size={size} plain={n !== stage} />
            </div>
            <div className="mt-1 text-[10px] leading-tight text-ink-700">
              {reached ? "" : "🔒 "}
              {REALM[r.id].en}
              <span lang="zh" className="block opacity-70">
                ({REALM[r.id].zh})
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
