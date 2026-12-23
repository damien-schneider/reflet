import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { SYSTEM_ACTOR_ID } from "../../../shared/actors";
import { emitWebhookEvent } from "../../../webhooks/mutations";

/** Where the issue of a request is on GitHub. */
export const githubIssueRef = v.object({
  htmlUrl: v.string(),
  issueNumber: v.number(),
});
export type GithubIssueRef = Infer<typeof githubIssueRef>;

/** From now on the request and the issue belong together. */
export async function attachIssueToFeedback(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  issue: Doc<"githubIssues">
): Promise<void> {
  const now = Date.now();
  await ctx.db.patch(issue._id, {
    lastSyncedAt: now,
    refletFeedbackId: feedback._id,
  });
  await ctx.db.patch(feedback._id, {
    githubHtmlUrl: issue.htmlUrl,
    githubIssueId: issue.githubIssueId,
    githubIssueNumber: issue.githubIssueNumber,
    githubPromotion: undefined,
    updatedAt: now,
  });
  await ctx.db.insert("activityLogs", {
    action: "github_issue_linked",
    authorId: SYSTEM_ACTOR_ID,
    createdAt: now,
    details: JSON.stringify({
      htmlUrl: issue.htmlUrl,
      issueNumber: issue.githubIssueNumber,
    }),
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
  await emitWebhookEvent(ctx, {
    event: "feedback.github_issue_created",
    feedbackId: feedback._id,
    organizationId: feedback.organizationId,
  });
}
