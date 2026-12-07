import { useEffect, useRef, useState } from "react";
import { newRequestId } from "../api/backend";
import { ArtImg } from "../art";
import { WardrobeIcon } from "../components/WardrobeArt";
import { floatText, snapshot } from "../fx/flight";
import { pluck } from "../fx/sound";
import { Link } from "react-router-dom";
import { Companion, EvolutionPath } from "../components/Companion";
import { habitPlace, placePath } from "../components/map/places";
import { Button, Card, L, ResIcon, SectionTitle } from "../components/ui";
import { CATEGORIES, NAME_MAX, REALMS, WARDROBE, companionStage, petMood } from "../game/rules";
import { CATEGORY, COMPANION, GROWTH, PET_LINES, PROVERBS, REALM, WARDROBE_NAMES, needMore } from "../i18n";
import { pickByDate, useMediaQuery } from "../hooks";
import { useGameState } from "../state/GameContext";

/** Companion Lodge: your companion, its evolution path, today's fortune slip and a breathing exercise. */
export function CompanionContent() {
  const { state, lastRecordAt, backend, run } = useGameState();
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState("");
  const petBtn = useRef<HTMLButtonElement>(null);
  const pet = () => {
    setPoked((p) => p + 1);
    floatText(snapshot(petBtn.current), "💗");
    pluck(poked);
    void backend.petCompanion().then(() => run(async () => undefined));
  };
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
        {renaming ? (
          <form
            className="mb-1 flex w-full max-w-xs gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(async () => {
                await backend.renameCompanion(newName);
                return true;
              }, () => ({ en: `Your companion is now called ${newName.trim()}`, zh: `灵宠改名为 ${newName.trim()}` }));
              if (ok) setRenaming(false);
            }}
          >
            <input className="input flex-1" value={newName} maxLength={NAME_MAX} onChange={(e) => setNewName(e.target.value)} aria-label="Companion name (灵宠名字)" autoFocus />
            <Button type="submit" className="px-3" disabled={!newName.trim()}>
              <L t={GROWTH.save} />
            </Button>
            <Button kind="ghost" type="button" className="px-3" onClick={() => setRenaming(false)}>
              <L t={GROWTH.cancel} />
            </Button>
          </form>
        ) : (
          <h2 className="flex items-center gap-2 font-serif text-2xl font-black">
            {state.companionName}
            <button
              type="button"
              className="rounded-full px-2 py-0.5 font-sans text-xs font-semibold text-jade-700 underline"
              onClick={() => {
                setNewName(state.companionName);
                setRenaming(true);
              }}
              data-rename
            >
              ✎ <L t={GROWTH.rename} />
            </button>
          </h2>
        )}
        <div className="mb-1 text-sm text-ink-700">
          {kind.emoji} {kind.en} <span lang="zh">({kind.zh})</span> · Form {stage}/5
        </div>
        <button ref={petBtn} onClick={pet} aria-label={`Pet ${state.companionName} (摸摸灵宠)`} className="rounded-full focus-visible:outline" data-pet>
          <Companion kind={state.companion} stage={stage} mood={tickled ? "celebrate" : mood} size={240} worn={state.wardrobe.worn} />
        </button>
        <div className="text-xs text-ink-700" data-affection={state.affection}>
          💗 <L t={GROWTH.affection} /> {state.affection} · <L t={GROWTH.petHint} />
        </div>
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
        <WardrobeCard />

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

/** Wardrobe (衣橱): buy once with Scholar's Heart, wear any combination (F4). */
function WardrobeCard() {
  const { state, backend, run } = useGameState();
  return (
    <Card id="wardrobe">
      <SectionTitle t={GROWTH.wardrobe} right={<span className="text-xs text-ink-700"><ResIcon r="wen" /> {state.balances.wen}</span>} />
      <L block className="mb-3 text-xs text-ink-700" t={GROWTH.wardrobeIntro} />
      <ul className="grid grid-cols-3 gap-2">
        {WARDROBE.map((item) => {
          const name = WARDROBE_NAMES[item.id];
          const owned = state.wardrobe.owned.includes(item.id);
          const worn = state.wardrobe.worn.includes(item.id);
          const short = item.cost - state.balances.wen;
          return (
            <li key={item.id} className={`flex min-w-0 flex-col items-center rounded-2xl p-2 text-center ${worn ? "bg-gold-300/40 ring-2 ring-gold-400" : "bg-paper-100"}`} data-wardrobe-item={item.id}>
              <ArtImg id={`fox/wardrobe-${item.id}`} className="h-16 w-16 object-contain" fallback={<WardrobeIcon id={item.id} size={64} />} />
              <L block className="mt-1 text-xs font-bold leading-tight" zhClassName="font-normal" t={name} />
              {owned ? (
                <Button
                  kind={worn ? "ghost" : "secondary"}
                  className="mt-2 min-h-[36px] w-full !whitespace-normal px-2 py-1 text-xs"
                  onClick={() => run(() => backend.setWorn(item.id, !worn))}
                >
                  <L t={worn ? GROWTH.takeOff : GROWTH.wear} zhClassName="text-[10px]" />
                </Button>
              ) : (
                <Button
                  kind={short > 0 ? "ghost" : "primary"}
                  className="mt-2 min-h-[36px] w-full !whitespace-normal px-2 py-1 text-xs"
                  disabled={short > 0}
                  onClick={() =>
                    run(
                      () => backend.buyWardrobe(newRequestId(), item.id),
                      () => ({ en: `${state.companionName} is wearing the ${name.en}!`, zh: `${state.companionName}戴上了${name.zh}！` }),
                    )
                  }
                >
                  {short > 0 ? <L t={needMore(short)} zhClassName="text-[10px]" /> : <><ResIcon r="wen" /> {item.cost} · <L t={GROWTH.buy} zhClassName="text-[10px]" /></>}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
