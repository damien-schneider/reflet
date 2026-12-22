import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { notificationType } from "../shared/validators";
import { feedbackDashboardPath, publicFeedbackPath } from "./new_feedback";

const DEFAULT_LIST_LIMIT = 20;

const listItemFields = {
  createdAt: v.number(),
  href: v.optional(v.string()),
  isRead: v.boolean(),
  message: v.string(),
  title: v.string(),
  type: notificationType,
};

const notificationListItem = v.union(
  v.object({
    ...listItemFields,
    _id: v.id("notifications"),
    kind: v.literal("notification"),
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
    .collect();
  return invitations.filter(
    (invitation) =>
      invitation.status === "pending" && invitation.expiresAt > now
  );
};

const notificationHref = async (
  ctx: QueryCtx,
  notification: Doc<"notifications">
): Promise<string | undefined> => {
  if (!notification.feedbackId) {
    return;
  }
  const feedback = await ctx.db.get(notification.feedbackId);
  const organization = feedback && (await ctx.db.get(feedback.organizationId));
  if (!organization) {
    return;
  }
  return notification.type === "new_feedback"
    ? feedbackDashboardPath(organization.slug, notification.feedbackId)
    : publicFeedbackPath(organization.slug, notification.feedbackId);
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
    const limit = args.limit ?? DEFAULT_LIST_LIMIT;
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
      items.push({
        _id: notification._id,
        createdAt: notification.createdAt,
        href: await notificationHref(ctx, notification),
        isRead: notification.isRead,
        kind: "notification",
        message: notification.message,
        title: notification.title,
        type: notification.type,
      });
    }
    return items.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  },
  returns: v.array(notificationListItem),
});

/** Unread notifications plus pending invitations, which stay unread until acted on. */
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
      .collect();

    const pendingInvitations = await pendingInvitationsFor(ctx, user.email);
    return notifications.length + pendingInvitations.length;
  },
  returns: v.number(),
});

export const markAsRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const notification = await ctx.db.get(args.notificationId);
    if (!notification || notification.userId !== user._id) {
      throw new Error("Notification not found");
    }
    if (!notification.isRead) {
      await ctx.db.patch(notification._id, { isRead: true });
    }
    return null;
  },
  returns: v.null(),
});

export const markAllAsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuthUser(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", user._id).eq("isRead", false)
      )
      .collect();
    for (const notification of unread) {
      await ctx.db.patch(notification._id, { isRead: true });
    }
    return null;
  },
  returns: v.null(),
});
