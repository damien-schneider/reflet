import {
  formatUtcDay,
  formatUtcTime,
} from "@/components/status/uptime/uptime-format";
import { countOf } from "@/lib/count-words";
import { andWords } from "@/lib/list-words";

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

/** "9 minutes", "2 hours", "3 days": one unit is enough in a sentence. */
export const durationWords = (ms: number): string => {
  const minutes = Math.max(1, Math.round(ms / MINUTE_MS));
  if (minutes < 2 * MINUTES_PER_HOUR) {
    return countOf(minutes, "minute");
  }
  if (minutes < 2 * MINUTES_PER_DAY) {
    return countOf(Math.round(minutes / MINUTES_PER_HOUR), "hour");
  }
  return countOf(Math.round(minutes / MINUTES_PER_DAY), "day");
};

/** "Public API and Dashboard", "All services". */
export const affectedWords = (names: readonly string[]): string =>
  names.length === 0 ? "All services" : andWords(names);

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

/**
 * Who was told by email, without a number we do not have. Nothing when nobody
 * followed the page: the line under the page title says how many do today.
 */
export const noticeWords = ({
  count,
  isResolved,
  sentAt,
}: NoticeOfIncident): string | null => {
  if (sentAt === undefined) {
    return isResolved ? "Resolved before subscribers were emailed" : null;
  }
  if (count === 0) {
    return null;
  }
  const who =
    count === undefined ? "Subscribers" : countOf(count, "subscriber");
  return `${who} emailed at ${formatUtcTime(sentAt)} UTC`;
};
