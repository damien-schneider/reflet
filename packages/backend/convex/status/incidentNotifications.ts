import type { Infer } from "convex/values";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { orgPublicBaseUrl } from "../domains/publicUrl";
import type { IncidentAlertEvent } from "./lib/alertChannels";
import { sendIncidentAlerts } from "./lib/alertChannels";
import type { TeamNotificationType } from "./lib/incidents/teamNotifications";
import { notifyOrgAdmins } from "./lib/incidents/teamNotifications";
import { listOrgMonitors } from "./lib/monitors/orgMonitors";
import { affectedMonitorNames, isPublicNotice } from "./lib/visibility";
import { incidentSeverity, incidentStatus } from "./tableFields";

const SUBSCRIBER_PAGE_SIZE = 100;
const FLAP_GRACE_BEFORE_SUBSCRIBER_EMAIL_MS = 5 * 60 * 1000;

export const statusIncidentEmailFields = {
  affectedMonitorNames: v.array(v.string()),
  message: v.string(),
  organizationName: v.string(),
  severity: incidentSeverity,
  status: incidentStatus,
  statusPageUrl: v.string(),
  title: v.string(),
};

const statusIncidentEmail = v.object(statusIncidentEmailFields);

type StatusIncidentEmail = Infer<typeof statusIncidentEmail>;

export const statusMaintenanceEmailFields = {
  affectedMonitorNames: v.array(v.string()),
  endsAt: v.number(),
  message: v.optional(v.string()),
  organizationName: v.string(),
  startsAt: v.number(),
  statusPageUrl: v.string(),
  title: v.string(),
};

const subscriberNotice = v.union(
  v.object({ email: statusIncidentEmail, kind: v.literal("incident") }),
  v.object({
    email: v.object(statusMaintenanceEmailFields),
    kind: v.literal("maintenance"),
  })
);

type SubscriberNotice = Infer<typeof subscriberNotice>;

const ALERT_EVENTS: Record<TeamNotificationType, IncidentAlertEvent> = {
  incident_detected: "incident.detected",
  incident_resolved: "incident.resolved",
};

export const notifyIncidentChange = async (
  ctx: MutationCtx,
  args: {
    /** The person who made the change. Left out when a check made it. */
    actorId?: string;
    incidentId: Id<"statusIncidents">;
    updateId: Id<"statusIncidentUpdates">;
  }
): Promise<void> => {
  await ctx.scheduler.runAfter(
    0,
    internal.status.incidentNotifications.fanOutIncidentChange,
    args
  );
};

const isFirstUpdate = async (
  ctx: MutationCtx,
  update: Doc<"statusIncidentUpdates">
): Promise<boolean> => {
  const firstUpdate = await ctx.db
    .query("statusIncidentUpdates")
    .withIndex("by_incident", (q) => q.eq("incidentId", update.incidentId))
    .first();
  return firstUpdate?._id === update._id;
};

const teamNotificationTypeFor = (
  update: Doc<"statusIncidentUpdates">,
  isFirst: boolean
): TeamNotificationType | null => {
  if (update.status === "resolved") {
    return "incident_resolved";
  }
  return isFirst ? "incident_detected" : null;
};

export const publicMonitorNamesFor = async (
  ctx: MutationCtx,
  organization: Doc<"organizations">,
  notice: { affectedMonitorIds: Id<"statusMonitors">[] }
): Promise<string[] | null> => {
  if (!organization.isPublic) {
    return null;
  }
  const monitors = await listOrgMonitors(ctx, organization._id);
  const publicMonitors = monitors.filter((monitor) => monitor.isPublic);
  const publicMonitorIds = new Set(publicMonitors.map(({ _id }) => _id));
  return isPublicNotice(notice, publicMonitorIds)
    ? affectedMonitorNames(notice, publicMonitors)
    : null;
};

export const notifySubscribers = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  announcement: {
    /** Set on an incident's first notice, to count who received it. */
    firstNoticeOf?: Id<"statusIncidents">;
    notice: SubscriberNotice;
  }
): Promise<void> => {
  await ctx.scheduler.runAfter(
    0,
    internal.status.incidentNotifications.emailSubscribers,
    { ...announcement, cursor: null, organizationId }
  );
};

const subscriberEmailFor = async (
  ctx: MutationCtx,
  {
    incident,
    organization,
    update,
  }: {
    incident: Doc<"statusIncidents">;
    organization: Doc<"organizations">;
    update: Doc<"statusIncidentUpdates">;
  }
): Promise<StatusIncidentEmail | null> => {
  const affectedMonitorNames = await publicMonitorNamesFor(
    ctx,
    organization,
    incident
  );
  if (!affectedMonitorNames) {
    return null;
  }
  return {
    affectedMonitorNames,
    message: update.message,
    organizationName: organization.name,
    severity: incident.severity,
    status: update.status,
    statusPageUrl: `${orgPublicBaseUrl(organization)}/status`,
    title: incident.title,
  };
};

const emailSubscribersAbout = async (
  ctx: MutationCtx,
  incident: Doc<"statusIncidents">,
  update: Doc<"statusIncidentUpdates">
): Promise<void> => {
  const organization = await ctx.db.get(incident.organizationId);
  if (!organization) {
    return;
  }
  const email = await subscriberEmailFor(ctx, {
    incident,
    organization,
    update,
  });
  if (!email) {
    return;
  }
  const isFirstNotice = incident.subscribersNotifiedAt === undefined;
  if (isFirstNotice) {
    await ctx.db.patch(incident._id, {
      subscribersNotifiedAt: Date.now(),
      subscribersNotifiedCount: 0,
    });
  }
  await notifySubscribers(ctx, incident.organizationId, {
    firstNoticeOf: isFirstNotice ? incident._id : undefined,
    notice: { email, kind: "incident" },
  });
};

type SubscriberDelivery = "now" | "after_delay" | "never";

const subscriberDeliveryFor = (
  incident: Doc<"statusIncidents">,
  update: Doc<"statusIncidentUpdates">,
  isFirst: boolean
): SubscriberDelivery => {
  if (incident.subscribersNotifiedAt !== undefined) {
    return "now";
  }
  if (update.status === "resolved") {
    return "never";
  }
  return incident.autoDetected && isFirst ? "after_delay" : "now";
};

export const fanOutIncidentChange = internalMutation({
  args: {
    actorId: v.optional(v.string()),
    incidentId: v.id("statusIncidents"),
    updateId: v.id("statusIncidentUpdates"),
  },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    const update = await ctx.db.get(args.updateId);
    if (!(incident && update)) {
      return null;
    }
    const organization = await ctx.db.get(incident.organizationId);
    if (!organization) {
      return null;
    }

    const isFirst = await isFirstUpdate(ctx, update);
    const teamNotificationType = teamNotificationTypeFor(update, isFirst);
    if (teamNotificationType) {
      await notifyOrgAdmins(ctx, {
        actorId: args.actorId,
        incident,
        organization,
        type: teamNotificationType,
      });
      await sendIncidentAlerts(ctx, {
        event: ALERT_EVENTS[teamNotificationType],
        incident,
        organization,
        statusPageUrl: `${orgPublicBaseUrl(organization)}/status`,
      });
    }

    const delivery = subscriberDeliveryFor(incident, update, isFirst);
    if (delivery === "now") {
      await emailSubscribersAbout(ctx, incident, update);
    }
    if (delivery === "after_delay") {
      await ctx.scheduler.runAfter(
        FLAP_GRACE_BEFORE_SUBSCRIBER_EMAIL_MS,
        internal.status.incidentNotifications.announceIfStillOpen,
        { incidentId: incident._id, updateId: update._id }
      );
    }
    return null;
  },
  returns: v.null(),
});

export const announceIfStillOpen = internalMutation({
  args: {
    incidentId: v.id("statusIncidents"),
    updateId: v.id("statusIncidentUpdates"),
  },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    const update = await ctx.db.get(args.updateId);
    const isUnannouncedAndOpen =
      incident?.status !== "resolved" &&
      incident?.subscribersNotifiedAt === undefined;
    if (incident && update && isUnannouncedAndOpen) {
      await emailSubscribersAbout(ctx, incident, update);
    }
    return null;
  },
  returns: v.null(),
});

const scheduleNoticeEmail = async (
  ctx: MutationCtx,
  notice: SubscriberNotice,
  recipient: {
    organizationId: Id<"organizations">;
    to: string;
    unsubscribeToken: string;
    unsubscribeUrl: string;
  }
): Promise<void> => {
  if (notice.kind === "incident") {
    await ctx.scheduler.runAfter(
      0,
      internal.email.renderer.sendStatusIncidentEmail,
      { ...notice.email, ...recipient }
    );
    return;
  }
  await ctx.scheduler.runAfter(
    0,
    internal.email.renderer.sendStatusMaintenanceEmail,
    { ...notice.email, ...recipient }
  );
};

const addNotifiedSubscribers = async (
  ctx: MutationCtx,
  incidentId: Id<"statusIncidents">,
  count: number
): Promise<void> => {
  const incident = await ctx.db.get(incidentId);
  if (incident) {
    await ctx.db.patch(incidentId, {
      subscribersNotifiedCount:
        (incident.subscribersNotifiedCount ?? 0) + count,
    });
  }
};

export const emailSubscribers = internalMutation({
  args: {
    cursor: v.union(v.string(), v.null()),
    firstNoticeOf: v.optional(v.id("statusIncidents")),
    notice: subscriberNotice,
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    // The workspace can turn private while the pages of subscribers go out.
    const organization = await ctx.db.get(args.organizationId);
    if (!organization?.isPublic) {
      return null;
    }
    const page = await ctx.db
      .query("statusSubscribers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .paginate({ cursor: args.cursor, numItems: SUBSCRIBER_PAGE_SIZE });
    const siteUrl = process.env.SITE_URL ?? "";
    const confirmedSubscribers = page.page.filter(
      (subscriber) => subscriber.confirmationToken === undefined
    );

    for (const subscriber of confirmedSubscribers) {
      await scheduleNoticeEmail(ctx, args.notice, {
        organizationId: args.organizationId,
        to: subscriber.email,
        unsubscribeToken: subscriber.unsubscribeToken,
        unsubscribeUrl: `${siteUrl}/subscriptions/unsubscribe?list=status&token=${subscriber.unsubscribeToken}`,
      });
    }

    if (args.firstNoticeOf) {
      await addNotifiedSubscribers(
        ctx,
        args.firstNoticeOf,
        confirmedSubscribers.length
      );
    }

    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.status.incidentNotifications.emailSubscribers,
        { ...args, cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
