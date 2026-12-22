import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { findOrganizationBySlug } from "../organizations/slug_history";
import { DAY_MS } from "../shared/utc_time";
import { listActiveIncidents } from "./lib/incidents/activeIncidents";
import {
  isMaintenanceActive,
  listUnfinishedMaintenances,
} from "./lib/maintenanceWindows";
import { sortInDisplayOrder } from "./lib/monitors/monitorOrder";
import { listOrgMonitors } from "./lib/monitors/orgMonitors";
import {
  latestTimesOf,
  loadPublicActiveIncident,
  loadPublicMonitor,
  loadPublicPastIncident,
  publicPastIncidentValidator,
  publicStatusValidator,
  toPublicMaintenance,
} from "./lib/publicStatus";
import {
  loadUptimeBarsByMonitor,
  uptimeBarsValidator,
} from "./lib/uptime/uptime_bars";
import {
  canViewStatusPage,
  isPublicNotice,
  isShownOnStatusPage,
  overallStatusOf,
  withMaintenanceStatus,
} from "./lib/visibility";

const DEFAULT_INCIDENT_HISTORY_DAYS = 14;
const MAX_INCIDENT_HISTORY_DAYS = 90;
const MAX_PAST_INCIDENTS_READ = 200;
const UPCOMING_MAINTENANCE_DAYS = 14;
/** Enough to find the last post: closing one of these is what moved the page. */
const CLOSED_INCIDENTS_READ = 20;

const findViewableOrganization = async (ctx: QueryCtx, slug: string) => {
  const organization = await findOrganizationBySlug(ctx, slug);
  if (organization && (await canViewStatusPage(ctx, organization))) {
    return organization;
  }
  return null;
};

/** What visitors may know about, everything team-only already left out. */
const loadPublicNotices = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const now = Date.now();
  const monitors = await listOrgMonitors(ctx, organizationId);
  const publicMonitors = monitors.filter((m) => m.isPublic);
  const publicMonitorIds = new Set(publicMonitors.map((m) => m._id));
  const unfinishedMaintenances = await listUnfinishedMaintenances(
    ctx,
    organizationId,
    now
  );
  const closedIncidents = await ctx.db
    .query("statusIncidents")
    .withIndex("by_org_status", (q) =>
      q.eq("organizationId", organizationId).eq("status", "resolved")
    )
    .order("desc")
    .take(CLOSED_INCIDENTS_READ);
  const isPublic = (incident: Doc<"statusIncidents">) =>
    isPublicNotice(incident, publicMonitorIds);
  return {
    activeIncidents: (await listActiveIncidents(ctx, organizationId)).filter(
      isPublic
    ),
    closedIncidents: closedIncidents.filter(isPublic),
    maintenances: unfinishedMaintenances
      .filter(
        (maintenance) =>
          maintenance.startsAt <= now + UPCOMING_MAINTENANCE_DAYS * DAY_MS &&
          isPublicNotice(maintenance, publicMonitorIds)
      )
      .sort((a, b) => a.startsAt - b.startsAt)
      .map((maintenance) =>
        toPublicMaintenance(maintenance, publicMonitors, now)
      ),
    shownMonitors: withMaintenanceStatus(
      sortInDisplayOrder(monitors.filter(isShownOnStatusPage)),
      unfinishedMaintenances.filter((m) => isMaintenanceActive(m, now))
    ),
  };
};

export const getPublicStatus = query({
  args: { orgSlug: v.string() },
  handler: async (ctx, args) => {
    const org = await findViewableOrganization(ctx, args.orgSlug);
    if (!org) {
      return null;
    }

    const { activeIncidents, closedIncidents, maintenances, shownMonitors } =
      await loadPublicNotices(ctx, org._id);
    const monitorViews = await Promise.all(
      shownMonitors.map((monitor) =>
        loadPublicMonitor(ctx, monitor, activeIncidents)
      )
    );
    const groupNames = [...new Set(monitorViews.map((m) => m.groupName))];

    return {
      ...latestTimesOf(shownMonitors, [...activeIncidents, ...closedIncidents]),
      activeIncidents: await Promise.all(
        activeIncidents.map((incident) =>
          loadPublicActiveIncident(ctx, incident, shownMonitors)
        )
      ),
      canSubscribe: org.isPublic,
      maintenances,
      monitorGroups: groupNames.map((name) => ({
        monitors: monitorViews.filter((m) => m.groupName === name),
        name,
      })),
      organizationId: org._id,
      orgName: org.name,
      overallStatus: overallStatusOf(shownMonitors, activeIncidents),
    };
  },
  returns: v.union(v.null(), publicStatusValidator),
});

export const getPublicIncidentHistory = query({
  args: { days: v.optional(v.number()), orgSlug: v.string() },
  handler: async (ctx, args) => {
    const org = await findViewableOrganization(ctx, args.orgSlug);
    if (!org) {
      return [];
    }

    const daysBack = Math.min(
      args.days ?? DEFAULT_INCIDENT_HISTORY_DAYS,
      MAX_INCIDENT_HISTORY_DAYS
    );
    const cutoff = Date.now() - daysBack * DAY_MS;
    const incidents = await ctx.db
      .query("statusIncidents")
      .withIndex("by_org_created", (q) =>
        q.eq("organizationId", org._id).gte("createdAt", cutoff)
      )
      .order("desc")
      .take(MAX_PAST_INCIDENTS_READ);

    const monitors = await listOrgMonitors(ctx, org._id);
    const publicMonitors = monitors.filter((m) => m.isPublic);
    const publicMonitorIds = new Set(publicMonitors.map((m) => m._id));
    const resolved = incidents.filter(
      (i) => i.status === "resolved" && isPublicNotice(i, publicMonitorIds)
    );
    const views = await Promise.all(
      resolved.map((incident) =>
        loadPublicPastIncident(ctx, incident, publicMonitors)
      )
    );
    return views.sort((a, b) => b.startedAt - a.startedAt);
  },
  returns: v.array(publicPastIncidentValidator),
});

export const getPublicUptimeBars = query({
  args: { orgSlug: v.string() },
  handler: async (ctx, args) => {
    const org = await findViewableOrganization(ctx, args.orgSlug);
    if (!org) {
      return null;
    }

    const monitors = await listOrgMonitors(ctx, org._id);
    return await loadUptimeBarsByMonitor(
      ctx,
      monitors.filter(isShownOnStatusPage)
    );
  },
  returns: v.union(v.null(), uptimeBarsValidator),
});
