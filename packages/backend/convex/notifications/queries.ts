import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internalMutation, mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { feedbackNotificationUrl } from "../feedback/notification_url";
import { requireAuthUser } from "../shared/access";
import { goneError } from "../shared/gone";
import { notificationType } from "../shared/validators";
import { findThreadToken } from "../support/thread_tokens";

const DEFAULT_LIST_LIMIT = 20;
const MAX_LIST_LIMIT = 100;
const MAX_INVITATIONS = 50;
/** The badge says "99+" from here on. */
const MAX_UNREAD_COUNT = 100;
const MARK_READ_BATCH = 500;

const listItemFields = {
  createdAt: v.number(),
  href: v.optional(v.string()),
  isRead: v.boolean(),
  message: v.string(),
  /** Missing on rows about a workspace or a request that is gone. */
  organizationName: v.optional(v.string()),
  title: v.string(),
  type: notificationType,
};

const notificationListItem = v.union(
  v.object({
    ...listItemFields,
    _id: v.id("notifications"),
    conversationId: v.optional(v.id("supportConversations")),
    feedbackId: v.optional(v.id("feedback")),
    incidentId: v.optional(v.id("statusIncidents")),
    kind: v.literal("notification"),
    organizationId: v.optional(v.id("organizations")),
    releaseId: v.optional(v.id("releases")),
  }),
  v.object({
    ...listItemFields,
    _id: v.id("invitations"),
    kind: v.literal("invitation"),
  })
);

export type NotificationListItem = typeof notificationListItem.type;

const pendingInvitationsFor = async (
  ctx: QueryCtx,
  email: string | undefined
): Promise<Doc<"invitations">[]> => {
  if (!email) {
    return [];
  }
  const now = Date.now();
  const invitations = await ctx.db
    .query("invitations")
    .withIndex("by_email", (q) => q.eq("email", email.toLowerCase()))
    .order("desc")
    .take(MAX_INVITATIONS);
  return invitations.filter(
    (invitation) =>
      invitation.status === "pending" && invitation.expiresAt > now
  );
};

/** Rows about a request don’t all carry their workspace, the request does. */
const subjectOf = async (
  ctx: QueryCtx,
  { feedbackId, organizationId }: Doc<"notifications">
): Promise<{
  feedback: Doc<"feedback"> | null;
  organization: Doc<"organizations"> | null;
}> => {
  const feedback = feedbackId ? await ctx.db.get(feedbackId) : null;
  const ownerId = organizationId ?? feedback?.organizationId;
  return {
    feedback,
    organization: ownerId ? await ctx.db.get(ownerId) : null,
  };
};

/** Rows stored before they carried ids open nothing, as they always did. */
const notificationHref = async (
  ctx: QueryCtx,
  notification: Doc<"notifications">,
  { feedback, organization }: Awaited<ReturnType<typeof subjectOf>>
): Promise<string | undefined> => {
  const { conversationId, type, userId } = notification;
  if (feedback) {
    return await feedbackNotificationUrl(ctx, feedback, userId);
  }
  if (type === "new_support_message") {
    const token =
      conversationId && (await findThreadToken(ctx, conversationId));
    return token ? `/support/t/${token}` : undefined;
  }
  if (!organization) {
    return;
  }
  if (conversationId) {
    return `/dashboard/${organization.slug}/inbox?conversation=${conversationId}`;
  }
  return notification.incidentId
    ? `/dashboard/${organization.slug}/status`
    : undefined;
};

const invitationListItem = async (
  ctx: QueryCtx,
  invitation: Doc<"invitations">
): Promise<NotificationListItem | null> => {
  const organization = await ctx.db.get(invitation.organizationId);
  if (!organization) {
    return null;
  }
  return {
    _id: invitation._id,
    createdAt: invitation.lastSentAt ?? invitation.createdAt,
    href: `/invite/${invitation.token}`,
    isRead: false,
    kind: "invitation",
    message: `You’re invited to join ${organization.name} as ${invitation.role === "admin" ? "an admin" : "a member"}.`,
    organizationName: organization.name,
    title: `Invitation to join ${organization.name}`,
    type: "invitation",
  };
};

/**
 * The user's latest notifications, with pending invitations to their address
 * listed beside them until accepted, canceled, or expired.
 */
export const list = query({
  args: {
    limit: v.optional(v.number()),
    unreadOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }
    const limit = Math.min(args.limit ?? DEFAULT_LIST_LIMIT, MAX_LIST_LIMIT);
    const notifications = await (args.unreadOnly
      ? ctx.db
          .query("notifications")
          .withIndex("by_user_read", (q) =>
            q.eq("userId", user._id).eq("isRead", false)
          )
      : ctx.db
          .query("notifications")
          .withIndex("by_user", (q) => q.eq("userId", user._id))
    )
      .order("desc")
      .take(limit);

    const items: NotificationListItem[] = [];
    for (const invitation of await pendingInvitationsFor(ctx, user.email)) {
      const item = await invitationListItem(ctx, invitation);
      if (item) {
        items.push(item);
      }
    }
    for (const notification of notifications) {
      const subject = await subjectOf(ctx, notification);
      items.push({
        _id: notification._id,
        conversationId: notification.conversationId,
        createdAt: notification.createdAt,
        feedbackId: notification.feedbackId,
        href: await notificationHref(ctx, notification, subject),
        incidentId: notification.incidentId,
        isRead: notification.isRead,
        kind: "notification",
        message: notification.message,
        organizationId: notification.organizationId,
        organizationName: subject.organization?.name,
        releaseId: notification.releaseId,
        title: notification.title,
        type: notification.type,
      });
    }
    return items.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  },
  returns: v.array(notificationListItem),
});

/**
 * Unread notifications plus pending invitations, which stay unread until acted
 * on. Stops counting at 100: show "99+".
 */
export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return 0;
    }

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", user._id).eq("isRead", false)
      )
      .take(MAX_UNREAD_COUNT);

    const pendingInvitations = await pendingInvitationsFor(ctx, user.email);
    return Math.min(
      notifications.length + pendingInvitations.length,
      MAX_UNREAD_COUNT
    );
  },
  returns: v.number(),
});

export const markAsRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const notification = await ctx.db.get(args.notificationId);
    if (!notification || notification.userId !== user._id) {
      throw goneError("notification");
    }
    if (!notification.isRead) {
      await ctx.db.patch(notification._id, { isRead: true });
    }
    return null;
  },
  returns: v.null(),
});

const markBatchAsRead = async (
  ctx: MutationCtx,
  userId: string
): Promise<void> => {
  const unread = await ctx.db
    .query("notifications")
    .withIndex("by_user_read", (q) =>
      q.eq("userId", userId).eq("isRead", false)
    )
    .take(MARK_READ_BATCH);
  for (const notification of unread) {
    await ctx.db.patch(notification._id, { isRead: true });
  }
  if (unread.length === MARK_READ_BATCH) {
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.queries.continueMarkAllAsRead,
      { userId }
    );
  }
};

export const markAllAsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuthUser(ctx);
    await markBatchAsRead(ctx, user._id);
    return null;
  },
  returns: v.null(),
});

export const continueMarkAllAsRead = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    await markBatchAsRead(ctx, args.userId);
    return null;
  },
  returns: v.null(),
});
