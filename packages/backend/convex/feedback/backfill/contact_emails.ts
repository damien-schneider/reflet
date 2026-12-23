import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { withoutContact } from "../creation/contact_email";

const REQUESTS_PER_RUN = 25;
const MAX_COPIES = 100;

/** Merges and triage runs keep the description they saw. */
async function cleanCopies(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  const [merges, runs] = await Promise.all([
    ctx.db
      .query("mergeHistory")
      .withIndex("by_source", (q) => q.eq("sourceFeedbackId", feedbackId))
      .take(MAX_COPIES),
    ctx.db
      .query("feedbackTriageRuns")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .take(MAX_COPIES),
  ]);
  for (const { _id, sourceDescription } of merges) {
    await ctx.db.patch(_id, {
      sourceDescription: withoutContact(sourceDescription).description,
    });
  }
  for (const { _id, input } of runs) {
    const { description } = withoutContact(input.description);
    await ctx.db.patch(_id, { input: { ...input, description } });
  }
}

/** AI texts can be written again, so one that repeats the address goes. */
const withoutRepeats = (
  { aiClarification, aiDraftReply }: Doc<"feedback">,
  contactEmail: string
): Partial<Doc<"feedback">> => {
  const repeats = (text = "") => text.toLowerCase().includes(contactEmail);
  return {
    ...(repeats(aiClarification) && {
      aiClarification: undefined,
      aiClarificationGeneratedAt: undefined,
    }),
    ...(repeats(aiDraftReply) && {
      aiDraftReply: undefined,
      aiDraftReplyGeneratedAt: undefined,
    }),
  };
};

async function moveContact(
  ctx: MutationCtx,
  feedback: Doc<"feedback">
): Promise<void> {
  const { contactEmail, description } = withoutContact(feedback.description);
  if (!contactEmail || feedback.contactEmail || feedback.source === "web") {
    return;
  }
  await ctx.db.patch(feedback._id, {
    contactEmail,
    description,
    ...withoutRepeats(feedback, contactEmail),
  });
  await cleanCopies(ctx, feedback._id);
}

/**
 * Takes the address an anonymous reporter left out of the description, where
 * everybody could read it, into its own field. Safe to run again. Start it with
 * no arguments; it continues by itself until every request is done.
 */
export const run = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db.query("feedback").paginate({
      cursor: args.cursor ?? null,
      numItems: REQUESTS_PER_RUN,
    });
    for (const feedback of page.page) {
      await moveContact(ctx, feedback);
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.backfill.contact_emails.run,
        { cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
