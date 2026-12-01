import { useEffect, useRef, type ReactNode } from "react";
import type { Bi } from "../i18n";
import { RESOURCE } from "../i18n";
import type { Resource } from "../game/types";
import { useGame } from "../state/GameContext";
import { ArtIcon } from "../art";

/** Chinese label with the English underneath (or inline). */
export function BiText({ t, inline, className = "" }: { t: Bi; inline?: boolean; className?: string }) {
  if (inline)
    return (
      <span className={className}>
        {t.zh} <span className="text-[0.8em] font-normal opacity-70">{t.en}</span>
      </span>
    );
  return (
    <span className={`inline-flex flex-col leading-tight ${className}`}>
      <span>{t.zh}</span>
      <span className="text-[0.72em] font-normal opacity-70">{t.en}</span>
    </span>
  );
}

export const RESOURCE_ICON: Record<Resource, string> = { stone: "💎", qi: "✨", wen: "📜" };

export function ResourcePill({ resource, amount, compact }: { resource: Resource; amount: number; compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-gold-500/40 bg-paper-50/90 px-2.5 py-1 text-sm font-semibold text-ink-800 shadow-sm"
      title={`${RESOURCE[resource].zh} ${RESOURCE[resource].en}`}
    >
      <ArtIcon id={`icons/${resource}`} emoji={RESOURCE_ICON[resource]} />
      <span className="tabular-nums">{amount}</span>
      {!compact && <span className="hidden text-xs font-normal text-ink-700/70 xl:inline">{RESOURCE[resource].zh}</span>}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-paper-200 bg-paper-50/95 p-4 shadow-sm ${className}`}>{children}</section>;
}

export function SectionTitle({ t, right }: { t: Bi; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-2">
      <h2 className="font-serif text-xl font-bold text-ink-900">
        {t.zh} <span className="font-sans text-sm font-medium text-ink-700/70">{t.en}</span>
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
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pop pointer-events-auto max-w-sm rounded-xl px-4 py-2 text-sm font-medium shadow-lg ${
            t.kind === "error" ? "bg-cinnabar-500 text-white" : t.kind === "success" ? "bg-jade-700 text-white" : "bg-ink-800 text-paper-50"
          }`}
        >
          <div>{t.text.zh}</div>
          <div className="text-xs opacity-80">{t.text.en}</div>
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
