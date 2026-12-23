import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../../_generated/dataModel";
import type { QueryCtx } from "../../../_generated/server";
import { statusTables } from "../../tableFields";

const MAX_UPDATES_READ = 100;

export const incidentDetailsValidator = v.object({
  ...statusTables.statusIncidents.validator.fields,
  _creationTime: v.number(),
  _id: v.id("statusIncidents"),
  affectedMonitors: v.array(
    v.object({ _id: v.id("statusMonitors"), name: v.string(), url: v.string() })
  ),
  updates: v.array(
    v.object({
      ...statusTables.statusIncidentUpdates.validator.fields,
      _creationTime: v.number(),
      _id: v.id("statusIncidentUpdates"),
    })
  ),
});

export const loadUpdatesNewestFirst = async (
  ctx: QueryCtx,
  incidentId: Id<"statusIncidents">
): Promise<Doc<"statusIncidentUpdates">[]> => {
  const updates = await ctx.db
    .query("statusIncidentUpdates")
    .withIndex("by_incident", (q) => q.eq("incidentId", incidentId))
    .order("desc")
    .take(MAX_UPDATES_READ);
  return updates.sort((a, b) => b.createdAt - a.createdAt);
};

export const loadIncidentDetails = async (
  ctx: QueryCtx,
  incident: Doc<"statusIncidents">
): Promise<Infer<typeof incidentDetailsValidator>> => {
  const monitors = await Promise.all(
    incident.affectedMonitorIds.map((id) => ctx.db.get(id))
  );
  return {
    ...incident,
    affectedMonitors: monitors.flatMap((monitor) =>
      monitor?.organizationId === incident.organizationId
        ? [{ _id: monitor._id, name: monitor.name, url: monitor.url }]
        : []
    ),
    updates: await loadUpdatesNewestFirst(ctx, incident._id),
  };
};
