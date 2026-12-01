/** Drifting petals for title / story screens (CSS-only, hidden for reduced motion). */
export function Petals({ count = 14 }: { count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="petal-drift absolute block rounded-[60%_10%_60%_10%]"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `-${(i * 13) % 20}%`,
            width: 10 + (i % 3) * 4,
            height: 7 + (i % 3) * 3,
            background: i % 2 ? "#f7b6c8" : "#f39ab4",
            animationDelay: `${(i * 0.9) % 9}s`,
            animationDuration: `${9 + (i % 5)}s`,
          }}
        />
      ))}
    </div>
  );
}
