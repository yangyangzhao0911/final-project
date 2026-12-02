/**
 * Drifting particles (CSS only; they vanish with reduced motion): petals for the
 * title and story screens, and seasonal snow / petals / leaves / fireflies over
 * the sect map (V6). Always decorative and never catches taps.
 */
export type DriftKind = "petal" | "snow" | "leaf" | "firefly";

export function Drift({ kind, count = 14 }: { kind: DriftKind; count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden data-drift={kind}>
      {Array.from({ length: count }, (_, i) => {
        const left = `${(i * 37 + 11) % 100}%`;
        if (kind === "firefly")
          return (
            <span
              key={i}
              className="firefly absolute block h-1.5 w-1.5 rounded-full bg-[#fff3a6]"
              style={{ left, top: `${30 + ((i * 23) % 62)}%`, animationDelay: `${(i * 0.7) % 6}s`, animationDuration: `${5 + (i % 4)}s` }}
            />
          );
        if (kind === "snow")
          return (
            <span
              key={i}
              className="snow-fall absolute block rounded-full bg-white/90"
              style={{
                left,
                top: `-${(i * 13) % 20}%`,
                width: 4 + (i % 3) * 2,
                height: 4 + (i % 3) * 2,
                animationDelay: `${(i * 1.1) % 12}s`,
                animationDuration: `${11 + (i % 6)}s`,
              }}
            />
          );
        const leaf = kind === "leaf";
        return (
          <span
            key={i}
            className={`${leaf ? "leaf-drift" : "petal-drift"} absolute block rounded-[60%_10%_60%_10%]`}
            style={{
              left,
              top: `-${(i * 13) % 20}%`,
              width: (leaf ? 12 : 10) + (i % 3) * 4,
              height: (leaf ? 9 : 7) + (i % 3) * 3,
              background: leaf ? ["#e08a3c", "#c8402b", "#e9c25a"][i % 3] : i % 2 ? "#f7b6c8" : "#f39ab4",
              animationDelay: `${(i * 0.9) % 9}s`,
              animationDuration: `${9 + (i % 5)}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Petals for the title and story screens. */
export function Petals({ count = 14 }: { count?: number }) {
  return <Drift kind="petal" count={count} />;
}
