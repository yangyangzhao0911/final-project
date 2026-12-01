/**
 * Art manifest + components.
 *
 * Every game image is listed in `catalog.json`. An image is "available" simply
 * when its optimized file exists at `src/assets/art/<key>.webp`: Vite finds it at
 * build time through `import.meta.glob`, so no flag has to be flipped. Anything
 * missing keeps rendering its hand-drawn SVG fallback, so art can arrive one
 * file at a time (see docs/art-guide.md).
 */
import type { CSSProperties, ReactNode } from "react";
import catalogJson from "./catalog.json";

export interface ArtEntry {
  width: number;
  maxKB: number;
  kind: "sprite" | "background" | "ui" | "icon";
  group: string;
}

export const ART_CATALOG = catalogJson.assets as Record<string, ArtEntry>;
export type ArtKey = keyof typeof catalogJson.assets;
export const ART_BUDGET_KB = catalogJson.budgetKB;

const files = import.meta.glob("../assets/art/**/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

/** key → built URL, only for files that exist. */
const AVAILABLE: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const key = path.replace(/^\.\.\/assets\/art\//, "").replace(/\.webp$/, "");
  AVAILABLE[key] = url;
}

export function artUrl(key: string): string | null {
  return AVAILABLE[key] ?? null;
}

export function hasArt(key: string): boolean {
  return key in AVAILABLE;
}

export function availableArtKeys(): string[] {
  return Object.keys(AVAILABLE);
}

/** HTML image with a fallback (usually the existing SVG or an emoji). */
export function ArtImg({
  id,
  alt = "",
  className,
  style,
  fallback = null,
}: {
  id: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  fallback?: ReactNode;
}) {
  const url = artUrl(id);
  if (!url) return <>{fallback}</>;
  return <img src={url} alt={alt} className={className} style={style} loading="lazy" decoding="async" draggable={false} />;
}

/**
 * Image inside an <svg>, anchored by its bottom-center at (x, y) — sprites are
 * drawn with their ground footprint touching the bottom edge (art-guide §3).
 */
export function SvgArt({
  id,
  x,
  y,
  width,
  height = width,
  dim = false,
  fallback = null,
}: {
  id: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  /** Darken for night scenes. */
  dim?: boolean;
  fallback?: ReactNode;
}) {
  const url = artUrl(id);
  if (!url) return <>{fallback}</>;
  return (
    <image
      href={url}
      x={x - width / 2}
      y={y - height}
      width={width}
      height={height}
      preserveAspectRatio="xMidYMax meet"
      // the image box includes transparent pixels; taps go to the hotspot's own hit area instead
      pointerEvents="none"
      style={dim ? { filter: "brightness(0.72) saturate(0.85)" } : undefined}
    />
  );
}

/** Small inline icon (resources, habits) with an emoji fallback. */
export function ArtIcon({ id, emoji, size = "1.15em", label }: { id: string; emoji: string; size?: string; label?: string }) {
  const url = artUrl(id);
  if (!url) return <span aria-hidden={label ? undefined : true} aria-label={label}>{emoji}</span>;
  return (
    <img
      src={url}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, display: "inline-block", verticalAlign: "-0.2em", objectFit: "contain" }}
      draggable={false}
    />
  );
}
