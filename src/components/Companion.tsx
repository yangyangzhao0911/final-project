import { artUrl } from "../art";
import { REALMS, type PetMood } from "../game/rules";
import type { CompanionId } from "../game/types";
import { COMPANION, REALM, label } from "../i18n";
import { Fox } from "./Fox";
import { WardrobeLayer } from "./WardrobeArt";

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
  worn,
}: {
  kind: CompanionId;
  stage: number;
  mood?: PetMood;
  size?: number;
  /** Static preview: no animation, no mood overlays. */
  plain?: boolean;
  /** Wardrobe items to draw on the companion (F4): "scarf", "lantern", "straw-hat". */
  worn?: string[];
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
      <div
        className="relative h-full w-full"
        style={{ transform: mood === "reminder" ? "rotate(-5deg)" : undefined, transformOrigin: "50% 95%" }}
      >
        <img
          src={url}
          alt=""
          draggable={false}
          className="h-full w-full object-contain"
          style={{ filter: mood === "rest" ? "saturate(0.85) brightness(0.95)" : undefined }}
        />
        {worn && worn.length > 0 && (
          <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden data-wardrobe>
            <WardrobeLayer kind={kind} stage={s} worn={worn} />
          </svg>
        )}
      </div>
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
          <li key={r.id} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <div
              className={`rounded-2xl p-1 ${n === stage ? "bg-gold-300/50 ring-2 ring-gold-500" : ""}`}
              style={{ filter: reached ? undefined : "grayscale(1)", opacity: reached ? 1 : 0.35 }}
            >
              <Companion kind={kind} stage={n} size={size} plain={n !== stage} />
            </div>
            <div className="mt-1 break-words text-[10px] leading-tight text-ink-700">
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
