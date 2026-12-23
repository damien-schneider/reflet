import { ConvexError, v } from "convex/values";
import { internalMutation } from "../../_generated/server";
import { consumeAiGenerationFor } from "../../ai/usage_gate";
import { goneError } from "../../shared/gone";
import { supportMessageSenderType } from "../../shared/validators";

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2000;

/** Checks access and the AI allowance, then returns only what the model needs. */
export const prepare = internalMutation({
  args: {
    conversationId: v.id("supportConversations"),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    const organization =
      conversation && (await ctx.db.get(conversation.organizationId));
    if (!(conversation && organization)) {
      throw goneError("conversation");
    }
    await consumeAiGenerationFor(ctx, {
      organizationId: organization._id,
      userId: args.userId,
    });
    const newestFirst = await ctx.db
      .query("supportMessages")
      .withIndex("by_conversation_created", (q) =>
        q.eq("conversationId", conversation._id)
      )
      .order("desc")
      .take(MAX_MESSAGES);
    const messages = newestFirst
      .reverse()
      .filter((message) => message.body)
      .map((message) => ({
        body: message.body.slice(0, MAX_MESSAGE_CHARS),
        senderType: message.senderType,
      }));
    if (!messages.some((message) => message.senderType === "user")) {
      throw new ConvexError("There is no customer message to reply to yet.");
    }
    return {
      messages,
      organizationName: organization.name,
      subject: conversation.subject,
    };
  },
  returns: v.object({
    messages: v.array(
      v.object({ body: v.string(), senderType: supportMessageSenderType })
    ),
    organizationName: v.string(),
    subject: v.optional(v.string()),
  }),
});
