import type { IncidentView } from "@/components/status/incident/incident-format";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import type { Incident } from "@/features/status/lib/health/health-types";

const DAY_MS = 86_400_000;

export const toIncidentView = (incident: Incident): IncidentView => ({
  affected: incident.affectedMonitors.map((monitor) => monitor.name),
  openedBy: incident.autoDetected
    ? (incident.affectedMonitors[0]?.name ?? null)
    : null,
  resolvedAt: incident.resolvedAt ?? null,
  severity: incident.severity,
  startedAt: incident.startedAt,
  status: incident.status,
  title: incident.title,
  updates: incident.updates,
});

interface TimedIncident {
  affectedMonitorIds: readonly string[];
  resolvedAt?: number | null;
  startedAt: number;
}

interface DayLookup<Kind extends TimedIncident> {
  day: UptimeDay;
  incidents: readonly Kind[];
  monitorId: string;
  now: number;
}

/** The incident a bad day belongs to. A slow day only has one if someone wrote it. */
export const incidentOnDay = <Kind extends TimedIncident>({
  day,
  incidents,
  monitorId,
  now,
}: DayLookup<Kind>): Kind | undefined => {
  const start = Date.parse(day.date);
  const end = start + DAY_MS;
  return incidents.find(
    ({ affectedMonitorIds, resolvedAt, startedAt }) =>
      startedAt < end &&
      (resolvedAt ?? now) >= start &&
      (affectedMonitorIds.length === 0 ||
        affectedMonitorIds.includes(monitorId))
  );
};

const MONTH_FORMAT = new Intl.DateTimeFormat("en", {
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

export interface IncidentMonth {
  incidents: Incident[];
  label: string;
}

/** "December 2026", newest first, as the list already comes. */
export const groupByMonth = (
  incidents: readonly Incident[]
): IncidentMonth[] => {
  const months: IncidentMonth[] = [];
  for (const incident of incidents) {
    const label = MONTH_FORMAT.format(incident.startedAt);
    const last = months.at(-1);
    if (last?.label === label) {
      last.incidents.push(incident);
    } else {
      months.push({ incidents: [incident], label });
    }
  }
  return months;
};
