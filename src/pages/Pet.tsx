import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Fox } from "../components/Fox";
import { Button, Card, L, SectionTitle } from "../components/ui";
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
  const tickled = poked % 5 === 4;

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
      <Card className="flex flex-col items-center text-center">
        <h1 className="mb-1 font-serif text-2xl font-black">
          {state.foxName} <span lang="zh" className="font-sans text-sm font-normal text-ink-700">(小灵狐)</span>
        </h1>
        <button onClick={() => setPoked((p) => p + 1)} aria-label="Pet the fox (摸摸小灵狐)" className="rounded-full focus-visible:outline">
          <Fox mood={tickled ? "celebrate" : mood} size={240} tails={tailsFor(state.realm)} />
        </button>
        <div className="speech relative mt-2 max-w-sm rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">
          <L block className="font-medium" zhClassName="font-normal text-ink-700" t={tickled ? { en: "Hehe, that tickles~", zh: "嘿嘿，好痒～" } : line} />
        </div>
        {state.blessingsToday > 0 && (
          <p className="mt-3 text-sm text-cinnabar-600">
            🌸 Friends sent you {state.blessingsToday} blessing(s)!{" "}
            <span lang="zh" className="opacity-70">
              (仙友送来了祝福)
            </span>
          </p>
        )}
        <p className="mt-3 text-xs text-ink-700">
          🦊 Tails (尾巴): {tailsFor(state.realm)} / 5 — a new tail grows with each realm.
        </p>
        <L
          block
          className="mt-2 text-xs text-ink-700/70"
          t={{
            en: "The fox only reminds you in the app — no push notifications, and it never sulks over a missed day.",
            zh: "小灵狐只在网站内提醒，不会推送通知，也不会因为漏记而难过。",
          }}
        />
      </Card>

      <div className="grid gap-4">
        <Card>
          <SectionTitle t={{ en: "Still Open Today", zh: "今日还可以做" }} />
          {missing.length === 0 ? (
            <L block className="text-sm text-jade-700" t={{ en: "Everything's logged. Well done today!", zh: "全部记录完成，今天辛苦啦！" }} />
          ) : (
            <ul className="flex flex-wrap gap-2">
              {missing.map((c) => (
                <li key={c}>
                  <Link to="/practice" className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-paper-100 px-3 text-sm hover:bg-paper-200">
                    {CATEGORY[c].icon} <L t={CATEGORY[c]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="bg-[linear-gradient(135deg,#fbf8f1,#f4e7c9)]">
          <SectionTitle t={{ en: "Today's Fortune Slip", zh: "今日灵签" }} />
          <p className="font-serif text-xl font-bold text-ink-900">{proverb.en}</p>
          <p lang="zh" className="mt-1 font-serif text-base text-ink-700">
            {proverb.zh}
          </p>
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
      <SectionTitle t={{ en: "One-Minute Breathing", zh: "吐纳一分钟" }} />
      <div className="flex items-center gap-4">
        <div className="grid h-28 w-28 shrink-0 place-items-center">
          <div
            className="grid place-items-center rounded-full bg-jade-300/60 text-sm font-bold text-jade-900 transition-all ease-in-out"
            style={{
              width: running ? (inhale ? 108 : 52) : 72,
              height: running ? (inhale ? 108 : 52) : 72,
              transitionDuration: running ? (inhale ? "4s" : "6s") : "0.4s",
            }}
          >
            {running ? (inhale ? "In" : "Out") : "Still"}
          </div>
        </div>
        <div className="text-sm">
          {running ? (
            <>
              <p className="font-semibold">{inhale ? "Breathe in… (吸气)" : "Breathe out… (呼气)"}</p>
              <p className="text-ink-700">{left}s</p>
              <Button kind="ghost" className="mt-2" onClick={() => setLeft(0)}>
                Stop (停止)
              </Button>
            </>
          ) : (
            <>
              <L block className="mb-2 text-ink-700" t={{ en: "Follow the orb: 4s in, 6s out.", zh: "跟着光团呼吸：吸 4 秒，呼 6 秒。" }} />
              <Button kind="secondary" onClick={() => setLeft(60)}>
                Begin (开始)
              </Button>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
