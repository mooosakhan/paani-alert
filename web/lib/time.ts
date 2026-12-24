const TZ = "Asia/Karachi";
const HOUR = 3_600_000;

const dayKey = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(ms);

// "Today, 9:40 pm"
export function formatWhen(iso: string, nowIso: string) {
  const at = Date.parse(iso);
  const now = Date.parse(nowIso);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })
    .format(at)
    .toLowerCase();
  if (dayKey(at) === dayKey(now)) return `Today, ${time}`;
  if (dayKey(at) === dayKey(now - 24 * HOUR)) return `Yesterday, ${time}`;
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short" }).format(at);
  return `${day}, ${time}`;
}

// "Sunday night"
export function formatDue(iso: string) {
  const at = Date.parse(iso);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long" }).format(at);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(at));
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 20 ? "evening" : "night";
  return `${day} ${part}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// "2 days 23 hours", "5 hours", "12 minutes"
export function formatSpan(ms: number) {
  const minutes = Math.max(1, Math.floor(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return hours % 24 ? `${plural(days, "day")} ${plural(hours % 24, "hour")}` : plural(days, "day");
  return hours > 0 ? plural(hours, "hour") : plural(minutes, "minute");
}
