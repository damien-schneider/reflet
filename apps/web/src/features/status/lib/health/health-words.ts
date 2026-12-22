import type { UptimeNow } from "@/components/status/uptime/uptime-marks";
import type {
  CappedCount,
  Monitor,
  MonitorList,
} from "@/features/status/lib/health/health-types";

type MonitorState = Pick<Monitor, "consecutiveFailures" | "status">;

/** "degraded" covers two things: a slow answer, or a failure not yet confirmed. */
export const isSlowNow = ({ consecutiveFailures, status }: MonitorState) =>
  status === "degraded" && consecutiveFailures === 0;

export const isFailingNow = ({ consecutiveFailures, status }: MonitorState) =>
  status === "major_outage" ||
  (status === "degraded" && consecutiveFailures > 0);

/** The core of today's ring. Nothing is claimed before the first check. */
export const monitorNow = (
  monitor: Pick<Monitor, "lastCheckedAt"> & MonitorState
): UptimeNow => {
  if (monitor.status === "paused" || monitor.lastCheckedAt === undefined) {
    return "none";
  }
  if (isFailingNow(monitor)) {
    return "down";
  }
  return isSlowNow(monitor) ? "slow" : "up";
};

/** One word or two for where a monitor stands, for its sheet and its menu. */
export const monitorStateWords = (
  monitor: Pick<Monitor, "lastCheckedAt"> & MonitorState
): string => {
  if (monitor.status === "paused") {
    return "Paused";
  }
  if (monitor.lastCheckedAt === undefined) {
    return "Waiting for the first check";
  }
  if (monitor.status === "major_outage") {
    return "Down";
  }
  if (isFailingNow(monitor)) {
    return "Having trouble";
  }
  return isSlowNow(monitor) ? "Slow" : "Operational";
};

interface Watched {
  /** The team says "monitor", its customers read "service". */
  noun?: "monitor" | "service";
  total: number;
}

export const troubleTitle = (
  names: readonly string[],
  verb: string,
  { noun = "monitor", total }: Watched
): string | null => {
  const [first] = names;
  if (first === undefined) {
    return null;
  }
  if (names.length === 1) {
    return `${first} is ${verb}`;
  }
  return names.length === total
    ? `Every ${noun} is ${verb}`
    : `${names.length} ${noun}s are ${verb}`;
};

interface HealthTitleInput extends MonitorList {
  openIncidents: number;
}

/** The title of the page is the answer: is everything fine, and if not, what isn't. */
export const healthTitle = ({
  monitors,
  openIncidents,
  overallStatus,
}: HealthTitleInput): string => {
  if (monitors.length === 0) {
    return "No monitors yet";
  }
  const watched = monitors.filter((monitor) => monitor.status !== "paused");
  if (watched.length === 0) {
    return "Every monitor is paused";
  }
  if (overallStatus === "maintenance") {
    return "Scheduled maintenance in progress";
  }
  if (watched.every((monitor) => monitor.lastCheckedAt === undefined)) {
    return "Waiting for the first check";
  }
  const namesOf = (matches: (monitor: Monitor) => boolean) =>
    watched.filter(matches).map((monitor) => monitor.name);
  const total = watched.length;
  const trouble =
    troubleTitle(
      namesOf((monitor) => monitor.status === "major_outage"),
      "down",
      { total }
    ) ??
    troubleTitle(namesOf(isFailingNow), "having trouble", { total }) ??
    troubleTitle(namesOf(isSlowNow), "slow", { total });
  if (trouble) {
    return trouble;
  }
  return openIncidents > 0
    ? "An incident is still open"
    : "All systems operational";
};

const MINUTES_PER_HOUR = 60;

/** "every minute", "every 5 minutes", "every 1 to 10 minutes". */
export const intervalWords = (minutes: readonly number[]): string => {
  const shortest = Math.min(...minutes);
  const longest = Math.max(...minutes);
  if (shortest !== longest) {
    return `every ${shortest} to ${longest} minutes`;
  }
  if (shortest === MINUTES_PER_HOUR) {
    return "every hour";
  }
  return shortest === 1 ? "every minute" : `every ${shortest} minutes`;
};

/** "2,000+" when the count stopped there. */
export const cappedWords = ({ count, isCapped }: CappedCount): string =>
  `${count.toLocaleString("en")}${isCapped ? "+" : ""}`;

/** "1 person", "128 people", "2,000+ people". */
export const peopleWords = (counted: CappedCount): string =>
  counted.count === 1 && !counted.isCapped
    ? "1 person"
    : `${cappedWords(counted)} people`;

const followerSentence = (
  followers: CappedCount,
  isPublic: boolean
): string => {
  if (!isPublic) {
    return "Your workspace is private, so only your team sees this.";
  }
  if (followers.count === 0) {
    return "Nobody follows the public page yet.";
  }
  const verb = followers.count === 1 ? "follows" : "follow";
  return `${peopleWords(followers)} ${verb} the public page.`;
};

interface HealthSummaryInput {
  followers: CappedCount;
  isPublic: boolean;
  monitors: readonly Pick<Monitor, "checkIntervalMinutes" | "status">[];
}

export const healthSummary = ({
  followers,
  isPublic,
  monitors,
}: HealthSummaryInput): string => {
  const watched = monitors.filter((monitor) => monitor.status !== "paused");
  const paused = monitors.length - watched.length;
  const count = `${watched.length} ${watched.length === 1 ? "monitor" : "monitors"}`;
  const facts = [
    watched.length > 0
      ? `${count}, checked ${intervalWords(watched.map((monitor) => monitor.checkIntervalMinutes))}`
      : "Nothing is checked right now",
    paused > 0 && watched.length > 0 ? `${paused} paused` : null,
  ].filter(Boolean);
  return `${facts.join(", ")}. ${followerSentence(followers, isPublic)}`;
};
