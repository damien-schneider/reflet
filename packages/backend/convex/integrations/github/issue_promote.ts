import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { ActionCtx, MutationCtx } from "../../_generated/server";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../../_generated/server";
import { SYSTEM_ACTOR_ID } from "../../shared/actors";
import { apiError } from "../../shared/api_errors";
import { emitWebhookEvent } from "../../webhooks/mutations";
import { findGithubConnection } from "./find_connection";
import { GITHUB_API_URL, githubApiHeaders } from "./github_constants";
import type { IssueScreenshot } from "./issue_body";
import { buildIssueBody } from "./issue_body";
import type { RemoteIssue } from "./promotion/remote_issue";
import { createIssue, findIssueOf } from "./promotion/remote_issue";

export interface GithubIssueRef {
  htmlUrl: string;
  issueNumber: number;
}

interface PromoteContext {
  connection: Doc<"githubConnections"> & { repositoryFullName: string };
  feedback: Doc<"feedback">;
  labels: string[];
  organizationSlug: string | undefined;
  screenshots: IssueScreenshot[];
}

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

export const getPromoteContext = internalQuery({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      return null;
    }
    const organization = await ctx.db.get(feedback.organizationId);
    const connection = await findGithubConnection(ctx, feedback.organizationId);

    const feedbackTags = await ctx.db
      .query("feedbackTags")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
      .collect();
    const tagIds = new Set(feedbackTags.map((link) => link.tagId));
    const mappings = connection
      ? await ctx.db
          .query("githubLabelMappings")
          .withIndex("by_connection", (q) =>
            q.eq("githubConnectionId", connection._id)
          )
          .collect()
      : [];
    const labels = mappings
      .filter(
        (mapping) => mapping.targetTagId && tagIds.has(mapping.targetTagId)
      )
      .map((mapping) => mapping.githubLabelName);

    const screenshotDocs = await ctx.db
      .query("feedbackScreenshots")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
      .collect();
    const screenshots = await Promise.all(
      screenshotDocs.map(async (screenshot) => ({
        filename: screenshot.filename,
        url: await ctx.storage.getUrl(
          screenshot.annotatedStorageId ?? screenshot.storageId
        ),
      }))
    );

    return {
      connection,
      feedback,
      labels,
      organizationSlug: organization?.slug,
      screenshots,
    };
  },
});

export const linkGithubIssue = internalMutation({
  args: {
    connectionId: v.id("githubConnections"),
    feedbackId: v.id("feedback"),
    issue: v.object({
      body: v.optional(v.string()),
      createdAt: v.number(),
      htmlUrl: v.string(),
      id: v.string(),
      labels: v.array(v.string()),
      number: v.number(),
      state: v.union(v.literal("open"), v.literal("closed")),
      title: v.string(),
      updatedAt: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      throw new Error("Feedback not found");
    }
    if (feedback.githubIssueId && feedback.githubIssueId !== args.issue.id) {
      throw apiError(
        "conflict",
        "Feedback is already linked to another GitHub issue"
      );
    }

    const existingRow = await ctx.db
      .query("githubIssues")
      .withIndex("by_github_issue_id", (q) =>
        q
          .eq("githubConnectionId", args.connectionId)
          .eq("githubIssueId", args.issue.id)
      )
      .first();
    const rowId =
      existingRow?._id ??
      (await ctx.db.insert("githubIssues", {
        body: args.issue.body,
        githubConnectionId: args.connectionId,
        githubCreatedAt: args.issue.createdAt,
        githubIssueId: args.issue.id,
        githubIssueNumber: args.issue.number,
        githubLabels: args.issue.labels,
        githubUpdatedAt: args.issue.updatedAt,
        htmlUrl: args.issue.htmlUrl,
        lastSyncedAt: Date.now(),
        organizationId: feedback.organizationId,
        state: args.issue.state,
        title: args.issue.title,
      }));
    const row = await ctx.db.get(rowId);
    if (!row) {
      throw new Error("GitHub issue row not found");
    }
    if (row.refletFeedbackId !== feedback._id) {
      await attachIssueToFeedback(ctx, feedback, row);
    }
  },
});

/** The issue of a request as GitHub holds it, created now unless it is there. */
async function ensureRemoteIssue(
  ctx: ActionCtx,
  context: PromoteContext,
  lookSince: number | undefined
): Promise<RemoteIssue> {
  const { connection, feedback } = context;
  const { token } = await ctx.runAction(
    internal.integrations.github.node_actions.getInstallationTokenInternal,
    { installationId: connection.installationId }
  );
  const repository = { fullName: connection.repositoryFullName, token };
  const existing =
    lookSince === undefined
      ? undefined
      : await findIssueOf(repository, feedback._id, lookSince);
  if (existing) {
    return existing;
  }
  const siteUrl = process.env.SITE_URL ?? "";
  return await createIssue(repository, {
    body: buildIssueBody({
      dashboardUrl: `${siteUrl}/dashboard/${context.organizationSlug}/feedback/${feedback._id}`,
      feedback,
      screenshots: context.screenshots,
    }),
    labels: context.labels,
    title: feedback.title,
  });
}

async function linkRemoteIssue(
  ctx: ActionCtx,
  { connection, feedback }: PromoteContext,
  issue: RemoteIssue
): Promise<GithubIssueRef> {
  await ctx.runMutation(
    internal.integrations.github.issue_promote.linkGithubIssue,
    {
      connectionId: connection._id,
      feedbackId: feedback._id,
      issue: {
        body: issue.body ?? undefined,
        createdAt: new Date(issue.created_at).getTime(),
        htmlUrl: issue.html_url,
        id: String(issue.id),
        labels: issue.labels.map((label) => label.name),
        number: issue.number,
        state: issue.state,
        title: issue.title,
        updatedAt: new Date(issue.updated_at).getTime(),
      },
    }
  );
  return { htmlUrl: issue.html_url, issueNumber: issue.number };
}

/** What a run needs to know, or the issue the request has already. */
async function preparePromotion(
  ctx: ActionCtx,
  args: { feedbackId: Id<"feedback">; organizationId: Id<"organizations"> }
): Promise<{ linked: GithubIssueRef } | { context: PromoteContext }> {
  const context = await ctx.runQuery(
    internal.integrations.github.issue_promote.getPromoteContext,
    { feedbackId: args.feedbackId }
  );
  if (!context || context.feedback.organizationId !== args.organizationId) {
    throw apiError("not_found", "Feedback not found");
  }
  const { connection, feedback } = context;
  const { githubHtmlUrl, githubIssueNumber } = feedback;
  if (githubHtmlUrl && githubIssueNumber !== undefined) {
    return {
      linked: { htmlUrl: githubHtmlUrl, issueNumber: githubIssueNumber },
    };
  }
  if (!connection?.repositoryFullName) {
    throw apiError(
      "conflict",
      "No GitHub repository connected. Connect one in the project's GitHub settings."
    );
  }
  const { repositoryFullName } = connection;
  return {
    context: { ...context, connection: { ...connection, repositoryFullName } },
  };
}

/**
 * Creates the GitHub issue of a request and links the two. Safe to call again
 * after a failure: an issue the failed run left on GitHub is linked, not copied.
 */
export const promoteFeedback = internalAction({
  args: {
    feedbackId: v.id("feedback"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args): Promise<GithubIssueRef> => {
    const { feedbackId } = args;
    const prepared = await preparePromotion(ctx, args);
    if ("linked" in prepared) {
      return prepared.linked;
    }
    const attempt = await ctx.runMutation(
      internal.integrations.github.promotion.attempt.begin,
      { feedbackId }
    );
    if (attempt.linked) {
      return attempt.linked;
    }
    try {
      const { context } = prepared;
      const issue = await ensureRemoteIssue(ctx, context, attempt.lookSince);
      return await linkRemoteIssue(ctx, context, issue);
    } catch (error) {
      await ctx.runMutation(
        internal.integrations.github.promotion.attempt.giveUp,
        { feedbackId }
      );
      throw error;
    }
  },
});

export const getCloseContext = internalQuery({
  args: { issueId: v.id("githubIssues") },
  handler: async (ctx, args) => {
    const issue = await ctx.db.get(args.issueId);
    if (!issue) {
      return null;
    }
    const connection = await ctx.db.get(issue.githubConnectionId);
    if (!connection?.repositoryFullName) {
      return null;
    }
    return {
      installationId: connection.installationId,
      issue,
      repositoryFullName: connection.repositoryFullName,
    };
  },
});

export const markIssueClosed = internalMutation({
  args: { issueId: v.id("githubIssues") },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.patch(args.issueId, {
      githubClosedAt: now,
      lastSyncedAt: now,
      state: "closed",
    });
  },
});

export const closeIssue = internalAction({
  args: {
    issueId: v.id("githubIssues"),
    stateReason: v.union(v.literal("completed"), v.literal("not_planned")),
  },
  handler: async (ctx, args): Promise<void> => {
    const context = await ctx.runQuery(
      internal.integrations.github.issue_promote.getCloseContext,
      { issueId: args.issueId }
    );
    if (!context || context.issue.state === "closed") {
      return;
    }
    const { token } = await ctx.runAction(
      internal.integrations.github.node_actions.getInstallationTokenInternal,
      { installationId: context.installationId }
    );
    const response = await fetch(
      `${GITHUB_API_URL}/repos/${context.repositoryFullName}/issues/${context.issue.githubIssueNumber}`,
      {
        body: JSON.stringify({
          state: "closed",
          state_reason: args.stateReason,
        }),
        headers: githubApiHeaders(token),
        method: "PATCH",
      }
    );
    if (!response.ok) {
      throw new Error(
        `Failed to close GitHub issue: ${response.status} ${await response.text()}`
      );
    }
    await ctx.runMutation(
      internal.integrations.github.issue_promote.markIssueClosed,
      { issueId: args.issueId }
    );
  },
});
