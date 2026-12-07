/**
 * Seclusion Timer (闭关修炼, proposal-v2 §5.1) at the Scripture Pavilion.
 *
 * The session lives in the backend (start time + length), so it survives a
 * refresh, another tab, or closing the browser. When the time is up it finishes
 * by itself and logs the minutes as ordinary study (same caps; it's a helper,
 * not a bonus). Leaving early offers to log whole minutes from 5 up.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { newRequestId } from "../api/backend";
import { SECLUSION_MIN_LOG, SECLUSION_MINUTES, companionStage, seclusionMinutes } from "../game/rules";
import { RESOURCE_EMOJI, snapshot } from "../fx/flight";
import { bell } from "../fx/sound";
import { SECLUSION, seclusionAsk, seclusionLog, seclusionLogged, type Bi } from "../i18n";
import { useGameState } from "../state/GameContext";
import { rewardFx, rewardMessage } from "../state/useSaveRecord";
import { Companion } from "./Companion";
import { L } from "./L";
import { Button, Card } from "./ui";

// ---- which seclusion view is showing (shared by the card, the chip and the overlay) ----

let overlay = false;
let lastResult: { minutes: number; complete: boolean; gained: string } | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export function showSeclusion(open: boolean) {
  overlay = open;
  if (!open) lastResult = null;
  emit();
}
const useOverlay = () => useSyncExternalStore(subscribe, () => overlay);
const useLastResult = () => useSyncExternalStore(subscribe, () => lastResult);

const pad = (n: number) => String(n).padStart(2, "0");
export function clockText(ms: number) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** The running session as the client sees it, ticking every second. Null when idle. */
export function useSeclusionClock() {
  const { state } = useGameState();
  const s = state.seclusion;
  // backend time can differ from this device's clock (demo days); measure from the state's own clock
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const offset = useMemo(() => state.serverNow - Date.now(), [state.serverNow]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!s) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [s]);
  if (!s) return null;
  const elapsedMs = now + offset - s.startedAt;
  const totalMs = s.minutes * 60_000;
  return {
    startedAt: s.startedAt,
    minutes: s.minutes,
    elapsedMs,
    remainingMs: Math.max(0, totalMs - elapsedMs),
    progress: Math.min(1, Math.max(0, elapsedMs / totalMs)),
    done: elapsedMs >= totalMs,
    studied: seclusionMinutes(elapsedMs, s.minutes).minutes,
  };
}

function useSeclusionActions() {
  const { backend, run, markRecorded } = useGameState();
  const finish = async (originEl: Element | null) => {
    const origin = snapshot(originEl);
    const r = await run(
      () => backend.finishSeclusion(newRequestId()),
      (res) => (res.record ? rewardMessage(res.record) : null),
    );
    if (!r) return;
    if (r.record) {
      markRecorded();
      rewardFx(r.record, origin);
    }
    if (r.complete) bell();
    lastResult = {
      minutes: r.minutes,
      complete: r.complete,
      gained: r.record && r.record.gainedScaled > 0 ? `+${Math.round(r.record.gainedScaled / 100)} ${RESOURCE_EMOJI[r.record.resource]}` : "",
    };
    emit();
  };
  const cancel = () => run(() => backend.cancelSeclusion());
  const start = (minutes: number) => run(() => backend.startSeclusion(minutes));
  return { finish, cancel, start };
}

// ---- the card on the Scripture Pavilion page ----

export function SeclusionCard() {
  const clock = useSeclusionClock();
  const { start } = useSeclusionActions();
  const [len, setLen] = useState<number>(25);
  return (
    <Card className="bg-[linear-gradient(160deg,#2b2f55,#3d3566)] text-paper-50" id="seclusion">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-2xl" aria-hidden>
          🕯️
        </span>
        <h3 className="font-serif text-lg font-bold">
          <L t={SECLUSION.title} zhClassName="font-sans text-sm text-paper-50/80" />
        </h3>
      </div>
      {clock ? (
        <>
          <div className="mb-1 font-serif text-4xl font-black tabular-nums" data-seclusion-remaining>
            {clockText(clock.remainingMs)}
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-gold-400 transition-all" style={{ width: `${clock.progress * 100}%` }} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button kind="primary" onClick={() => showSeclusion(true)}>
              <L t={SECLUSION.enter} />
            </Button>
          </div>
        </>
      ) : (
        <>
          <L block className="mb-3 text-sm text-paper-50/90" zhClassName="text-paper-50/70" t={SECLUSION.intro} />
          <div className="mb-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Session length (时长)">
            {SECLUSION_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={len === m}
                onClick={() => setLen(m)}
                className={`min-h-[44px] rounded-xl border-2 text-sm font-bold ${len === m ? "border-gold-400 bg-gold-400 text-ink-900" : "border-white/30 bg-white/10 text-paper-50 hover:bg-white/20"}`}
              >
                {m} min
              </button>
            ))}
          </div>
          <Button
            kind="primary"
            className="w-full"
            data-seclusion-start
            onClick={async () => {
              const r = await start(len);
              if (r) showSeclusion(true);
            }}
          >
            🕯️ <L t={SECLUSION.begin} />
          </Button>
        </>
      )}
    </Card>
  );
}

// ---- global pieces (rendered once in Layout) ----

/** Finishes a session by itself when its time is up, wherever the player is. */
export function SeclusionWatcher() {
  const clock = useSeclusionClock();
  const { finish } = useSeclusionActions();
  const handled = useRef<number | null>(null);
  useEffect(() => {
    if (!clock?.done || handled.current === clock.startedAt) return;
    handled.current = clock.startedAt;
    void finish(document.querySelector("[data-seclusion-time]"));
  }, [clock?.done, clock?.startedAt, finish]);
  return null;
}

/** While a session runs with the candle view hidden: a small chip under the HUD to return to it. */
export function SeclusionChip() {
  const clock = useSeclusionClock();
  const open = useOverlay();
  if (!clock || open) return null;
  return (
    <button
      type="button"
      onClick={() => showSeclusion(true)}
      className="fixed left-1/2 top-[3.6rem] z-40 flex min-h-[36px] -translate-x-1/2 items-center gap-1.5 rounded-full border-2 border-[#3b2a20] bg-[#2b2f55] px-3 text-xs font-bold text-paper-50 shadow-md sm:top-[4.1rem]"
      data-seclusion-chip
    >
      🕯️ <span className="tabular-nums">{clockText(clock.remainingMs)}</span> · {SECLUSION.chip.en} <span lang="zh">({SECLUSION.chip.zh})</span>
    </button>
  );
}

/** The calm full-screen candle view (a "do not disturb" look). */
export function SeclusionOverlay() {
  const open = useOverlay();
  const result = useLastResult();
  const clock = useSeclusionClock();
  if (!open || (!clock && !result)) return null;
  return createPortal(<OverlayBody clock={clock} result={result} />, document.body);
}

function OverlayBody({ clock, result }: { clock: ReturnType<typeof useSeclusionClock>; result: typeof lastResult }) {
  const { state } = useGameState();
  const { finish, cancel } = useSeclusionActions();
  const [asking, setAsking] = useState(false);
  useWakeLock(!!clock);
  const R = 92;
  const C = 2 * Math.PI * R;
  const progress = clock ? clock.progress : 1;

  const choice = (t: Bi, onClick: () => void, kind: "primary" | "ghost" = "ghost") => (
    <Button kind={kind} className={kind === "ghost" ? "border-white/30 bg-white/10 text-paper-50 hover:bg-white/20" : ""} onClick={onClick}>
      <L t={t} />
    </Button>
  );

  return (
    <div className="fixed inset-0 z-[55] flex flex-col items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_50%_40%,#3d3566_0,#1c1f3d_70%)] px-4 py-8 text-paper-50" role="dialog" aria-label="Seclusion (闭关)" data-seclusion-overlay>
      <div className="relative grid place-items-center">
        <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden>
          <circle cx="110" cy="110" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
          <circle
            cx="110"
            cy="110"
            r={R}
            fill="none"
            stroke="#e9c25a"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
            transform="rotate(-90 110 110)"
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
          <Candle burnt={progress} lit={!!clock} />
        </svg>
      </div>

      {clock ? (
        <>
          <div className="mt-1 font-serif text-5xl font-black tabular-nums" data-seclusion-time>
            {clockText(clock.remainingMs)}
          </div>
          <L block className="mt-1 text-center text-sm text-paper-50/80" t={SECLUSION.quiet} zhClassName="text-paper-50/60" />
          <div className="my-4">
            <Companion kind={state.companion} stage={companionStage(state.realm)} mood="rest" size={84} worn={state.wardrobe.worn} />
          </div>
          {!asking ? (
            <div className="flex flex-wrap justify-center gap-2">
              {choice(SECLUSION.hide, () => showSeclusion(false))}
              {choice(SECLUSION.leave, () => setAsking(true))}
            </div>
          ) : (
            <div className="w-[min(92vw,24rem)] rounded-2xl bg-white/10 p-3 text-center" data-seclusion-ask>
              <L block className="mb-3 text-sm" zhClassName="text-paper-50/70" t={clock.studied >= SECLUSION_MIN_LOG ? seclusionAsk(clock.studied) : SECLUSION.tooShort} />
              <div className="flex flex-wrap justify-center gap-2">
                {clock.studied >= SECLUSION_MIN_LOG ? (
                  <>
                    {choice(seclusionLog(clock.studied), () => void finish(document.querySelector("[data-seclusion-time]")), "primary")}
                    {choice(SECLUSION.dontLog, () => {
                      void cancel();
                      showSeclusion(false);
                    })}
                  </>
                ) : (
                  choice(SECLUSION.leaveNow, () => {
                    void cancel();
                    showSeclusion(false);
                  })
                )}
                {choice(SECLUSION.keep, () => setAsking(false))}
              </div>
            </div>
          )}
        </>
      ) : (
        result && (
          <div className="mt-2 text-center" data-seclusion-done>
            {result.complete && <L block className="font-serif text-2xl font-black text-gold-300" t={SECLUSION.done} zhClassName="font-sans text-sm text-gold-300/80" />}
            {result.minutes > 0 && <L block className="mt-1 text-sm" t={seclusionLogged(result.minutes)} zhClassName="text-paper-50/70" />}
            {result.gained && <div className="mt-1 text-2xl font-black">{result.gained}</div>}
            <div className="my-4 flex justify-center">
              <Companion kind={state.companion} stage={companionStage(state.realm)} mood="celebrate" size={84} worn={state.wardrobe.worn} />
            </div>
            <Button kind="primary" onClick={() => showSeclusion(false)} autoFocus>
              <L t={SECLUSION.back} />
            </Button>
          </div>
        )
      )}
    </div>
  );
}

/** A candle that burns down; flame flickers, incense smoke rises (CSS; still with reduced motion). */
function Candle({ burnt, lit }: { burnt: number; lit: boolean }) {
  const h = 70 - 46 * burnt;
  const top = 160 - h;
  return (
    <g>
      <ellipse cx="110" cy="162" rx="34" ry="8" fill="#8a5a35" />
      <rect x="96" y={top} width="28" height={h} rx="5" fill="#f4e7c9" stroke="#3b2a20" strokeWidth="2.5" />
      <ellipse cx="110" cy={top} rx="14" ry="3.5" fill="#fbf3df" stroke="#3b2a20" strokeWidth="2" />
      <line x1="110" y1={top} x2="110" y2={top - 7} stroke="#3b2a20" strokeWidth="2" />
      {lit && (
        <>
          <circle cx="110" cy={top - 22} r="26" fill="url(#candleGlow)" />
          <path className="flame" d={`M110,${top - 6} C100,${top - 16} 104,${top - 30} 110,${top - 40} C116,${top - 30} 120,${top - 16} 110,${top - 6} Z`} fill="#ffcf5a" stroke="#e07b2a" strokeWidth="1.5" />
          <path className="smoke" d="M150,150 q-6,-12 0,-24 q6,-12 0,-24" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="3" strokeLinecap="round" />
          <path className="smoke" style={{ animationDelay: "2.5s" }} d="M150,150 q6,-12 0,-24 q-6,-12 0,-24" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {/* incense stick in a little burner */}
      <rect x="140" y="152" width="20" height="10" rx="3" fill="#6b4a2b" />
      <line x1="150" y1="152" x2="150" y2="122" stroke="#a0522d" strokeWidth="2" />
      <defs>
        <radialGradient id="candleGlow">
          <stop offset="0" stopColor="#fff2b0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffcf5a" stopOpacity="0" />
        </radialGradient>
      </defs>
    </g>
  );
}

/** Keep the screen awake while the candle view is open (where the browser allows it). */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock
      ?.request("screen")
      .then((l) => (lock = l))
      .catch(() => {});
    return () => {
      void lock?.release().catch(() => {});
    };
  }, [on]);
}
