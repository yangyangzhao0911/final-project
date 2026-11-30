import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Fox } from "../components/Fox";
import { Button, Card, SectionTitle } from "../components/ui";
import { CATEGORIES, petMood, tailsFor } from "../game/rules";
import { CATEGORY, PET_LINES, PROVERBS } from "../i18n";
import { pickByDate } from "../hooks";
import { useGameState } from "../state/GameContext";

export function PetPage() {
  const { state, lastRecordAt } = useGameState();
  const mood = petMood(state.records, state.goalsToday, Date.now() - lastRecordAt < 60_000);
  const line = pickByDate(PET_LINES[mood], state.today);
  const proverb = pickByDate(PROVERBS, state.today, 7);
  const missing = CATEGORIES.filter((c) => (state.records[c]?.value ?? 0) <= 0);
  const [poked, setPoked] = useState(0);

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
      <Card className="flex flex-col items-center text-center">
        <button onClick={() => setPoked((p) => p + 1)} aria-label="摸摸小灵狐 Pet the fox" className="rounded-full focus-visible:outline">
          <Fox mood={poked % 5 === 4 ? "celebrate" : mood} size={240} tails={tailsFor(state.realm)} />
        </button>
        <div className="speech relative mt-2 max-w-sm rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
          <p className="font-medium">{poked % 5 === 4 ? "嘿嘿，好痒～" : line.zh}</p>
          <p className="text-ink-700/80">{poked % 5 === 4 ? "Hehe, that tickles~" : line.en}</p>
        </div>
        {state.blessingsToday > 0 && (
          <p className="mt-3 text-sm text-cinnabar-600">
            🌸 仙友送来了 {state.blessingsToday} 份祝福！ Friends sent you {state.blessingsToday} blessing(s)!
          </p>
        )}
        <p className="mt-3 text-xs text-ink-700">
          🦊 尾巴 Tails: {tailsFor(state.realm)} / 5 — 境界提升时会长出新尾巴。 A new tail grows with each realm.
        </p>
        <p className="mt-2 text-xs text-ink-700/70">小灵狐只在网站内提醒，不会推送通知，也不会因为漏记而难过。 The fox only reminds you in the app — no push notifications, and it never sulks over a missed day.</p>
      </Card>

      <div className="grid gap-4">
        <Card>
          <SectionTitle t={{ zh: "今日还可以做", en: "Still open today" }} />
          {missing.length === 0 ? (
            <p className="text-sm text-jade-700">全部记录完成，今天辛苦啦！ Everything's logged. Well done today!</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {missing.map((c) => (
                <li key={c}>
                  <Link to="/practice" className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-paper-100 px-3 text-sm hover:bg-paper-200">
                    {CATEGORY[c].icon} {CATEGORY[c].zh} <span className="text-xs opacity-70">{CATEGORY[c].en}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="bg-[linear-gradient(135deg,#fbf8f1,#f4e7c9)]">
          <SectionTitle t={{ zh: "今日灵签", en: "Today's fortune slip" }} />
          <p className="font-serif text-xl font-bold text-ink-900">{proverb.zh}</p>
          <p className="mt-1 text-sm text-ink-700">{proverb.en}</p>
        </Card>

        <BreathingCard />
      </div>
    </div>
  );
}

/** 吐纳 — a one-minute guided breath (4s in, 6s out). Purely calming: no reward, so nothing to game. */
function BreathingCard() {
  const [left, setLeft] = useState(0);
  const running = left > 0;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  const elapsed = 60 - left;
  const inhale = elapsed % 10 < 4;
  return (
    <Card>
      <SectionTitle t={{ zh: "吐纳一分钟", en: "One-minute breathing" }} />
      <div className="flex items-center gap-4">
        <div className="grid h-28 w-28 shrink-0 place-items-center">
          <div
            className="grid place-items-center rounded-full bg-jade-300/60 font-serif text-lg font-bold text-jade-900 transition-all ease-in-out"
            style={{
              width: running ? (inhale ? 108 : 52) : 72,
              height: running ? (inhale ? 108 : 52) : 72,
              transitionDuration: running ? (inhale ? "4s" : "6s") : "0.4s",
            }}
          >
            {running ? (inhale ? "吸" : "呼") : "静"}
          </div>
        </div>
        <div className="text-sm">
          {running ? (
            <>
              <p className="font-semibold">{inhale ? "吸气… Breathe in…" : "呼气… Breathe out…"}</p>
              <p className="text-ink-700">{left}s</p>
              <Button kind="ghost" className="mt-2" onClick={() => setLeft(0)}>
                停止 Stop
              </Button>
            </>
          ) : (
            <>
              <p className="mb-2 text-ink-700">跟着光团呼吸：吸 4 秒，呼 6 秒。 Follow the orb: 4s in, 6s out.</p>
              <Button kind="secondary" onClick={() => setLeft(60)}>
                开始 Begin
              </Button>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
