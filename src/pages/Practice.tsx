import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { newRequestId } from "../api/backend";
import { CATEGORIES, CATEGORY_RULES, GOAL_LIMITS, baseReward } from "../game/rules";
import type { Category, Goals, RecordResult } from "../game/types";
import { BUILDING, CATEGORY, RESOURCE, UNIT } from "../i18n";
import { useGameState } from "../state/GameContext";
import { Button, Card, L, ProgressBar, RESOURCE_ICON, SectionTitle, useFocusTarget } from "../components/ui";
import { SealJournal } from "../components/SealJournal";
import { ArtIcon } from "../art";

const SLEEP_OPTIONS = Array.from({ length: 21 }, (_, i) => 3 + i * 0.5); // 3h – 13h

export function PracticePage() {
  const { state, backend, run, markRecorded } = useGameState();
  const [params] = useSearchParams();
  const focus = params.get("focus");
  useFocusTarget(focus && (CATEGORIES as string[]).includes(focus) ? `habit-${focus}` : null);

  const save = async (category: Category, mode: "add" | "set", amount: number) => {
    const r = await run(
      () => backend.saveDailyRecord({ requestId: newRequestId(), category, mode, amount }),
      (res) => rewardMessage(res),
    );
    if (r) markRecorded();
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-black">
            <L t={{ en: "Daily Practice", zh: "每日修行" }} zhClassName="font-sans text-base font-medium" />
          </h1>
          <p className="text-sm text-ink-700">
            {state.today} · One tap to log; add more any time today <span lang="zh" className="opacity-70">(点一下就记录，可以随时补录)</span>
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="rounded-full bg-paper-50 px-3 py-1">
            💚 <L t={{ en: "Wellness", zh: "健康" }} /> {state.todayScore.wellness}/50
          </span>
          <span className="rounded-full bg-paper-50 px-3 py-1">
            📖 <L t={{ en: "Study", zh: "勤学" }} /> {state.todayScore.study}/10
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <PracticeCard key={c} category={c} onSave={save} />
        ))}
      </div>

      <SealJournal />
      <GoalsEditor />

      <L
        block
        className="text-center text-xs text-ink-700/80"
        t={{
          en: "Goals and rewards are game settings, not medical advice. Adjust them to suit your own body.",
          zh: "以上目标和奖励只是游戏设定，不是医疗或健康建议；请按自己的身体状况调整。",
        }}
      />
    </div>
  );
}

function rewardMessage(r: RecordResult) {
  if (r.baseIncrement <= 0) return { en: "Saved (today's reward for this was already earned)", zh: "已保存（今日该项奖励已领取）" };
  const amount = (r.gainedScaled / 100).toFixed(r.gainedScaled % 100 ? 1 : 0);
  const dest =
    r.destination === "wallet"
      ? { en: "your wallet", zh: "背包" }
      : { en: BUILDING[r.destination].en + " (to claim)", zh: BUILDING[r.destination].zh + "（待领取）" };
  return {
    en: `+${amount} ${RESOURCE[r.resource].en} → ${dest.en}`,
    zh: `+${amount} ${RESOURCE[r.resource].zh} → ${dest.zh}`,
  };
}

function PracticeCard({ category, onSave }: { category: Category; onSave: (c: Category, mode: "add" | "set", n: number) => Promise<void> }) {
  const { state } = useGameState();
  const rule = CATEGORY_RULES[category];
  const label = CATEGORY[category];
  const rec = state.records[category];
  const value = rec?.value ?? 0;
  const goal = state.goalsToday[category];
  const earned = rec?.creditedBase ?? 0;
  const unit = UNIT[rule.unit];
  const [sleep, setSleep] = useState<number>(value || 7.5);
  const [exact, setExact] = useState("");
  const [busy, setBusy] = useState(false);
  const done = rule.kind === "once" ? value > 0 : value >= goal;

  const go = async (mode: "add" | "set", n: number) => {
    setBusy(true);
    await onSave(category, mode, n);
    setBusy(false);
  };

  return (
    <Card
      id={`habit-${category}`}
      className={`relative flex flex-col ${done ? "border-jade-300" : ""} ${state.onboarding.tutorialStep === 2 && category === "water" ? "tutorial-target" : ""}`}
    >
      <div className="mb-2 flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-paper-100 text-2xl" aria-hidden>
          <ArtIcon id={`icons/${category}`} emoji={label.icon} size="1.6em" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg font-bold leading-tight">
            <L t={label} zhClassName="font-sans text-sm" />
          </h3>
          <div className="text-xs text-ink-700/80">
            <L t={label.hint} />
          </div>
        </div>
        {done && <span className="rounded-full bg-jade-700 px-2 py-0.5 text-xs font-bold text-white">✓</span>}
      </div>

      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-semibold tabular-nums">
          {rule.kind === "once" && category === "diet" ? (
            value > 0 ? (
              <L t={{ en: "Logged", zh: "已记录" }} />
            ) : (
              <L t={{ en: "Not yet", zh: "未记录" }} />
            )
          ) : (
            `${value}${rule.kind === "ratio" ? ` / ${goal}` : ""} ${unit.en}`
          )}
        </span>
        <span className="text-xs text-ink-700">
          {RESOURCE_ICON[rule.resource]} {earned}/{rule.cap}
        </span>
      </div>
      <ProgressBar value={rule.kind === "once" ? (value > 0 ? 1 : 0) : value} max={rule.kind === "once" ? 1 : goal} color={done ? "bg-jade-500" : "bg-gold-400"} />

      <div className="mt-3 flex flex-1 flex-wrap items-end gap-2">
        {category === "diet" && (
          <Button kind={value > 0 ? "ghost" : "primary"} className="w-full" disabled={busy || value > 0} onClick={() => go("set", 1)}>
            {value > 0 ? "Ate well today ✓ (好好吃饭了)" : "🍚 I ate today (今天好好吃饭了)"}
          </Button>
        )}
        {category === "sleep" && (
          <div className="flex w-full gap-2">
            <select className="input flex-1" value={sleep} onChange={(e) => setSleep(Number(e.target.value))} aria-label="Sleep hours (睡眠时长)">
              {SLEEP_OPTIONS.map((h) => (
                <option key={h} value={h}>
                  {h} h
                </option>
              ))}
            </select>
            <Button disabled={busy} onClick={() => go("set", sleep)}>
              {value > 0 ? "Update (更新)" : "Save (保存)"}
            </Button>
          </div>
        )}
        {rule.kind === "ratio" &&
          rule.quick.map((q) => (
            <Button key={q} kind="primary" className="flex-1" disabled={busy || value >= rule.maxValue} onClick={() => go("add", q)}>
              +{q} {unit.en}
            </Button>
          ))}
      </div>

      {rule.kind === "ratio" && (
        <details className="mt-2 text-xs text-ink-700">
          <summary className="cursor-pointer select-none py-1">
            <L t={{ en: "Edit today's total", zh: "修改今日总量" }} />
          </summary>
          <form
            className="mt-1 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(exact);
              if (Number.isFinite(n) && n >= 0) void go("set", n).then(() => setExact(""));
            }}
          >
            <input
              className="input flex-1"
              type="number"
              min={0}
              max={rule.maxValue}
              inputMode="numeric"
              placeholder={`${value} ${unit.en}`}
              value={exact}
              onChange={(e) => setExact(e.target.value)}
              aria-label={`Today's total in ${unit.en}`}
            />
            <Button kind="ghost" type="submit" disabled={busy || exact === ""}>
              Save (保存)
            </Button>
          </form>
          <L
            block
            className="mt-1 opacity-80"
            t={{ en: "Lowering never removes rewards; raising again never pays twice.", zh: "调低不会扣除已得奖励，调回也不会重复发放。" }}
          />
        </details>
      )}
      {rule.kind === "ratio" && !done && value > 0 && (
        <div className="mt-2 text-xs text-jade-700">
          Reach your goal for +{rule.cap - baseReward(category, value, goal)} {RESOURCE_ICON[rule.resource]} more{" "}
          <span lang="zh" className="opacity-70">
            (达成目标还可得)
          </span>
        </div>
      )}
    </Card>
  );
}

function GoalsEditor() {
  const { state, backend, run } = useGameState();
  const editable: Category[] = ["exercise", "outdoor", "water", "study"];
  const base = state.goalsNext ?? state.goalsToday;
  const [draft, setDraft] = useState<Goals>(base);
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <SectionTitle
        t={{ en: "Personal Goals", zh: "个人目标" }}
        right={
          <Button
            kind="ghost"
            onClick={() => {
              setDraft(base);
              setOpen((o) => !o);
            }}
          >
            {open ? "Close (收起)" : "Adjust (调整)"}
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {editable.map((c) => (
          <div key={c} className="rounded-xl bg-paper-100 p-2">
            <L t={CATEGORY[c]} className="text-xs font-semibold" />
            <div className="mt-1 font-bold tabular-nums">
              {state.goalsToday[c]} {UNIT[CATEGORY_RULES[c].unit].en}
              {state.goalsNext && state.goalsNext[c] !== state.goalsToday[c] && (
                <span className="ml-1 text-xs font-normal text-cinnabar-600">
                  → {state.goalsNext[c]} tomorrow (明天)
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      {open && (
        <form
          className="mt-3 grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await run(
              () => backend.setGoals(draft),
              (x) => ({ en: `New goals start on ${x.effectiveDate}`, zh: `新目标将于 ${x.effectiveDate} 生效` }),
            );
            if (r) setOpen(false);
          }}
        >
          {editable.map((c) => {
            const [lo, hi] = GOAL_LIMITS[c];
            const step = c === "water" ? 250 : 5;
            return (
              <label key={c} className="grid grid-cols-[8rem_1fr_5rem] items-center gap-2 text-sm">
                <L t={CATEGORY[c]} className="text-xs font-semibold" />
                <input type="range" min={lo} max={hi} step={step} value={draft[c]} onChange={(e) => setDraft({ ...draft, [c]: Number(e.target.value) })} />
                <span className="text-right tabular-nums">
                  {draft[c]} {UNIT[CATEGORY_RULES[c].unit].en}
                </span>
              </label>
            );
          })}
          <L
            block
            className="text-xs text-ink-700"
            t={{
              en: "Changes start tomorrow (so rewards can't be gamed), and ranges are capped so nobody is pushed to extremes.",
              zh: "为防止刷奖励，修改从明天开始生效；范围有上下限，不鼓励过量。",
            }}
          />
          <Button type="submit" kind="secondary">
            Save goals (保存目标)
          </Button>
        </form>
      )}
    </Card>
  );
}
