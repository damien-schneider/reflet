import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { IncidentView } from "@/components/status/incident/incident-format";
import { agoWords } from "@/components/status/uptime/uptime-format";
import type { UptimeNow } from "@/components/status/uptime/uptime-marks";
import { troubleTitle } from "@/features/status/lib/health/health-words";

export type PublicStatus = NonNullable<
  FunctionReturnType<typeof api.status.publicQueries.getPublicStatus>
>;
export type PublicUptime = NonNullable<
  FunctionReturnType<typeof api.status.publicQueries.getPublicUptimeBars>
>;
export type PastIncident = FunctionReturnType<
  typeof api.status.publicQueries.getPublicIncidentHistory
>[number];
export type OpenIncident = PublicStatus["activeIncidents"][number];
export type Maintenance = PublicStatus["maintenances"][number];
export type Service = PublicStatus["monitorGroups"][number]["monitors"][number];

export type StatusMark = "down" | "fine" | "slow" | "unknown" | "working";

export interface StatusHeadline {
  mark: StatusMark;
  title: string;
}

/** How far back the page looks. */
export const HISTORY_DAYS = 90;

const HOUR_MS = 3_600_000;
/** The longest interval between two checks is an hour. */
const TOO_OLD_MS = 3 * HOUR_MS;

type CheckedService = Pick<
  Service,
  "incidentSeverity" | "isSlow" | "lastCheckedAt" | "status"
>;

const isCurrent = (checkedAt: number | null, now: number): boolean =>
  checkedAt !== null && now - checkedAt < TOO_OLD_MS;

interface Standing {
  /** The core of today's ring. */
  now: UptimeNow;
  /** Said beside the service, only when there is something to say. */
  words?: string;
}

const STANDINGS = {
  down: { now: "down", words: "Down" },
  failing: { now: "down", words: "Having trouble" },
  fine: { now: "up" },
  maintenance: { now: "none", words: "Maintenance" },
  shaky: { now: "slow", words: "Having trouble" },
  slow: { now: "slow", words: "Slow" },
  stale: { now: "none", words: "Not checked lately" },
  waiting: { now: "none" },
} as const satisfies Record<string, Standing>;

type StandingName = keyof typeof STANDINGS;

/** An open incident counts at once. Without one, nothing is claimed that a recent check doesn't back up. */
const standingOf = (service: CheckedService, now: number): StandingName => {
  const { incidentSeverity, isSlow, lastCheckedAt, status } = service;
  if (status === "maintenance") {
    return "maintenance";
  }
  if (incidentSeverity === null && !isCurrent(lastCheckedAt, now)) {
    return lastCheckedAt === null ? "waiting" : "stale";
  }
  if (status === "major_outage") {
    return "down";
  }
  if (isSlow && incidentSeverity !== "major") {
    return "slow";
  }
  if (incidentSeverity === "minor") {
    return "shaky";
  }
  return status === "degraded" ? "failing" : "fine";
};

export const serviceStanding = (
  service: CheckedService,
  now: number
): Standing => STANDINGS[standingOf(service, now)];

const TROUBLES_WORST_FIRST = [
  { mark: "down", standing: "down", verb: "down" },
  { mark: "down", standing: "failing", verb: "having trouble" },
  { mark: "slow", standing: "shaky", verb: "having trouble" },
  { mark: "slow", standing: "slow", verb: "slow" },
] as const satisfies {
  mark: StatusMark;
  standing: StandingName;
  verb: string;
}[];

const troubleOf = (
  { monitorGroups }: PublicStatus,
  now: number
): StatusHeadline | null => {
  const services = monitorGroups
    .flatMap((group) => group.monitors)
    .map((service) => ({
      name: service.name,
      standing: standingOf(service, now),
    }));
  for (const { mark, standing, verb } of TROUBLES_WORST_FIRST) {
    const title = troubleTitle(
      services
        .filter((service) => service.standing === standing)
        .map(({ name }) => name),
      verb,
      { noun: "service", total: services.length }
    );
    if (title) {
      return { mark, title };
    }
  }
  return null;
};

/** The answer people open the page for, and never a green one we can't back up. */
export const statusHeadline = (
  status: PublicStatus,
  now: number
): StatusHeadline => {
  const trouble = troubleOf(status, now);
  if (trouble) {
    return trouble;
  }
  if (status.activeIncidents.length > 0) {
    return { mark: "slow", title: "We’re working on an incident" };
  }
  if (status.overallStatus === "maintenance") {
    return { mark: "working", title: "Scheduled maintenance in progress" };
  }
  if (status.lastCheckedAt === null) {
    return { mark: "unknown", title: "Waiting for the first check" };
  }
  return isCurrent(status.lastCheckedAt, now)
    ? { mark: "fine", title: "All systems operational" }
    : { mark: "unknown", title: "We can’t confirm the status right now" };
};

/** "Updated 1 minute ago", by a check or by an incident post. */
export const updatedWords = (
  { lastUpdatedAt }: Pick<PublicStatus, "lastUpdatedAt">,
  now: number
): string | null =>
  lastUpdatedAt === null ? null : `Updated ${agoWords(now - lastUpdatedAt)}`;

/** An incident the way the shared incident entry reads it. */
export const toPublicIncidentView = (
  incident: OpenIncident | PastIncident
): IncidentView => ({
  affected: incident.affectedMonitors,
  resolvedAt: incident.resolvedAt ?? null,
  severity: incident.severity,
  startedAt: incident.startedAt,
  status: "status" in incident ? incident.status : "resolved",
  title: incident.title,
  updates: incident.updates,
});
