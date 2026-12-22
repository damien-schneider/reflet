import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";

export type MonitorList = FunctionReturnType<
  typeof api.status.monitors.listMonitors
>;
export type Monitor = MonitorList["monitors"][number];
export type MonitorId = Id<"statusMonitors">;
export type UptimeByMonitor = FunctionReturnType<
  typeof api.status.monitors.getMonitorsUptimeBars
>;
export type Incident = FunctionReturnType<
  typeof api.status.incidents.getActiveIncidents
>[number];
export type Maintenance = FunctionReturnType<
  typeof api.status.maintenances.listMaintenances
>[number];
export type AlertChannel = FunctionReturnType<
  typeof api.status.alertChannels.listAlertChannels
>[number];
export type CappedCount = FunctionReturnType<
  typeof api.status.subscriptions.getConfirmedSubscriberCount
>;

/** What every part of the page needs to know about the workspace. */
export interface HealthScope {
  isAdmin: boolean;
  /** A private workspace has no public page and emails nobody. */
  isPublic: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}
