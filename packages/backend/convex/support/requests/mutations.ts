import { ConvexError, v } from "convex/values";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { mutation } from "../../_generated/server";
import { goneError } from "../../shared/gone";
import { requireConversationAdmin } from "../access";
import { findLiveFeedback } from "./linked_request";

export const link = mutation({
  args: {
    conversationId: v.id("supportConversations"),
    feedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    const { conversation } = await requireConversationAdmin(
      ctx,
      args.conversationId,
      "link requests to conversations"
    );
    const feedback = await findLiveFeedback(
      ctx,
      args.feedbackId,
      conversation.organizationId
    );
    if (!feedback) {
      throw goneError("request");
    }
    await ctx.db.patch(conversation._id, { linkedFeedbackId: feedback._id });
    return null;
  },
  returns: v.null(),
});

export const unlink = mutation({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, args) => {
    const { conversation } = await requireConversationAdmin(
      ctx,
      args.conversationId,
      "unlink requests from conversations"
    );
    await ctx.db.patch(conversation._id, { linkedFeedbackId: undefined });
    return null;
  },
  returns: v.null(),
});

/**
 * The request is authored by the team member and starts in review like any
 * other, so turning a private conversation into one publishes nothing.
 */
export const createFromConversation = mutation({
  args: {
    conversationId: v.id("supportConversations"),
    description: v.string(),
    tagId: v.optional(v.id("tags")),
    title: v.string(),
  },
  handler: async (ctx, args): Promise<Id<"feedback">> => {
    const { conversation } = await requireConversationAdmin(
      ctx,
      args.conversationId,
      "create requests from conversations"
    );
    const title = args.title.trim();
    if (!title) {
      throw new ConvexError("Add a title.");
    }
    const feedbackId: Id<"feedback"> = await ctx.runMutation(
      api.feedback.mutations.create,
      {
        description: args.description.trim(),
        needsReview: true,
        organizationId: conversation.organizationId,
        tagId: args.tagId,
        title,
      }
    );
    await ctx.db.patch(conversation._id, { linkedFeedbackId: feedbackId });
    return feedbackId;
  },
  returns: v.id("feedback"),
});
