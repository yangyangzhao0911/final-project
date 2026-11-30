import { useEffect, useState } from "react";
import { localHour } from "./game/time";

export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

/** Hour of day in the user's timezone, refreshed every 5 minutes. */
export function useHour(timezone: string): number {
  const [hour, setHour] = useState(() => localHour(Date.now(), timezone));
  useEffect(() => {
    const t = setInterval(() => setHour(localHour(Date.now(), timezone)), 300_000);
    return () => clearInterval(t);
  }, [timezone]);
  return hour;
}

/** Deterministic pick from a list by date string, so a line stays the same all day. */
export function pickByDate<T>(list: T[], date: string, salt = 0): T {
  let h = salt;
  for (const ch of date) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
