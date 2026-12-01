import { useState } from "react";
import { WorldMap } from "../components/map/WorldMap";
import { Companion } from "../components/Companion";
import { L } from "../components/L";
import { Button } from "../components/ui";
import { CATEGORY_RULES, COMPANIONS, DEFAULT_GOALS, GOAL_LIMITS, NAME_MAX, cleanName } from "../game/rules";
import type { Category, CompanionId, Goals } from "../game/types";
import { CATEGORY, COMPANION, SECT_NAME_SUGGESTIONS, UNIT, errorText, type Bi } from "../i18n";
import { useGame } from "../state/GameContext";

const EDITABLE: Category[] = ["exercise", "outdoor", "water", "study"];

/**
 * Founding steps 2–4 (step 1 is creating the account): name the sect, name the
 * fox, set first goals. The goals apply today; later changes start tomorrow.
 */
export function FoundingPage() {
  const { backend, refresh, state } = useGame();
  const [step, setStep] = useState(2);
  const [sectName, setSectName] = useState("");
  const [companion, setCompanion] = useState<CompanionId | null>(null);
  const [companionName, setCompanionName] = useState("");
  const [goals, setGoals] = useState<Goals>({ ...DEFAULT_GOALS });
  const [error, setError] = useState<Bi | null>(null);
  const [busy, setBusy] = useState(false);

  const nextFrom = (value: string, go: () => void) => {
    if (!cleanName(value)) return setError({ en: `Choose a name of 1–${NAME_MAX} characters`, zh: `请取一个 1–${NAME_MAX} 个字的名字` });
    setError(null);
    go();
  };

  const finish = async () => {
    setBusy(true);
    setError(null);
    try {
      await backend.completeFounding({ sectName, companion: companion ?? "fox", companionName, goals });
      window.location.hash = "#/";
      await refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#f6cfae]">
      <div className="absolute inset-0 opacity-90" style={{ filter: "blur(2px)" }}>
        <WorldMap still className="h-full w-full" levels={{ hall: 1, mine: 1, array: 1 }} decorations={{}} time="dusk" focus="island" />
      </div>
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center p-4">
        <div className="pop w-full max-w-lg rounded-3xl border-4 border-[#3b2a20] bg-[#fbf3df] p-6 shadow-2xl">
          <Progress step={step} />

          {step === 2 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                nextFrom(sectName, () => setStep(3));
              }}
            >
              <h1 className="mb-1 font-serif text-2xl font-black">
                <L t={{ en: "Name your sect", zh: "为宗门命名" }} zhClassName="font-sans text-base" />
              </h1>
              <p className="mb-3 text-sm text-ink-700">Welcome, {state?.user.username}. Every great sect begins with a name.</p>
              <input className="input" value={sectName} maxLength={NAME_MAX} onChange={(e) => setSectName(e.target.value)} placeholder="Azure Cloud Sect" aria-label="Sect name (宗门名称)" autoFocus />
              <Chips items={SECT_NAME_SUGGESTIONS} onPick={(b) => setSectName(b.en)} />
              <ErrorLine error={error} />
              <Button type="submit" className="mt-4 w-full">
                Next (下一步) →
              </Button>
            </form>
          )}

          {step === 3 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!companion) return setError({ en: "Choose a companion first", zh: "请先选择一只灵宠" });
                nextFrom(companionName, () => setStep(4));
              }}
            >
              <h1 className="font-serif text-2xl font-black">
                <L t={{ en: "Choose your companion", zh: "选择你的灵宠" }} zhClassName="font-sans text-base" />
              </h1>
              <p className="mb-3 text-sm text-ink-700">A spirit companion will guide you around {cleanName(sectName) ?? "the sect"} and grow with every realm you reach.</p>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Companion (灵宠)">
                {COMPANIONS.map((id) => {
                  const c = COMPANION[id];
                  const on = companion === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      data-companion={id}
                      onClick={() => {
                        setCompanion(id);
                        setError(null);
                        // keep a typed name; otherwise suggest this companion's first name
                        if (!companionName || COMPANIONS.some((k) => COMPANION[k].names.some((n) => n.en === companionName))) setCompanionName(c.names[0].en);
                      }}
                      className={`flex flex-col items-center rounded-2xl border-4 p-2 text-center transition ${on ? "border-cinnabar-500 bg-white shadow-md" : "border-transparent bg-white/60 hover:bg-white"}`}
                    >
                      <div className="relative">
                        <Companion kind={id} stage={1} size={86} mood={on ? "celebrate" : "welcome"} />
                        <div className="absolute -right-6 bottom-0 rounded-full border-2 border-white bg-paper-100 opacity-80" title="Final form">
                          <Companion kind={id} stage={5} size={40} plain />
                        </div>
                      </div>
                      <div className="mt-1 text-xs font-bold leading-tight">
                        {c.en}
                        <span lang="zh" className="block font-normal text-ink-700">
                          ({c.zh})
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] leading-snug text-ink-700">{c.blurb.en}</div>
                    </button>
                  );
                })}
              </div>
              {companion && (
                <div className="pop mt-3">
                  <label className="block text-sm font-semibold">
                    <L t={{ en: `Name your ${COMPANION[companion].en.split(" ").pop()?.toLowerCase()}`, zh: "为灵宠取名" }} />
                    <input
                      className="input mt-1"
                      value={companionName}
                      maxLength={NAME_MAX}
                      onChange={(e) => setCompanionName(e.target.value)}
                      placeholder={COMPANION[companion].names[0].en}
                      aria-label="Companion name (灵宠名字)"
                    />
                  </label>
                  <Chips items={COMPANION[companion].names} onPick={(b) => setCompanionName(b.en)} />
                </div>
              )}
              <ErrorLine error={error} />
              <div className="mt-4 flex gap-2">
                <Button type="button" kind="ghost" onClick={() => setStep(2)}>
                  ← Back
                </Button>
                <Button type="submit" className="flex-1">
                  Next (下一步) →
                </Button>
              </div>
            </form>
          )}

          {step === 4 && (
            <div>
              <h1 className="mb-1 font-serif text-2xl font-black">
                <L t={{ en: "Set your daily goals", zh: "设定每日目标" }} zhClassName="font-sans text-base" />
              </h1>
              <p className="mb-3 text-sm text-ink-700">
                {cleanName(companionName) ?? "Your companion"} will cheer you on. Meals and sleep simply count when you log them.
              </p>
              <div className="grid gap-3">
                {EDITABLE.map((c) => {
                  const [lo, hi] = GOAL_LIMITS[c];
                  return (
                    <label key={c} className="grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-2 text-sm">
                      <L t={CATEGORY[c]} className="text-xs font-semibold" />
                      <input type="range" min={lo} max={hi} step={c === "water" ? 250 : 5} value={goals[c]} onChange={(e) => setGoals({ ...goals, [c]: Number(e.target.value) })} />
                      <span className="text-right tabular-nums">
                        {goals[c]} {UNIT[CATEGORY_RULES[c].unit].en}
                      </span>
                    </label>
                  );
                })}
              </div>
              <L
                block
                className="mt-3 text-xs text-ink-700"
                t={{ en: "These goals start today. You can change them later (changes start the next day). Game settings, not medical advice.", zh: "目标从今天开始生效，之后可随时调整（次日生效）。仅为游戏设定，不是医疗建议。" }}
              />
              <ErrorLine error={error} />
              <div className="mt-4 flex gap-2">
                <Button type="button" kind="ghost" onClick={() => setStep(3)}>
                  ← Back
                </Button>
                <Button type="button" className="flex-1" disabled={busy} onClick={finish}>
                  Found {cleanName(sectName) ?? "my sect"} (开宗立派)
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-ink-700" aria-label={`Step ${step} of 4`}>
      {[1, 2, 3, 4].map((s) => (
        <span key={s} className={`h-2 flex-1 rounded-full ${s <= step ? "bg-cinnabar-500" : "bg-paper-200"}`} />
      ))}
      <span className="whitespace-nowrap">Step {step} of 4</span>
    </div>
  );
}

function Chips({ items, onPick }: { items: Bi[]; onPick: (b: Bi) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((b) => (
        <button key={b.en} type="button" onClick={() => onPick(b)} className="min-h-[36px] rounded-full border-2 border-[#3b2a20]/30 bg-white px-3 text-xs font-semibold hover:border-cinnabar-500">
          <L t={b} />
        </button>
      ))}
    </div>
  );
}

function ErrorLine({ error }: { error: Bi | null }) {
  if (!error) return null;
  return (
    <div className="mt-2 rounded-lg bg-cinnabar-400/15 px-3 py-2 text-sm text-cinnabar-600" role="alert">
      <L t={error} />
    </div>
  );
}
