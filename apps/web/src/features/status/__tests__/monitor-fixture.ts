import type {
  Id,
  TableNames,
} from "@reflet/backend/convex/_generated/dataModel";
import type {
  Incident,
  Maintenance,
  Monitor,
  MonitorId,
} from "@/features/status/lib/health/health-types";

const isId = <Table extends TableNames>(value: string): value is Id<Table> =>
  value.length > 0;

const toId = <Table extends TableNames>(value: string): Id<Table> => {
  if (!isId<Table>(value)) {
    throw new Error("An id is never empty");
  }
  return value;
};

export const ORG_ID: Id<"organizations"> = toId("org");

export const monitorId = (value: string): MonitorId => toId(value);

export const aMonitor = (
  overrides: Omit<Partial<Monitor>, "_id"> & { id?: string } = {}
): Monitor => {
  const { id = "monitor", ...rest } = overrides;
  return {
    _creationTime: 0,
    _id: monitorId(id),
    alertThreshold: 3,
    checkIntervalMinutes: 5,
    consecutiveFailures: 0,
    createdAt: 0,
    isPublic: true,
    lastCheckedAt: 1000,
    latencyByHour: [],
    name: "API",
    order: 0,
    organizationId: ORG_ID,
    pausedAt: undefined,
    status: "operational",
    updatedAt: 0,
    url: "https://api.example.com/health",
    ...rest,
  };
};

export const anIncident = (
  overrides: Omit<Partial<Incident>, "_id"> & { id?: string } = {}
): Incident => {
  const { id = "incident", ...rest } = overrides;
  return {
    _creationTime: 0,
    _id: toId(id),
    affectedMonitorIds: [monitorId("monitor")],
    affectedMonitors: [
      {
        _id: monitorId("monitor"),
        name: "API",
        url: "https://api.example.com/health",
      },
    ],
    autoDetected: false,
    createdAt: 0,
    organizationId: ORG_ID,
    severity: "major",
    startedAt: Date.UTC(2026, 11, 4, 9, 10),
    status: "investigating",
    title: "Reports are slow",
    updatedAt: 0,
    updates: [],
    ...rest,
  };
};

export const aMaintenance = (
  overrides: Omit<Partial<Maintenance>, "_id"> = {}
): Maintenance => ({
  _id: toId("maintenance"),
  affectedMonitorIds: [monitorId("monitor")],
  affectedMonitors: ["API"],
  endsAt: Date.UTC(2026, 11, 18, 2, 30),
  isActive: false,
  message: undefined,
  startsAt: Date.UTC(2026, 11, 18, 2, 0),
  title: "Database upgrade",
  ...overrides,
});
