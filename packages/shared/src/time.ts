const TZ = "Asia/Karachi";
const HOUR = 3_600_000;

const dayKey = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(ms);

// "Today, 9:40 pm"
export function formatWhen(iso: string, nowIso: string) {
  const at = Date.parse(iso);
  const now = Date.parse(nowIso);
  const time = formatClock(iso);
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

// Target "3 days" / "4 hours", aur "3-day target" ke liye "3-day"
export function formatTarget(hours: number) {
  return hours >= 24 && hours % 24 === 0 ? plural(hours / 24, "day") : plural(hours, "hour");
}
export function targetAdjective(hours: number) {
  return hours >= 24 && hours % 24 === 0 ? `${hours / 24}-day` : `${hours}-hour`;
}

// "1:40 am"
export function formatClock(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })
    .format(Date.parse(iso))
    .toLowerCase();
}

// "71 hours": intezar ki ginti. Aik ghante se kam ho to minutes.
export function formatHours(ms: number) {
  const hours = Math.floor(ms / HOUR);
  return hours > 0 ? plural(hours, "hour") : plural(Math.max(1, Math.floor(ms / 60_000)), "minute");
}

// "3 hours 50 minutes": chhote target (truck) ke liye
export function formatSpanExact(ms: number) {
  const minutes = Math.max(1, Math.floor(ms / 60_000));
  if (minutes >= 24 * 60) return formatSpan(ms);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && plural(h, "hour"), m && plural(m, "minute")].filter(Boolean).join(" ");
}
