import { generateText } from "ai";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
} from "../_generated/server";
import { FEEDBACK_WRITER_SYSTEM_PROMPT } from "../ai/feedback_writer_prompt";
import { textModel } from "../ai/openrouter";
import { storedRow } from "../shared/stored_row";
import { requireRequestAdmin } from "./access/request";
import { feedbackTables } from "./tableFields";

export const getFeedbackForDraftReply = internalQuery({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      return null;
    }

    const org = await ctx.db.get(feedback.organizationId);

    return {
      feedback,
      organizationName: org?.name,
    };
  },
  returns: v.union(
    v.object({
      feedback: storedRow("feedback", feedbackTables.feedback),
      organizationName: v.optional(v.string()),
    }),
    v.null()
  ),
});

export const initiateDraftReply = mutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    await requireRequestAdmin(ctx, args.feedbackId, "draft a reply with AI");
    await ctx.db.patch(args.feedbackId, {
      aiDraftReply: undefined,
      aiDraftReplyGeneratedAt: undefined,
    });
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.draft_reply.generateDraftReplyAction,
      {
        feedbackId: args.feedbackId,
      }
    );

    return { started: true };
  },
  returns: v.object({ started: v.boolean() }),
});

export const saveDraftReply = internalMutation({
  args: {
    draftReply: v.string(),
    feedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.feedbackId, {
      aiDraftReply: args.draftReply,
      aiDraftReplyGeneratedAt: Date.now(),
      updatedAt: Date.now(),
    });
    return null;
  },
  returns: v.null(),
});

export const generateDraftReplyAction = internalAction({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const data = await ctx.runQuery(
      internal.feedback.draft_reply.getFeedbackForDraftReply,
      { feedbackId: args.feedbackId }
    );

    if (!data?.feedback) {
      throw new Error("Feedback not found");
    }

    const { feedback, organizationName } = data;

    const contextParts: string[] = [];

    if (organizationName) {
      contextParts.push(`You are responding on behalf of ${organizationName}.`);
    }

    if (feedback.aiClarification) {
      contextParts.push(
        `AI-enhanced understanding of the feedback:\n${feedback.aiClarification}`
      );
    }

    const contextString =
      contextParts.length > 0 ? `\n\n${contextParts.join("\n\n")}` : "";

    const result = await generateText({
      model: textModel,
      prompt: `You are a helpful product team member responding to user feedback. Write a professional, friendly, and helpful reply to the following feedback:

Title: ${feedback.title}

User's feedback: ${feedback.description}
${contextString}

Write a reply that:
1. Thanks the user for their feedback
2. Acknowledges their concern or request
3. Provides a helpful response (status update, clarification, or next steps)
4. Maintains a professional yet warm tone
5. Is concise but thorough

Write only the reply text, no additional commentary.`,
      system: FEEDBACK_WRITER_SYSTEM_PROMPT,
    });

    const draftReply = result.text || "Unable to generate draft reply";

    await ctx.runMutation(internal.feedback.draft_reply.saveDraftReply, {
      draftReply:
        typeof draftReply === "string"
          ? draftReply
          : JSON.stringify(draftReply),
      feedbackId: args.feedbackId,
    });

    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
