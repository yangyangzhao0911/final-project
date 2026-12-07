import { useState } from "react";
import { Link } from "react-router-dom";
import { ArtImg, ArtIcon } from "../art";
import { CATEGORIES, CATEGORY_RULES, habitDone } from "../game/rules";
import type { Category } from "../game/types";
import { CATEGORY, OPEN_TRAINING, QUICK_LOG, UNIT } from "../i18n";
import { useGameState } from "../state/GameContext";
import { useSaveRecord } from "../state/useSaveRecord";
import { placePath } from "./map/places";
import { Button, L, Modal } from "./ui";

const SLEEP_OPTIONS = Array.from({ length: 21 }, (_, i) => 3 + i * 0.5);

/**
 * The Quick Log talisman (符, proposal-v2 §3.2): a floating button on the map and
 * every place page that opens all six habits as compact rows — two taps to log.
 */
export function QuickLog() {
  const [open, setOpen] = useState(false);
  const { state } = useGameState();
  const nudge = state.onboarding.tutorialStep === 2;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-3 right-3 z-40 drop-shadow-lg transition hover:-translate-y-0.5 active:scale-95"
        aria-label={`${QUICK_LOG.en} (${QUICK_LOG.zh}) — log a habit`}
        data-quick-log
      >
        <span className={`block rounded-xl ${nudge ? "tutorial-target" : ""}`} data-quick-log-nudge={nudge || undefined}>
          <ArtImg id="ui/talisman-quicklog" className="talisman-sway h-[76px] w-auto" fallback={<Talisman />} />
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} label="Quick Log">
        <QuickLogSheet onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

/** Drawn talisman: yellow paper, a red brush character and the label. */
function Talisman() {
  return (
    <span className="talisman-sway relative flex h-[76px] w-[54px] flex-col items-center rounded-md border-2 border-[#3b2a20] bg-[linear-gradient(180deg,#f7dd7a,#efc853)] pt-1 shadow-inner">
      <span className="absolute -top-2 left-1/2 h-3 w-1 -translate-x-1/2 rounded-full bg-cinnabar-600" aria-hidden />
      <span lang="zh" className="font-serif text-[26px] font-black leading-none text-cinnabar-600" aria-hidden>
        符
      </span>
      <span className="mt-0.5 h-px w-8 bg-cinnabar-600/60" aria-hidden />
      <span className="mt-0.5 px-0.5 text-center text-[9px] font-bold leading-[1.05] text-[#5a2a14]">
        Quick
        <br />
        Log
      </span>
    </span>
  );
}

function QuickLogSheet({ onClose }: { onClose: () => void }) {
  return (
    <div>
      <h2 className="mb-1 font-serif text-xl font-black">
        <L t={QUICK_LOG} zhClassName="font-sans text-sm" />
      </h2>
      <L block className="mb-3 text-xs text-ink-700" t={{ en: "Tap to add to today. Rewards go where they always do.", zh: "点一下就加到今天，奖励照常发放。" }} />
      <ul className="grid gap-2">
        {CATEGORIES.map((c) => (
          <QuickRow key={c} category={c} />
        ))}
      </ul>
      <Link
        to={placePath("training")}
        onClick={onClose}
        className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-paper-200 bg-paper-100 px-3 text-sm font-semibold hover:bg-paper-200"
      >
        <L t={OPEN_TRAINING} /> →
      </Link>
    </div>
  );
}

function QuickRow({ category }: { category: Category }) {
  const { state } = useGameState();
  const save = useSaveRecord();
  const rule = CATEGORY_RULES[category];
  const value = state.records[category]?.value ?? 0;
  const goal = state.goalsToday[category];
  const unit = UNIT[rule.unit].en;
  const done = habitDone(category, value, goal);
  const [sleep, setSleep] = useState<number>(value || 7.5);
  const [busy, setBusy] = useState(false);
  const go = async (mode: "add" | "set", n: number, origin?: Element | null) => {
    setBusy(true);
    await save(category, mode, n, origin);
    setBusy(false);
  };
  const tutorial = state.onboarding.tutorialStep === 2 && category === "water";

  const status =
    category === "diet"
      ? value > 0
        ? "✓"
        : ""
      : category === "sleep"
        ? value > 0
          ? `${value} h ✓`
          : ""
        : `${value}/${goal} ${unit}`;

  return (
    <li className={`flex flex-wrap items-center gap-2 rounded-xl p-2 ${done ? "bg-jade-50" : "bg-paper-100"}`} data-quick-row={category}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-xl" aria-hidden>
        <ArtIcon id={`icons/${category}`} emoji={CATEGORY[category].icon} size="1.3em" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <L t={CATEGORY[category]} className="text-sm font-semibold" zhClassName="text-xs" />
        <span className="block text-[11px] tabular-nums text-ink-700">{status}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {category === "diet" && (
          <Button kind={value > 0 ? "ghost" : "primary"} className="min-h-[40px] px-3 py-1" disabled={busy || value > 0} onClick={(e) => go("set", 1, e.currentTarget)}>
            {value > 0 ? "Ate ✓ (已吃)" : "🍚 I ate (吃了)"}
          </Button>
        )}
        {category === "sleep" && (
          <>
            <select className="input min-h-[40px] w-[5.5rem] py-1 text-sm" value={sleep} onChange={(e) => setSleep(Number(e.target.value))} aria-label="Sleep hours (睡眠时长)">
              {SLEEP_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h} h
                </option>
              ))}
            </select>
            <Button className="min-h-[40px] px-3 py-1" disabled={busy} onClick={(e) => go("set", sleep, e.currentTarget)}>
              {value > 0 ? "Update" : "Save"}
            </Button>
          </>
        )}
        {rule.kind === "ratio" &&
          rule.quick.slice(-2).map((q, i) => (
            <Button
              key={q}
              kind="primary"
              className={`min-h-[40px] px-2.5 py-1 ${tutorial && i === 0 ? "tutorial-target" : ""}`}
              disabled={busy || value >= rule.maxValue}
              onClick={(e) => go("add", q, e.currentTarget)}
            >
              +{q} {unit}
            </Button>
          ))}
      </span>
    </li>
  );
}
