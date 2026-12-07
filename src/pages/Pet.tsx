import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Companion, EvolutionPath } from "../components/Companion";
import { habitPlace, placePath } from "../components/map/places";
import { Button, Card, L, SectionTitle } from "../components/ui";
import { CATEGORIES, REALMS, companionStage, petMood } from "../game/rules";
import { CATEGORY, COMPANION, PET_LINES, PROVERBS, REALM } from "../i18n";
import { pickByDate, useMediaQuery } from "../hooks";
import { useGameState } from "../state/GameContext";

/** Companion Lodge: your companion, its evolution path, today's fortune slip and a breathing exercise. */
export function CompanionContent() {
  const { state, lastRecordAt } = useGameState();
  const mood = petMood(state.records, state.goalsToday, Date.now() - lastRecordAt < 60_000);
  const line = pickByDate(PET_LINES[mood], state.today);
  const proverb = pickByDate(PROVERBS, state.today, 7);
  const missing = CATEGORIES.filter((c) => (state.records[c]?.value ?? 0) <= 0);
  const [poked, setPoked] = useState(0);
  const tickled = poked % 5 === 4;
  const stage = companionStage(state.realm);
  const kind = COMPANION[state.companion];
  const narrow = useMediaQuery("(max-width: 430px)");

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1fr] [&>*]:min-w-0">
      <Card className="flex flex-col items-center text-center">
        <h2 className="font-serif text-2xl font-black">{state.companionName}</h2>
        <div className="mb-1 text-sm text-ink-700">
          {kind.emoji} {kind.en} <span lang="zh">({kind.zh})</span> · Form {stage}/5
        </div>
        <button onClick={() => setPoked((p) => p + 1)} aria-label={`Pet ${state.companionName} (摸摸灵宠)`} className="rounded-full focus-visible:outline">
          <Companion kind={state.companion} stage={stage} mood={tickled ? "celebrate" : mood} size={240} />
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
        <L
          block
          className="mt-3 text-xs text-ink-700/70"
          t={{
            en: `${state.companionName} only reminds you in the app — no push notifications, and never sulks over a missed day.`,
            zh: `${state.companionName}只在网站内提醒，不会推送通知，也不会因为漏记而难过。`,
          }}
        />
      </Card>

      <div className="grid gap-4">
        <Card>
          <SectionTitle t={{ en: "Evolution Path", zh: "成长之路" }} />
          <EvolutionPath kind={state.companion} stage={stage} base={narrow ? 50 : 68} />
          <L
            block
            className="mt-2 text-xs text-ink-700"
            t={
              stage < 5
                ? { en: `${kind.blurb.en} It evolves when you reach ${REALM[REALMS[stage].id].en}.`, zh: `${kind.blurb.zh}达到${REALM[REALMS[stage].id].zh}时进化。` }
                : { en: `${kind.blurb.en} It has reached its final form.`, zh: `${kind.blurb.zh}已达最终形态。` }
            }
          />
        </Card>

        <Card>
          <SectionTitle t={{ en: "Still Open Today", zh: "今日还可以做" }} />
          {missing.length === 0 ? (
            <L block className="text-sm text-jade-700" t={{ en: "Everything's logged. Well done today!", zh: "全部记录完成，今天辛苦啦！" }} />
          ) : (
            <ul className="flex flex-wrap gap-2">
              {missing.map((c) => (
                <li key={c}>
                  <Link to={placePath(habitPlace(c))} className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-paper-100 px-3 text-sm hover:bg-paper-200">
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
