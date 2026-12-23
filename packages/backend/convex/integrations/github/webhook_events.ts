import type { Infer } from "convex/values";
import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import { changeFeedbackStatus } from "../../feedback/status_change";
import { isFinishedStatus } from "../../feedback/status_utils";
import { SYSTEM_ACTOR_ID } from "../../shared/actors";
import type { FeedbackStatusValue } from "../../shared/validators";
import { referencedFeedback } from "./pull_request_links";

/** One issue belongs to one request; old imports could leave a copy. */
const MAX_LINKED_REQUESTS = 20;

interface IssueChange {
  action: string;
  issue: LinkedIssue;
}

interface LinkedIssue {
  body?: string;
  number: number;
  state: "open" | "closed";
  stateReason?: string;
  title: string;
}

function statusFromIssue(
  current: FeedbackStatusValue,
  { action, issue }: IssueChange
): FeedbackStatusValue | undefined {
  if (issue.state === "closed") {
    return issue.stateReason === "completed" ? "completed" : "closed";
  }
  if (action === "reopened" && isFinishedStatus(current)) {
    return "open";
  }
}

/** Mirrors an issue's title, body and open/closed state onto its linked feedback. */
export async function syncLinkedFeedback(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">,
  change: IssueChange
): Promise<void> {
  const { issue } = change;
  const feedback = await ctx.db.get(feedbackId);
  if (!feedback) {
    return;
  }
  if (feedback.syncedFromGithub) {
    await ctx.db.patch(feedback._id, {
      description: issue.body ?? "",
      title: issue.title,
      updatedAt: Date.now(),
    });
  }
  const status = statusFromIssue(feedback.status, change);
  if (status) {
    await changeFeedbackStatus(ctx, feedback, {
      actorId: SYSTEM_ACTOR_ID,
      details: { issueNumber: issue.number },
      source: "github",
      status,
    });
  }
}

/** The issue left the repository, so its link leads nowhere. */
async function unlinkFeedback(
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  githubIssueId: string
): Promise<void> {
  const linked = await ctx.db
    .query("feedback")
    .withIndex("by_github_issue", (q) =>
      q.eq("organizationId", organizationId).eq("githubIssueId", githubIssueId)
    )
    .take(MAX_LINKED_REQUESTS);
  for (const feedback of linked) {
    await ctx.db.patch(feedback._id, {
      githubHtmlUrl: undefined,
      githubIssueId: undefined,
      githubIssueNumber: undefined,
    });
  }
}

async function scheduleAutoImport(
  ctx: MutationCtx,
  issueId: Id<"githubIssues">
): Promise<void> {
  await ctx.scheduler.runAfter(
    0,
    internal.integrations.github.issue_actions.autoImportIssueToFeedback,
    { issueId }
  );
}

const incomingIssue = v.object({
  assignees: v.optional(v.array(v.string())),
  author: v.optional(v.string()),
  authorAvatarUrl: v.optional(v.string()),
  body: v.optional(v.string()),
  closedAt: v.optional(v.number()),
  createdAt: v.number(),
  htmlUrl: v.string(),
  id: v.string(),
  labels: v.array(v.string()),
  milestone: v.optional(v.string()),
  number: v.number(),
  state: v.union(v.literal("open"), v.literal("closed")),
  stateReason: v.optional(v.string()),
  title: v.string(),
  updatedAt: v.number(),
});

/** What GitHub can change on an issue after it was opened. */
const editableFields = (issue: Infer<typeof incomingIssue>) => ({
  body: issue.body,
  githubAssignees: issue.assignees,
  githubAuthor: issue.author,
  githubAuthorAvatarUrl: issue.authorAvatarUrl,
  githubClosedAt: issue.closedAt,
  githubLabels: issue.labels,
  githubMilestone: issue.milestone,
  githubUpdatedAt: issue.updatedAt,
  htmlUrl: issue.htmlUrl,
  lastSyncedAt: Date.now(),
  state: issue.state,
  title: issue.title,
});

export const processIssueWebhook = internalMutation({
  args: {
    action: v.string(),
    connectionId: v.id("githubConnections"),
    issue: incomingIssue,
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, { action, connectionId, issue, organizationId }) => {
    const existing = await ctx.db
      .query("githubIssues")
      .withIndex("by_github_issue_id", (q) =>
        q.eq("githubConnectionId", connectionId).eq("githubIssueId", issue.id)
      )
      .first();

    if (action === "deleted" || action === "transferred") {
      if (existing) {
        await ctx.db.delete(existing._id);
      }
      await unlinkFeedback(ctx, organizationId, issue.id);
      return;
    }

    if (existing) {
      await ctx.db.patch(existing._id, editableFields(issue));
    }
    const issueId =
      existing?._id ??
      (await ctx.db.insert("githubIssues", {
        ...editableFields(issue),
        githubConnectionId: connectionId,
        githubCreatedAt: issue.createdAt,
        githubIssueId: issue.id,
        githubIssueNumber: issue.number,
        organizationId,
      }));

    await (existing?.refletFeedbackId
      ? syncLinkedFeedback(ctx, existing.refletFeedbackId, { action, issue })
      : scheduleAutoImport(ctx, issueId));

    const now = Date.now();
    await ctx.db.patch(connectionId, {
      lastIssuesSyncAt: now,
      lastIssuesSyncStatus: "success",
      updatedAt: now,
    });
  },
  returns: v.null(),
});

export const processPullRequestWebhook = internalMutation({
  args: {
    connectionId: v.id("githubConnections"),
    organizationId: v.id("organizations"),
    pullRequest: v.object({
      authorLogin: v.optional(v.string()),
      baseRef: v.string(),
      body: v.optional(v.string()),
      headRef: v.string(),
      htmlUrl: v.string(),
      id: v.string(),
      mergedAt: v.optional(v.number()),
      number: v.number(),
      title: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const { pullRequest } = args;
    const referenced = await referencedFeedback(
      ctx,
      args.organizationId,
      [pullRequest.title, pullRequest.body ?? ""].join("\n")
    );

    let processed = 0;
    for (const feedback of referenced) {
      await ctx.db.patch(feedback._id, {
        linkedPullRequest: {
          number: pullRequest.number,
          state: "merged",
          updatedAt: Date.now(),
          url: pullRequest.htmlUrl,
        },
      });
      const changed = await changeFeedbackStatus(ctx, feedback, {
        actorId: SYSTEM_ACTOR_ID,
        details: { prNumber: pullRequest.number, prUrl: pullRequest.htmlUrl },
        source: "github",
        status: "completed",
      });
      if (changed) {
        processed++;
      }
    }

    return { processed };
  },
  returns: v.object({ processed: v.number() }),
});
