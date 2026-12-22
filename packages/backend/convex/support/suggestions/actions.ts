import { generateText } from "ai";
import { ConvexError, v } from "convex/values";
import { internal } from "../../_generated/api";
import { action } from "../../_generated/server";
import { sessionLocateModel as zeroRetentionTextModel } from "../../ai/openrouter";
import { requireAuthUser } from "../../shared/access";
import { buildSuggestionPrompt, SUGGESTION_SYSTEM_PROMPT } from "./prompt";

const MAX_REPLY_TOKENS = 800;
const SUGGESTION_FAILED =
  "The AI couldn’t suggest a reply right now. Try again in a moment.";

const writeReply = async (prompt: string): Promise<string> => {
  try {
    const { text } = await generateText({
      maxOutputTokens: MAX_REPLY_TOKENS,
      model: zeroRetentionTextModel,
      prompt,
      system: SUGGESTION_SYSTEM_PROMPT,
    });
    return text.trim();
  } catch (error) {
    console.error(
      `[support.suggestions] Suggestion failed: ${error instanceof Error ? error.message : String(error)}`
    );
    throw new ConvexError(SUGGESTION_FAILED);
  }
};

/** Returns text for the composer. Nothing is stored and nothing is sent. */
export const suggestReply = action({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, args): Promise<{ text: string }> => {
    const user = await requireAuthUser(ctx);
    const conversation = await ctx.runMutation(
      internal.support.suggestions.context.prepare,
      { conversationId: args.conversationId, userId: user._id }
    );
    const text = await writeReply(buildSuggestionPrompt(conversation));
    if (!text) {
      throw new ConvexError(SUGGESTION_FAILED);
    }
    return { text };
  },
  returns: v.object({ text: v.string() }),
});
