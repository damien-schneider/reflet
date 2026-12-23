import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { query } from "../../_generated/server";
import { viewerMembership } from "../../shared/access";
import { isOrgAdmin } from "../../shared/membership";
import type { ConversationStatus } from "./conversation_status";

/** Counting stops here, so 100 reads as "99+". */
export const COUNT_LIMIT = 100;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const countByStatus = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  status: ConversationStatus
): Promise<number> => {
  const conversations = await ctx.db
    .query("supportConversations")
    .withIndex("by_org_status_last_message", (q) =>
      q.eq("organizationId", organizationId).eq("status", status)
    )
    .take(COUNT_LIMIT);
  return conversations.length;
};

const countOpenAssignedTo = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  assignedTo: string | undefined
): Promise<number> => {
  const perStatus = await Promise.all(
    (["open", "awaiting_reply"] as const).map((status) =>
      ctx.db
        .query("supportConversations")
        .withIndex("by_org_assignee_status_last_message", (q) =>
          q
            .eq("organizationId", organizationId)
            .eq("assignedTo", assignedTo)
            .eq("status", status)
        )
        .take(COUNT_LIMIT)
    )
  );
  return Math.min(perStatus.flat().length, COUNT_LIMIT);
};

const countClosedThisWeek = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number> => {
  const closed = await ctx.db
    .query("supportConversations")
    .withIndex("by_org_closed", (q) =>
      q
        .eq("organizationId", organizationId)
        .gte("closedAt", Date.now() - WEEK_MS)
    )
    .take(COUNT_LIMIT);
  return closed.length;
};

/** Conversations where the customer wrote last and nobody closed them. */
export const countWaitingConversations = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number> => countByStatus(ctx, organizationId, "open");

const inboxSummary = v.object({
  closedThisWeek: v.number(),
  mine: v.number(),
  open: v.number(),
  unassigned: v.number(),
  waiting: v.number(),
  waitingOnCustomers: v.number(),
});

export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof inboxSummary> | null> => {
    const { organizationId } = args;
    const viewer = await viewerMembership(ctx, organizationId);
    if (!(viewer && isOrgAdmin(viewer.role))) {
      return null;
    }
    const waiting = await countWaitingConversations(ctx, organizationId);
    const waitingOnCustomers = await countByStatus(
      ctx,
      organizationId,
      "awaiting_reply"
    );
    return {
      closedThisWeek: await countClosedThisWeek(ctx, organizationId),
      mine: await countOpenAssignedTo(ctx, organizationId, viewer.userId),
      open: Math.min(waiting + waitingOnCustomers, COUNT_LIMIT),
      unassigned: await countOpenAssignedTo(ctx, organizationId, undefined),
      waiting,
      waitingOnCustomers,
    };
  },
  returns: v.union(inboxSummary, v.null()),
});
