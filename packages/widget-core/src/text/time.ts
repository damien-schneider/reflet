const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const DAYS_SPELLED_OUT = 7;

const plural = (count: number, unit: string): string =>
  `${count} ${unit}${count === 1 ? "" : "s"}`;

/** "Jan 12", with the year once it is not this one. */
export const formatDay = (timestamp: number, now = Date.now()): string => {
  const date = new Date(timestamp);
  const isThisYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    ...(isThisYear ? {} : { year: "numeric" }),
  });
};

/** "Just now", "5 minutes ago", "3 days ago", then the day itself. */
export const formatAgo = (timestamp: number, now = Date.now()): string => {
  const elapsed = Math.max(0, now - timestamp);
  if (elapsed < MINUTE) {
    return "Just now";
  }
  if (elapsed < HOUR) {
    return `${plural(Math.floor(elapsed / MINUTE), "minute")} ago`;
  }
  if (elapsed < DAY) {
    return `${plural(Math.floor(elapsed / HOUR), "hour")} ago`;
  }
  const days = Math.floor(elapsed / DAY);
  return days < DAYS_SPELLED_OUT
    ? `${plural(days, "day")} ago`
    : formatDay(timestamp, now);
};

export const votesText = (count: number): string => plural(count, "vote");
export const commentsText = (count: number): string => plural(count, "comment");

/** "2:14 PM" or "14:14", as the visitor's own system writes it. */
export const formatClock = (timestamp: number): string =>
  new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

/** "Usually replies within 2 hours", rounded up so nobody is let down. */
export const replyTimeText = (medianMs: number): string => {
  const hours = Math.max(1, Math.ceil(medianMs / HOUR));
  if (hours === 1) {
    return "Usually replies within an hour";
  }
  return `Usually replies within ${
    hours <= DAY / HOUR
      ? `${hours} hours`
      : plural(Math.ceil((hours * HOUR) / DAY), "day")
  }`;
};
