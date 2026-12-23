import type { Doc } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { notifyIncidentChange } from "../../incidentNotifications";
import {
  isUnderMaintenance,
  listActiveMaintenances,
} from "../maintenanceWindows";
import { listActiveIncidents } from "./activeIncidents";

/** Returns whether the outage has an incident now. Maintenance never opens one. */
export const openOutageIncident = async (
  ctx: MutationCtx,
  monitor: Doc<"statusMonitors">
): Promise<boolean> => {
  const now = Date.now();
  const activeMaintenances = await listActiveMaintenances(
    ctx,
    monitor.organizationId,
    now
  );
  if (isUnderMaintenance(activeMaintenances, monitor._id)) {
    return false;
  }
  const activeIncidents = await listActiveIncidents(
    ctx,
    monitor.organizationId
  );
  const alreadyReported = activeIncidents.some((incident) =>
    incident.affectedMonitorIds.includes(monitor._id)
  );
  if (alreadyReported) {
    return true;
  }

  const incidentId = await ctx.db.insert("statusIncidents", {
    affectedMonitorIds: [monitor._id],
    autoDetected: true,
    createdAt: now,
    organizationId: monitor.organizationId,
    severity: "major",
    startedAt: now,
    status: "investigating",
    title: `${monitor.name} is experiencing issues`,
    updatedAt: now,
  });
  const updateId = await ctx.db.insert("statusIncidentUpdates", {
    createdAt: now,
    incidentId,
    message: `Automated monitoring detected that ${monitor.name} is not responding. We are investigating the issue.`,
    organizationId: monitor.organizationId,
    status: "investigating",
  });
  await notifyIncidentChange(ctx, { incidentId, updateId });
  return true;
};

type OutageResolution =
  | { reason: "monitor_recovered" }
  | { actorId: string; reason: "monitoring_paused" | "monitor_deleted" };

const RESOLUTION_MESSAGES: Record<
  OutageResolution["reason"],
  (monitorName: string) => string
> = {
  monitor_deleted: (monitorName) =>
    `${monitorName} was removed from monitoring, so this automated incident is closed.`,
  monitor_recovered: (monitorName) =>
    `${monitorName} has recovered and is now operational.`,
  monitoring_paused: (monitorName) =>
    `Monitoring of ${monitorName} was paused, so this automated incident is closed.`,
};

export const resolveOutageIncident = async (
  ctx: MutationCtx,
  monitor: Doc<"statusMonitors">,
  resolution: OutageResolution
): Promise<void> => {
  const activeIncidents = await listActiveIncidents(
    ctx,
    monitor.organizationId
  );
  const outageIncident = activeIncidents.find(
    (incident) =>
      incident.autoDetected && incident.affectedMonitorIds.includes(monitor._id)
  );
  if (!outageIncident) {
    return;
  }

  const now = Date.now();
  await ctx.db.patch(outageIncident._id, {
    resolvedAt: now,
    status: "resolved",
    updatedAt: now,
  });
  const updateId = await ctx.db.insert("statusIncidentUpdates", {
    createdAt: now,
    incidentId: outageIncident._id,
    message: RESOLUTION_MESSAGES[resolution.reason](monitor.name),
    organizationId: monitor.organizationId,
    status: "resolved",
  });
  await notifyIncidentChange(ctx, {
    actorId: "actorId" in resolution ? resolution.actorId : undefined,
    incidentId: outageIncident._id,
    updateId,
  });
};
