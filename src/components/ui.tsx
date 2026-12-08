import { useEffect, useRef, type ReactNode } from "react";
import type { Bi } from "../i18n";
import { RESOURCE, label } from "../i18n";
import type { Resource } from "../game/types";
import { useGame } from "../state/GameContext";
import { ArtIcon } from "../art";
import { L } from "./L";

export { L };

export const RESOURCE_ICON: Record<Resource, string> = { stone: "💎", qi: "✨", wen: "📜" };

/** A resource's painted icon (icons/<resource>), or its emoji until the picture exists. */
export function ResIcon({ r, size = "1.15em" }: { r: Resource; size?: string }) {
  return <ArtIcon id={`icons/${r}`} emoji={RESOURCE_ICON[r]} size={size} />;
}

export function ResourcePill({ resource, amount, compact }: { resource: Resource; amount: number; compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-gold-500/40 bg-paper-50/90 px-2.5 py-1 text-sm font-semibold text-ink-800 shadow-sm"
      title={label(RESOURCE[resource])}
    >
      <ArtIcon id={`icons/${resource}`} emoji={RESOURCE_ICON[resource]} />
      <span className="tabular-nums">{amount}</span>
      {!compact && <span className="hidden text-xs font-normal text-ink-700/70 xl:inline">{RESOURCE[resource].en}</span>}
    </span>
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-2xl border border-paper-200 bg-paper-50/95 p-4 shadow-sm ${className}`}>
      {children}
    </section>
  );
}

/** Scroll to the element with this id and pulse a highlight ring (used when arriving from a map place). */
export function useFocusTarget(id: string | null) {
  useEffect(() => {
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("focus-flash");
    const t = setTimeout(() => el.classList.remove("focus-flash"), 2400);
    return () => clearTimeout(t);
  }, [id]);
}

export function SectionTitle({ t, right }: { t: Bi; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-2">
      <h2 className="font-serif text-xl font-bold text-ink-900">
        <L t={t} zhClassName="font-sans text-ink-700" />
      </h2>
      {right}
    </div>
  );
}

type BtnKind = "primary" | "secondary" | "ghost" | "danger";
const BTN: Record<BtnKind, string> = {
  primary: "bg-cinnabar-500 text-white hover:bg-cinnabar-600 shadow-sm",
  secondary: "bg-jade-700 text-white hover:bg-jade-900 shadow-sm",
  ghost: "bg-paper-100 text-ink-800 hover:bg-paper-200 border border-paper-200",
  danger: "bg-white text-cinnabar-600 border border-cinnabar-400 hover:bg-cinnabar-400/10",
};

export function Button({
  kind = "primary",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind }) {
  return (
    <button
      {...rest}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-45 ${BTN[kind]} ${className}`}
    />
  );
}

export function Modal({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="pop max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-paper-200 bg-paper-50 p-5 shadow-2xl outline-none sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useGame();
  return (
    // on phones, keep clear of the map's zoom buttons on the right; toasts never take taps (nothing in them to press)
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex flex-col items-center gap-2 pl-4 pr-16 sm:px-4 md:bottom-8" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pop max-w-sm rounded-xl px-4 py-2 text-sm font-medium shadow-lg ${
            t.kind === "error" ? "bg-cinnabar-500 text-white" : t.kind === "success" ? "bg-jade-700 text-white" : "bg-ink-800 text-paper-50"
          }`}
        >
          <div>{t.text.en}</div>
          <div lang="zh" className="text-xs opacity-80">
            {t.text.zh}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProgressBar({ value, max, color = "bg-jade-500" }: { value: number; max: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-paper-200" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
