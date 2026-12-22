import { ConvexError, v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { mutation } from "../../_generated/server";
import { requireOrgAdmin } from "../../shared/access";

const MAX_READ_AT_ONCE = 500;

type MessageReader = "customer" | "team";

const SENT_BY_THE_OTHER_SIDE = { customer: "admin", team: "user" } as const;
const UNREAD_COUNTER = {
  customer: "userUnreadCount",
  team: "adminUnreadCount",
} as const;

/** Reading is not activity: it leaves updatedAt alone and writes only changes. */
export const markConversationRead = async (
  ctx: MutationCtx,
  conversationId: Id<"supportConversations">,
  reader: MessageReader
): Promise<void> => {
  const unread = await ctx.db
    .query("supportMessages")
    .withIndex("by_conversation_sender_read", (q) =>
      q
        .eq("conversationId", conversationId)
        .eq("senderType", SENT_BY_THE_OTHER_SIDE[reader])
        .eq("isRead", false)
    )
    .take(MAX_READ_AT_ONCE);
  await Promise.all(
    unread.map((message) => ctx.db.patch(message._id, { isRead: true }))
  );

  const conversation = await ctx.db.get(conversationId);
  const counter = UNREAD_COUNTER[reader];
  if (conversation && conversation[counter] !== 0) {
    await ctx.db.patch(conversationId, { [counter]: 0 });
  }
};

export const markUnread = mutation({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    await requireOrgAdmin(
      ctx,
      conversation.organizationId,
      "mark conversations as unread"
    );
    if (conversation.adminUnreadCount > 0) {
      return null;
    }

    const lastFromCustomer = await ctx.db
      .query("supportMessages")
      .withIndex("by_conversation_sender_read", (q) =>
        q
          .eq("conversationId", conversation._id)
          .eq("senderType", "user")
          .eq("isRead", true)
      )
      .order("desc")
      .first();
    if (!lastFromCustomer) {
      throw new ConvexError("The customer hasn't written yet.");
    }
    await ctx.db.patch(lastFromCustomer._id, { isRead: false });
    await ctx.db.patch(conversation._id, { adminUnreadCount: 1 });
    return null;
  },
  returns: v.null(),
});
