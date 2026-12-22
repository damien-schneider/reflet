import type { UptimeDay } from "@/components/status/uptime/uptime-days";

const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;

const DAY_FORMAT = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const TIME_FORMAT = new Intl.DateTimeFormat("en", {
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  timeZone: "UTC",
});

/** "Dec 4". Uptime is counted in UTC days, so the label never shifts. */
export const formatUtcDay = (at: number | string): string =>
  DAY_FORMAT.format(new Date(at));

/** "09:10", in UTC. */
export const formatUtcTime = (at: number): string => TIME_FORMAT.format(at);

/** "Dec 4, 09:10 to 09:19 UTC", or both dates when it ran past midnight. */
export const formatUtcRange = (startsAt: number, endsAt: number): string => {
  const startDay = formatUtcDay(startsAt);
  const endDay = formatUtcDay(endsAt);
  const end = formatUtcTime(endsAt);
  return `${startDay}, ${formatUtcTime(startsAt)} to ${
    startDay === endDay ? end : `${endDay}, ${end}`
  } UTC`;
};

/**
 * "99.90%", or "100%". Rounds down, so nothing is rounded up to a clean
 * record, and always writes two decimals, so figures line up in a column.
 */
export const formatUptime = (uptime: number | null): string => {
  if (uptime === null) {
    return "No checks yet";
  }
  // 99.57 * 100 is 9956.999…, which must not lose its last hundredth.
  const hundredths = Math.floor(Number((uptime * 100).toFixed(6)));
  const isWhole = hundredths === 0 || hundredths === 10_000;
  return `${(hundredths / 100).toFixed(isWhole ? 0 : 2)}%`;
};

export const formatLatency = (ms: number): string =>
  `${Math.round(ms).toLocaleString("en")} ms`;

/** "9 min", "2 h", "2 h 5 min", "under a minute". */
export const formatDuration = (ms: number): string => {
  const minutes = Math.round(ms / MINUTE_MS);
  if (minutes < 1) {
    return "under a minute";
  }
  if (minutes < MINUTES_PER_HOUR) {
    return `${minutes} min`;
  }
  const rest = minutes % MINUTES_PER_HOUR;
  const hours = `${Math.floor(minutes / MINUTES_PER_HOUR)} h`;
  return rest === 0 ? hours : `${hours} ${rest} min`;
};

/** Day totals are measured between checks, so they are only about right. */
const approximately = (ms: number): string =>
  ms < MINUTE_MS ? formatDuration(ms) : `about ${formatDuration(ms)}`;

const slowPart = (slowMs: number | null | undefined): string =>
  slowMs ? `slow for ${approximately(slowMs)}` : "slow at times";

/** What happened that day, in a few words. */
export const describeUptimeDay = ({ bucket, kind }: UptimeDay): string => {
  if (kind === "none") {
    return "Not checked";
  }
  if (kind === "maintenance") {
    return "Scheduled maintenance";
  }
  if (kind === "up") {
    return "No trouble";
  }
  if (kind === "slow") {
    const text = slowPart(bucket?.slowMs);
    return `S${text.slice(1)}`;
  }
  const down = bucket?.downMs
    ? `Down for ${approximately(bucket.downMs)}`
    : "Some checks failed";
  return bucket?.slowMs ? `${down}, ${slowPart(bucket.slowMs)}` : down;
};

/** When it happened. Only a single spell reads as "from … to …". */
export const describeTroubleTime = ({ bucket }: UptimeDay): string | null => {
  const trouble = bucket?.trouble;
  if (!trouble) {
    return null;
  }
  const start = formatUtcTime(trouble.startedAt);
  const end = formatUtcTime(trouble.endedAt);
  return trouble.isContinuous
    ? `${start} to ${end} UTC`
    : `More than once between ${start} and ${end} UTC`;
};

const HOURS_PER_DAY = 24;

/** "just now", "2 minutes ago", "3 hours ago", "5 days ago". */
export const agoWords = (elapsedMs: number): string => {
  const minutes = Math.floor(elapsedMs / MINUTE_MS);
  if (minutes < 1) {
    return "just now";
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const days = Math.floor(hours / HOURS_PER_DAY);
  if (days > 0) {
    return `${days} ${days === 1 ? "day" : "days"} ago`;
  }
  if (hours > 0) {
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
};
