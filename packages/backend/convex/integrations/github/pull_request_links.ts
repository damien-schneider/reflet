import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { CLAIM_TTL_MS } from "../../feedback/agent_queue";

const FEEDBACK_REF_REGEX = /(?:fixes|closes|resolves)\s+reflet:([a-z0-9]+)/gi;

/** The organization's requests that a pull request says it fixes. */
export async function referencedFeedback(
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  text: string
): Promise<Doc<"feedback">[]> {
  const refs = new Set(
    [...text.matchAll(FEEDBACK_REF_REGEX)].flatMap(([, ref]) => ref ?? [])
  );
  const items = await Promise.all(
    [...refs].map(async (ref) => {
      const feedbackId = ctx.db.normalizeId("feedback", ref);
      return feedbackId ? await ctx.db.get(feedbackId) : null;
    })
  );
  return items
    .filter((item) => item !== null)
    .filter((item) => item.organizationId === organizationId);
}

/** Without its pull request, a claim whose two hours are up has nothing left to hold it. */
async function unlinkPullRequest(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  pullRequestNumber: number
): Promise<void> {
  if (
    feedback.linkedPullRequest?.state !== "open" ||
    feedback.linkedPullRequest.number !== pullRequestNumber
  ) {
    return;
  }
  await ctx.db.patch(feedback._id, { linkedPullRequest: undefined });
  const { claimedAt } = feedback;
  if (claimedAt !== undefined && claimedAt <= Date.now() - CLAIM_TTL_MS) {
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.agent_claim_expiry.release,
      { claimedAt, feedbackId: feedback._id }
    );
  }
}

/** Keeps "this request has a pull request waiting for review" true while one is open. */
export const trackPullRequest = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    pullRequest: v.object({
      isOpen: v.boolean(),
      number: v.number(),
      /** Title and body before an edit, to drop references that were removed. */
      previousText: v.optional(v.string()),
      text: v.string(),
      url: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const { isOpen, number, previousText, text, url } = args.pullRequest;
    const referenced = await referencedFeedback(ctx, args.organizationId, text);
    const linked = isOpen ? referenced : [];
    for (const feedback of linked) {
      await ctx.db.patch(feedback._id, {
        linkedPullRequest: {
          number,
          state: "open",
          updatedAt: Date.now(),
          url,
        },
      });
    }

    const linkedIds = new Set(linked.map((feedback) => feedback._id));
    const mentioned = await referencedFeedback(
      ctx,
      args.organizationId,
      `${text}\n${previousText ?? ""}`
    );
    for (const feedback of mentioned) {
      if (!linkedIds.has(feedback._id)) {
        await unlinkPullRequest(ctx, feedback, number);
      }
    }
    return null;
  },
  returns: v.null(),
});
