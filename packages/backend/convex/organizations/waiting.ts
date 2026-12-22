import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { isWaitingForAnswer, teamIdsOf } from "../feedback/first_answer";
import { publicationState } from "../feedback/property_values";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { listActiveIncidents } from "../status/lib/incidents/activeIncidents";
import { listActiveMaintenances } from "../status/lib/maintenanceWindows";
import {
  TROUBLES_WORST_FIRST,
  troubleOf,
} from "../status/lib/monitors/monitor_health";
import { listOrgMonitors } from "../status/lib/monitors/orgMonitors";
import {
  overallStatusOf,
  overallStatusValidator,
  withMaintenanceStatus,
  worstSeverityOf,
} from "../status/lib/visibility";
import { incidentSeverity } from "../status/tableFields";
import {
  COUNT_LIMIT,
  countWaitingConversations,
} from "../support/inbox/summary";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_NAMED_MONITORS = 3;
/** Rejected and internal requests share the index, so read past them. */
const REVIEW_READ_LIMIT = 200;

type RequestStatus = Doc<"feedback">["status"];

const isLive = (feedback: Doc<"feedback">): boolean =>
  !(feedback.deletedAt || feedback.isMerged);

const newestRequests = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  status: RequestStatus
) =>
  ctx.db
    .query("feedback")
    .withIndex("by_org_status", (q) =>
      q.eq("organizationId", organizationId).eq("status", status)
    )
    .order("desc")
    .take(COUNT_LIMIT);

/** Requests nobody has decided on yet. Past the limit this counts the newest. */
export const countPendingReviews = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number> => {
  const unapproved = await ctx.db
    .query("feedback")
    .withIndex("by_org_approved", (q) =>
      q.eq("organizationId", organizationId).eq("isApproved", false)
    )
    .order("desc")
    .take(REVIEW_READ_LIMIT);
  const pending = unapproved.filter(
    (feedback) => isLive(feedback) && publicationState(feedback) === "pending"
  );
  return Math.min(pending.length, COUNT_LIMIT);
};

const countUnanswered = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  requests: Doc<"feedback">[]
): Promise<number> => {
  const teamIds = await teamIdsOf(ctx, organizationId);
  const waits = await Promise.all(
    requests.map((feedback) => isWaitingForAnswer(ctx, feedback, teamIds))
  );
  return Math.min(waits.filter(Boolean).length, COUNT_LIMIT);
};

const summarizeRequests = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const [open, underReview] = await Promise.all([
    newestRequests(ctx, organizationId, "open"),
    newestRequests(ctx, organizationId, "under_review"),
  ]);
  return {
    feedback: {
      firstAnswer: await countUnanswered(ctx, organizationId, [
        ...open,
        ...underReview,
      ]),
      pendingReview: await countPendingReviews(ctx, organizationId),
    },
    roadmap: { inReview: underReview.filter(isLive).length },
  };
};

const countResponsesThisWeek = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number> => {
  const responses = await ctx.db
    .query("surveyResponses")
    .withIndex("by_org_status", (q) =>
      q
        .eq("organizationId", organizationId)
        .eq("status", "completed")
        .gt("_creationTime", Date.now() - WEEK_MS)
    )
    .take(COUNT_LIMIT);
  return responses.length;
};

const summarizeReleases = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const unpublished = await ctx.db
    .query("releases")
    .withIndex("by_published", (q) =>
      q.eq("organizationId", organizationId).eq("publishedAt", undefined)
    )
    .order("desc")
    .take(COUNT_LIMIT);
  const scheduledDates = unpublished.flatMap(({ scheduledPublishAt }) =>
    scheduledPublishAt === undefined ? [] : [scheduledPublishAt]
  );
  return {
    drafts: unpublished.length - scheduledDates.length,
    nextScheduledAt:
      scheduledDates.length > 0 ? Math.min(...scheduledDates) : undefined,
    scheduled: scheduledDates.length,
  };
};

const summarizeStatus = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const monitors = await listOrgMonitors(ctx, organizationId);
  const watched = withMaintenanceStatus(
    monitors.filter((monitor) => monitor.status !== "paused"),
    await listActiveMaintenances(ctx, organizationId, Date.now())
  );
  const openIncidents = await listActiveIncidents(ctx, organizationId);
  const trouble =
    TROUBLES_WORST_FIRST.find((kind) =>
      watched.some((monitor) => troubleOf(monitor) === kind)
    ) ?? null;
  return {
    affectedMonitors: watched
      .filter((monitor) => trouble !== null && troubleOf(monitor) === trouble)
      .map((monitor) => monitor.name)
      .slice(0, MAX_NAMED_MONITORS),
    level: overallStatusOf(watched, openIncidents),
    openIncidents: openIncidents.length,
    trouble,
    worstSeverity: worstSeverityOf(openIncidents),
  };
};

/** Counts stop at 100, which reads as "99+". */
const waitingSummary = v.object({
  changelog: v.object({
    drafts: v.number(),
    nextScheduledAt: v.optional(v.number()),
    scheduled: v.number(),
  }),
  feedback: v.object({ firstAnswer: v.number(), pendingReview: v.number() }),
  /** Null for members, who have no inbox. */
  inbox: v.union(v.object({ waiting: v.number() }), v.null()),
  roadmap: v.object({ inReview: v.number() }),
  surveys: v.object({ responsesThisWeek: v.number() }),
});

const serviceStatus = v.object({
  /** Up to three monitors in the worst `trouble`, for "API is slow". */
  affectedMonitors: v.array(v.string()),
  /** Weighs the monitors and the open incidents together. */
  level: overallStatusValidator,
  openIncidents: v.number(),
  trouble: v.union(
    v.literal("down"),
    v.literal("failing"),
    v.literal("slow"),
    v.null()
  ),
  worstSeverity: v.union(incidentSeverity, v.null()),
});

const findMembership = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const user = await authComponent.safeGetAuthUser(ctx);
  return user && (await getOrgMembership(ctx, organizationId, user._id));
};

/** What waits in each section, for the dots and tips of the rail. */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof waitingSummary> | null> => {
    const { organizationId } = args;
    const membership = await findMembership(ctx, organizationId);
    if (!membership) {
      return null;
    }
    const [requests, changelog, responsesThisWeek] = await Promise.all([
      summarizeRequests(ctx, organizationId),
      summarizeReleases(ctx, organizationId),
      countResponsesThisWeek(ctx, organizationId),
    ]);
    return {
      ...requests,
      changelog,
      inbox: isOrgAdmin(membership.role)
        ? { waiting: await countWaitingConversations(ctx, organizationId) }
        : null,
      surveys: { responsesThisWeek },
    };
  },
  returns: v.union(waitingSummary, v.null()),
});

/** Apart from the counts, so that a health check never makes them run again. */
export const getStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof serviceStatus> | null> =>
    (await findMembership(ctx, args.organizationId))
      ? await summarizeStatus(ctx, args.organizationId)
      : null,
  returns: v.union(serviceStatus, v.null()),
});
