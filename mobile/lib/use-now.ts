import { useEffect, useState } from "react";
import type { useT } from "./i18n";

export function useNow(skew: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now + skew;
}

export function timeLeft(dueAt: string, now: number, t: ReturnType<typeof useT>) {
  const ms = Date.parse(dueAt) - now;
  const late = ms <= 0;
  const minutes = Math.max(1, Math.floor(Math.abs(ms) / 60_000));
  const hours = Math.floor(minutes / 60);
  const unit = hours ? "hour" : "minute";
  const n = hours || minutes;
  return { late, text: t(`{n} ${unit}${n === 1 ? "" : "s"} ${late ? "late" : "left"}`, { n }) };
}
