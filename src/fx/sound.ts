/**
 * Optional sounds and vibration (proposal-v2 §4), synthesized in the browser with
 * Web Audio — no audio files, nothing downloaded. Off by default; the choice is a
 * per-device preference (localStorage), not game data.
 */
const KEY = "immortal-life.sound";

export function soundOn(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    globalThis.localStorage?.setItem(KEY, on ? "1" : "0");
  } catch {
    /* storage unavailable: the toggle lasts until reload */
  }
}

let ctx: AudioContext | null = null;
/** Created on first use only, which is always right after a tap (browsers require a gesture). */
function audio(): AudioContext | null {
  if (!soundOn() || typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One soft partial with an exponential decay. */
function tone(a: AudioContext, freq: number, start: number, dur: number, gain: number, type: OscillatorType = "sine") {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(a.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

/** A guqin-like pluck (logging a habit). Pentatonic, so repeated plucks never clash. */
export function pluck(step = 0): void {
  const a = audio();
  if (!a) return;
  const scale = [392, 440, 523.25, 587.33, 659.25]; // G A C D E
  const f = scale[Math.abs(step) % scale.length];
  const t = a.currentTime;
  tone(a, f, t, 0.9, 0.18, "triangle");
  tone(a, f * 2, t, 0.35, 0.05);
}

/** A small wind chime (claiming rewards). */
export function chime(): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(a, f, t + i * 0.07, 1.1, 0.07));
}

/** A temple bell (upgrades, the Dawn Bell): a low fundamental with inharmonic partials. */
export function bell(): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const f = 196;
  tone(a, f, t, 3.2, 0.22);
  tone(a, f * 2.76, t, 2.2, 0.08);
  tone(a, f * 5.4, t, 1.2, 0.04);
  tone(a, f * 0.5, t, 3.6, 0.07);
}

/** A short vibration where supported (claims, upgrades). */
export function buzz(ms = 18): void {
  if (!soundOn()) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}
