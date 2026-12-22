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

type CheckedService = Pick<Service, "isSlow" | "lastCheckedAt" | "status">;

const isCurrent = (checkedAt: number | null, now: number): boolean =>
  checkedAt !== null && now - checkedAt < TOO_OLD_MS;

const isFailing = ({ isSlow, status }: CheckedService): boolean =>
  status === "degraded" && !isSlow;

/** The core of today's ring. Nothing is claimed without a recent check. */
export const serviceNow = (service: CheckedService, now: number): UptimeNow => {
  if (
    service.status === "maintenance" ||
    !isCurrent(service.lastCheckedAt, now)
  ) {
    return "none";
  }
  if (service.status === "major_outage" || isFailing(service)) {
    return "down";
  }
  return service.isSlow ? "slow" : "up";
};

/** Said beside a service only when there is something to say. */
export const serviceWords = (
  service: CheckedService,
  now: number
): string | undefined => {
  if (service.status === "maintenance") {
    return "Maintenance";
  }
  if (!isCurrent(service.lastCheckedAt, now)) {
    return "Not checked lately";
  }
  if (service.status === "major_outage") {
    return "Down";
  }
  if (isFailing(service)) {
    return "Having trouble";
  }
  return service.isSlow ? "Slow" : undefined;
};

export const servicesOf = ({ monitorGroups }: PublicStatus): Service[] =>
  monitorGroups.flatMap((group) => group.monitors);

const troubleOf = (services: Service[]): StatusHeadline | null => {
  const watched = { noun: "service", total: services.length } as const;
  const namesOf = (matches: (service: Service) => boolean) =>
    services.filter(matches).map((service) => service.name);
  const down = troubleTitle(
    namesOf((service) => service.status === "major_outage"),
    "down",
    watched
  );
  const failing = troubleTitle(namesOf(isFailing), "having trouble", watched);
  const slow = troubleTitle(
    namesOf((service) => service.isSlow),
    "slow",
    watched
  );
  if (down ?? failing) {
    return { mark: "down", title: down ?? failing ?? "" };
  }
  return slow ? { mark: "slow", title: slow } : null;
};

/** The answer people open the page for, and never a green one we can't back up. */
export const statusHeadline = (
  status: PublicStatus,
  now: number
): StatusHeadline => {
  const services = servicesOf(status);
  const trouble = troubleOf(services);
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

/** "Updated 1 minute ago". */
export const updatedWords = (
  { lastCheckedAt }: PublicStatus,
  now: number
): string | null =>
  lastCheckedAt === null ? null : `Updated ${agoWords(now - lastCheckedAt)}`;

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
