/**
 * Small DOM effects for rewards (proposal-v2 §4): a float that rises from the
 * button you tapped, and icons that fly into the HUD counter. Plain DOM + Web
 * Animations on a fixed layer, so React doesn't re-render; nodes remove themselves.
 * Never blocks input (pointer-events: none). With reduced motion only the target pulses.
 */
import { artUrl } from "../art";
import type { Resource } from "../game/types";
import { iconCount } from "./count";

export const RESOURCE_EMOJI: Record<Resource, string> = { stone: "💎", qi: "✨", wen: "📜" };

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function layer(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  let el = document.getElementById("fx-layer");
  if (!el) {
    el = document.createElement("div");
    el.id = "fx-layer";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:70;overflow:hidden";
    document.body.appendChild(el);
  }
  return el;
}

/** Anything with a position on screen: an element, or a snapshot of where one was. */
export type Origin = { getBoundingClientRect(): DOMRect } | null;

/** Freeze where an element is now (it may be gone by the time the effect plays). */
export function snapshot(el: Element | null): Origin {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { getBoundingClientRect: () => r };
}

function center(el: { getBoundingClientRect(): DOMRect }): [number, number] {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}

function iconNode(resource: Resource): HTMLElement {
  const url = artUrl(`icons/${resource}`);
  if (url) {
    const img = document.createElement("img");
    img.src = url;
    img.alt = "";
    img.style.cssText = "width:26px;height:26px;object-fit:contain";
    return img;
  }
  const span = document.createElement("span");
  span.textContent = RESOURCE_EMOJI[resource];
  span.style.cssText = "font-size:22px;line-height:1";
  return span;
}

/** Briefly pop an element (a HUD counter, a badge). */
export function pulse(el: Origin | Element): void {
  if (!el || !(el as HTMLElement).animate) return;
  (el as HTMLElement).animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.22)", filter: "brightness(1.15)" }, { transform: "scale(1)" }],
    { duration: 420, easing: "ease-out" },
  );
}

/** "+3 💎" rising from a button, with a little seal-stamp pop on the button itself. */
export function floatText(origin: Origin, text: string): void {
  const root = layer();
  if (!root || !origin) return;
  pulse(origin);
  const [x, y] = center(origin);
  const el = document.createElement("div");
  el.textContent = text;
  el.dataset.fxFloat = "";
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);font-weight:900;font-size:20px;color:#fff;white-space:nowrap;text-shadow:0 2px 0 #3b2a20,0 0 6px #3b2a20;`;
  root.appendChild(el);
  const anim = el.animate(
    reducedMotion()
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { transform: "translate(-50%,-40%) scale(.7)", opacity: 0 },
          { transform: "translate(-50%,-110%) scale(1.1)", opacity: 1, offset: 0.25 },
          { transform: "translate(-50%,-260%) scale(1)", opacity: 0 },
        ],
    { duration: reducedMotion() ? 900 : 1100, easing: "ease-out" },
  );
  anim.onfinish = () => el.remove();
}

/**
 * Icons burst from `from` and fly into `to` (normally the HUD counter for that
 * resource), each on its own curve, then the target pulses.
 */
export function flyIcons(from: Origin, to: Element | null, resource: Resource, amount: number): void {
  const root = layer();
  if (!root || !from || !to) return;
  if (reducedMotion()) return pulse(to);
  const [x0, y0] = center(from);
  const [x1, y1] = center(to);
  const n = iconCount(amount);
  let landed = 0;
  for (let i = 0; i < n; i++) {
    const el = iconNode(resource);
    el.dataset.fxFlight = "";
    el.style.position = "absolute";
    el.style.left = `${x0}px`;
    el.style.top = `${y0}px`;
    el.style.marginLeft = "-13px";
    el.style.marginTop = "-13px";
    root.appendChild(el);
    const ang = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const r = 34 + Math.random() * 28;
    const bx = Math.cos(ang) * r;
    const by = Math.sin(ang) * r - 18;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const anim = el.animate(
      [
        { transform: "translate(0,0) scale(.4)", opacity: 0 },
        { transform: `translate(${bx}px,${by}px) scale(1.15)`, opacity: 1, offset: 0.28 },
        { transform: `translate(${bx + (dx - bx) * 0.55}px,${by + (dy - by) * 0.35 - 40}px) scale(1)`, opacity: 1, offset: 0.62 },
        { transform: `translate(${dx}px,${dy}px) scale(.55)`, opacity: 0.9 },
      ],
      { duration: 760 + i * 45, easing: "cubic-bezier(.3,.1,.3,1)" },
    );
    anim.onfinish = () => {
      el.remove();
      if (++landed === 1 || landed === n) pulse(to);
    };
  }
}

/** The HUD counter for a resource (see GameHud). */
export function hudTarget(resource: Resource): Element | null {
  return typeof document === "undefined" ? null : document.querySelector(`[data-resource="${resource}"]`);
}
