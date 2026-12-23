import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { viewerMembership } from "../shared/access";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { supportConversationStatus } from "../shared/validators";
import { requireConversationAdmin } from "./access";
import type { ConversationStatus } from "./inbox/conversation_status";
import { statusFields } from "./inbox/conversation_status";
import { toInboxRow } from "./inbox/rows";
import { supportInboxRow } from "./validators";

const MAX_LISTED_CONVERSATIONS = 200;
const ALL_STATUSES: ConversationStatus[] = [
  "open",
  "awaiting_reply",
  "resolved",
  "closed",
];

const readRecentByStatus = (
  ctx: QueryCtx,
  status: ConversationStatus,
  filter: { assignedTo?: string | null; organizationId: Id<"organizations"> }
): Promise<Doc<"supportConversations">[]> => {
  const { assignedTo, organizationId } = filter;
  const conversations = ctx.db.query("supportConversations");
  const matching =
    assignedTo === undefined
      ? conversations.withIndex("by_org_status_last_message", (q) =>
          q.eq("organizationId", organizationId).eq("status", status)
        )
      : conversations.withIndex("by_org_assignee_status_last_message", (q) =>
          q
            .eq("organizationId", organizationId)
            .eq("assignedTo", assignedTo ?? undefined)
            .eq("status", status)
        );
  return matching.order("desc").take(MAX_LISTED_CONVERSATIONS);
};

/** The most recent conversations; older ones are found with workspace search. */
export const list = query({
  args: {
    /** A member id, or null for conversations nobody took. */
    assignedTo: v.optional(v.union(v.string(), v.null())),
    organizationId: v.id("organizations"),
    status: v.optional(v.array(supportConversationStatus)),
  },
  handler: async (ctx, args) => {
    const viewer = await viewerMembership(ctx, args.organizationId);
    if (!(viewer && isOrgAdmin(viewer.role))) {
      return [];
    }
    const statuses = args.status?.length ? args.status : ALL_STATUSES;
    const perStatus = await Promise.all(
      [...new Set(statuses)].map((status) =>
        readRecentByStatus(ctx, status, args)
      )
    );
    const mostRecent = perStatus
      .flat()
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt)
      .slice(0, MAX_LISTED_CONVERSATIONS);

    return await Promise.all(
      mostRecent.map((conversation) =>
        toInboxRow(ctx, conversation, viewer.userId)
      )
    );
  },
  returns: v.array(supportInboxRow),
});

export const updateStatus = mutation({
  args: {
    id: v.id("supportConversations"),
    status: supportConversationStatus,
  },
  handler: async (ctx, args) => {
    const { conversation } = await requireConversationAdmin(
      ctx,
      args.id,
      "change a conversation"
    );

    const now = Date.now();
    await ctx.db.patch(args.id, {
      ...statusFields(conversation, args.status, now),
      updatedAt: now,
    });

    return args.id;
  },
  returns: v.id("supportConversations"),
});

export const assign = mutation({
  args: {
    assignedTo: v.optional(v.string()),
    id: v.id("supportConversations"),
  },
  handler: async (ctx, args) => {
    const { conversation } = await requireConversationAdmin(
      ctx,
      args.id,
      "assign conversations"
    );

    const { assignedTo } = args;
    if (assignedTo) {
      const assigneeMembership = await getOrgMembership(
        ctx,
        conversation.organizationId,
        assignedTo
      );
      // only admins and owners can open the inbox, so anyone else would never see the conversation
      if (!isOrgAdmin(assigneeMembership?.role)) {
        throw new ConvexError(
          "Only admins answer customers. Choose an admin of this workspace."
        );
      }
    }

    await ctx.db.patch(args.id, {
      assignedTo,
      updatedAt: Date.now(),
    });

    return args.id;
  },
  returns: v.id("supportConversations"),
});
