import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { statusFieldsFor } from "../../feedback/status_target";
import { startingVotes } from "../../feedback/voting/vote_counts";
import { SYSTEM_ACTOR_ID } from "../../shared/actors";
import type { FeedbackStatusValue } from "../../shared/validators";
import { emitWebhookEvent } from "../../webhooks/mutations";

type LabelMapping = Doc<"githubLabelMappings">;

export function findMatchingMapping(
  issue: Doc<"githubIssues">,
  mappings: LabelMapping[]
): LabelMapping | undefined {
  const issueLabels = new Set(
    issue.githubLabels.map((label) => label.toLowerCase())
  );
  return mappings.find(
    (mapping) =>
      issueLabels.has(mapping.githubLabelName.toLowerCase()) &&
      (issue.state === "open" || mapping.syncClosedIssues === true)
  );
}

export async function listConnectionMappings(
  ctx: MutationCtx,
  connectionId: Id<"githubConnections">
): Promise<LabelMapping[]> {
  return await ctx.db
    .query("githubLabelMappings")
    .withIndex("by_connection", (q) => q.eq("githubConnectionId", connectionId))
    .collect();
}

/** Closed issues land closed; open ones take the mapping's status, else the organization's default. */
async function importStatus(
  ctx: MutationCtx,
  issue: Doc<"githubIssues">,
  mapping: LabelMapping
): Promise<FeedbackStatusValue> {
  if (issue.state === "closed") {
    return "closed";
  }
  if (mapping.defaultStatus) {
    return mapping.defaultStatus;
  }
  const org = await ctx.db.get(issue.organizationId);
  return org?.feedbackSettings?.defaultStatus ?? "open";
}

export async function importIssueAsFeedback(
  ctx: MutationCtx,
  issue: Doc<"githubIssues">,
  mapping: LabelMapping
): Promise<Id<"feedback">> {
  const now = Date.now();
  const status = await importStatus(ctx, issue, mapping);

  const feedbackId = await ctx.db.insert("feedback", {
    authorId: SYSTEM_ACTOR_ID,
    commentCount: 0,
    createdAt: now,
    description: issue.body ?? "",
    githubHtmlUrl: issue.htmlUrl,
    githubIssueId: issue.githubIssueId,
    githubIssueNumber: issue.githubIssueNumber,
    isApproved: true,
    isPinned: false,
    organizationId: issue.organizationId,
    ...(await statusFieldsFor(ctx, {
      organizationId: issue.organizationId,
      status,
    })),
    syncedFromGithub: true,
    title: issue.title,
    updatedAt: now,
    ...startingVotes(0),
  });

  if (mapping.targetTagId) {
    await ctx.db.insert("feedbackTags", {
      feedbackId,
      tagId: mapping.targetTagId,
    });
  }

  await ctx.db.patch(issue._id, { refletFeedbackId: feedbackId });
  await emitWebhookEvent(ctx, {
    event: "feedback.created",
    feedbackId,
    organizationId: issue.organizationId,
  });
  return feedbackId;
}
