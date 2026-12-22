import {
  formatUtcDay,
  formatUtcTime,
} from "@/components/status/uptime/uptime-format";

export type IncidentSeverity = "critical" | "major" | "minor";
export type IncidentStage =
  "identified" | "investigating" | "monitoring" | "resolved";

export const INCIDENT_STAGES: readonly IncidentStage[] = [
  "investigating",
  "identified",
  "monitoring",
  "resolved",
];

export const STAGE_LABEL: Record<IncidentStage, string> = {
  identified: "Identified",
  investigating: "Investigating",
  monitoring: "Monitoring",
  resolved: "Resolved",
};

export const SEVERITY_LABEL: Record<IncidentSeverity, string> = {
  critical: "Critical",
  major: "Major",
  minor: "Minor",
};

export interface IncidentUpdate {
  createdAt: number;
  message: string;
  status: IncidentStage;
}

export interface IncidentView {
  /** Names of the affected services; empty means all of them. */
  affected: readonly string[];
  /** The monitor that opened it, when no person did. */
  openedBy?: string | null;
  resolvedAt?: number | null;
  severity: IncidentSeverity;
  startedAt: number;
  status: IncidentStage;
  title: string;
  updates: readonly IncidentUpdate[];
}

const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;

const plural = (count: number, unit: string): string =>
  `${count} ${unit}${count === 1 ? "" : "s"}`;

/** "9 minutes", "2 hours", "3 days": one unit is enough in a sentence. */
export const durationWords = (ms: number): string => {
  const minutes = Math.max(1, Math.round(ms / MINUTE_MS));
  if (minutes < 2 * MINUTES_PER_HOUR) {
    return plural(minutes, "minute");
  }
  if (minutes < 2 * MINUTES_PER_DAY) {
    return plural(Math.round(minutes / MINUTES_PER_HOUR), "hour");
  }
  return plural(Math.round(minutes / MINUTES_PER_DAY), "day");
};

/** "Public API and Dashboard", "All services". */
export const affectedWords = (names: readonly string[]): string =>
  names.length === 0
    ? "All services"
    : new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(
        names
      );

/** "after 9 minutes" once it is over, "for 9 minutes" while it runs. */
export const incidentSpan = (incident: IncidentView, now: number): string => {
  if (incident.status !== "resolved") {
    return `for ${durationWords(now - incident.startedAt)}`;
  }
  return incident.resolvedAt
    ? `after ${durationWords(incident.resolvedAt - incident.startedAt)}`
    : "";
};

/** "09:19" on the day it started, "Dec 5, 09:19" after that. */
export const updateTime = (at: number, startedAt: number): string => {
  const day = formatUtcDay(at);
  return day === formatUtcDay(startedAt)
    ? formatUtcTime(at)
    : `${day}, ${formatUtcTime(at)}`;
};

export interface NoticeOfIncident {
  count?: number;
  isResolved: boolean;
  sentAt?: number;
}

/** Whether anyone was told by email, without a number we do not have. */
export const noticeWords = ({
  count,
  isResolved,
  sentAt,
}: NoticeOfIncident): string | null => {
  if (sentAt === undefined) {
    return isResolved ? "Resolved before subscribers were emailed" : null;
  }
  const time = `${formatUtcTime(sentAt)} UTC`;
  if (count === undefined) {
    return `Subscribers emailed at ${time}`;
  }
  return count === 0
    ? "Nobody follows the public page yet"
    : `${plural(count, "subscriber").replace(String(count), count.toLocaleString("en"))} emailed at ${time}`;
};
