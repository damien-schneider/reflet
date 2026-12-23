import { generateText } from "ai";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "../_generated/server";
import { FEEDBACK_WRITER_SYSTEM_PROMPT } from "../ai/feedback_writer_prompt";
import { textModel } from "../ai/openrouter";
import { findGithubConnection } from "../integrations/github/find_connection";
import {
  formatWebsiteContext,
  websiteReferenceRow,
} from "../integrations/website_references";
import { requireOrgMember } from "../shared/access";
import { storedRow } from "../shared/stored_row";
import { requireRequestAdmin } from "./access/request";
import { feedbackTables } from "./tableFields";

export const getFeedbackForClarification = internalQuery({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      return null;
    }

    const org = await ctx.db.get(feedback.organizationId);

    const websiteRefs = await ctx.db
      .query("websiteReferences")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", feedback.organizationId)
      )
      .filter((q) => q.eq(q.field("status"), "success"))
      .collect();

    return {
      feedback,
      organizationName: org?.name,
      websiteRefs,
    };
  },
  returns: v.union(
    v.object({
      feedback: storedRow("feedback", feedbackTables.feedback),
      organizationName: v.optional(v.string()),
      websiteRefs: v.array(websiteReferenceRow),
    }),
    v.null()
  ),
});

export const initiateClarification = mutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    await requireRequestAdmin(ctx, args.feedbackId, "write a summary with AI");
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.clarification.generateClarification,
      {
        feedbackId: args.feedbackId,
      }
    );

    return { started: true };
  },
  returns: v.object({ started: v.boolean() }),
});

export const saveClarification = internalMutation({
  args: {
    clarification: v.string(),
    feedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.feedbackId, {
      aiClarification: args.clarification,
      aiClarificationGeneratedAt: Date.now(),
      updatedAt: Date.now(),
    });
    return null;
  },
  returns: v.null(),
});

export const generateClarification = internalAction({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const data = await ctx.runQuery(
      internal.feedback.clarification.getFeedbackForClarification,
      { feedbackId: args.feedbackId }
    );

    if (!data?.feedback) {
      throw new Error("Feedback not found");
    }

    const { feedback, organizationName, websiteRefs } = data;

    const contextParts: string[] = [];

    if (organizationName) {
      contextParts.push(`Organization: ${organizationName}`);
    }

    if (websiteRefs.length > 0) {
      contextParts.push(
        `Related Websites:\n${formatWebsiteContext(websiteRefs)}`
      );
    }

    const contextString =
      contextParts.length > 0
        ? `\n\nContext about the product:\n${contextParts.join("\n\n")}`
        : "";

    const result = await generateText({
      model: textModel,
      prompt: `Please clarify and enhance the following user feedback for a software product:

Title: ${feedback.title}

Description: ${feedback.description}
${contextString}

Provide a clear, detailed clarification that:
1. Restates the core issue or request
2. Expands on the user's needs and pain points
3. Suggests how this might be addressed
4. Maintains the user's original intent

Format your response as a well-structured clarification, ready to be shown to the development team.`,
      system: FEEDBACK_WRITER_SYSTEM_PROMPT,
    });

    const clarification = result.text || "Unable to generate clarification";

    await ctx.runMutation(internal.feedback.clarification.saveClarification, {
      clarification:
        typeof clarification === "string"
          ? clarification
          : JSON.stringify(clarification),
      feedbackId: args.feedbackId,
    });

    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const generateCodingPrompt = query({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      return null;
    }
    const { isAdmin } = await requireOrgMember(ctx, feedback.organizationId);
    if (!isAdmin) {
      return null;
    }

    const githubConnection = await findGithubConnection(
      ctx,
      feedback.organizationId
    );

    const promptParts: string[] = [];

    const feedbackType = feedback.title.toLowerCase().includes("bug")
      ? "Fix"
      : "Implement";
    promptParts.push(`## ${feedbackType}: ${feedback.title}\n`);

    if (feedback.description) {
      promptParts.push(`### User Request\n${feedback.description}\n`);
    }

    if (feedback.aiClarification) {
      promptParts.push(
        `### Clarified Requirements\n${feedback.aiClarification}\n`
      );
    }

    if (githubConnection?.repositoryFullName) {
      promptParts.push("### Codebase Context");

      promptParts.push(
        `**Repository:** ${githubConnection.repositoryFullName}`
      );

      promptParts.push("");
    }

    promptParts.push(`### Instructions
1. Analyze the codebase to understand the current implementation
2. Identify the relevant files that need to be modified
3. Implement the changes following the existing code patterns and conventions
4. Ensure the solution is well-tested and follows best practices
5. Keep changes minimal and focused on the specific request`);

    return {
      feedbackTitle: feedback.title,
      prompt: promptParts.join("\n"),
    };
  },
  returns: v.union(
    v.object({ feedbackTitle: v.string(), prompt: v.string() }),
    v.null()
  ),
});
