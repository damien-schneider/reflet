import { v } from "convex/values";
import { z } from "zod";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalAction, internalMutation } from "../../_generated/server";
import { roomForRequests } from "../../billing/requests/room";
import { GITHUB_API_URL, githubApiHeaders } from "./github_constants";
import { githubRefusal } from "./github_failure";
import { feedbackIdFromIssueBody } from "./issue_body";
import {
  findMatchingMapping,
  importIssueAsFeedback,
  listConnectionMappings,
} from "./issue_import";
import { syncedIssue } from "./issue_sync";
import { attachIssueToFeedback } from "./promotion/linked_issue";

export const githubLabel = v.object({
  color: v.string(),
  description: v.union(v.null(), v.string()),
  id: v.string(),
  name: v.string(),
});

const githubLabelsResponse = z.array(
  z.object({
    color: z.string(),
    description: z.string().nullable(),
    id: z.number(),
    name: z.string(),
  })
);
const githubIssuesResponse = z.array(
  z.object({
    assignees: z.array(z.object({ login: z.string() })),
    body: z.string().nullable(),
    closed_at: z.string().nullable(),
    created_at: z.string(),
    html_url: z.url(),
    id: z.number(),
    labels: z.array(z.object({ color: z.string(), name: z.string() })),
    milestone: z.object({ title: z.string() }).nullable(),
    number: z.number(),
    pull_request: z.unknown().optional(),
    state: z.enum(["open", "closed"]),
    state_reason: z.string().nullable().optional(),
    title: z.string(),
    updated_at: z.string(),
    user: z.object({ avatar_url: z.url(), login: z.string() }).nullable(),
  })
);

export const fetchIssues = internalAction({
  args: {
    installationToken: v.string(),
    labels: v.optional(v.string()), // Comma-separated list of labels
    perPage: v.optional(v.number()),
    repositoryFullName: v.string(),
    state: v.optional(
      v.union(v.literal("open"), v.literal("closed"), v.literal("all"))
    ),
  },
  handler: async (_ctx, args) => {
    const params = new URLSearchParams();
    params.set("state", args.state ?? "open");
    params.set("per_page", String(args.perPage ?? 100));
    if (args.labels) {
      params.set("labels", args.labels);
    }

    const response = await fetch(
      `${GITHUB_API_URL}/repos/${args.repositoryFullName}/issues?${params.toString()}`,
      { headers: githubApiHeaders(args.installationToken) }
    );

    if (!response.ok) {
      throw await githubRefusal(response, "reading issues");
    }

    const issues = githubIssuesResponse.parse(await response.json());

    const actualIssues = issues.filter((issue) => !issue.pull_request);

    return actualIssues.map((issue) => ({
      body: issue.body ?? undefined,
      githubAssignees: issue.assignees.map((a) => a.login),
      githubAuthor: issue.user?.login,
      githubAuthorAvatarUrl: issue.user?.avatar_url,
      githubClosedAt: issue.closed_at
        ? new Date(issue.closed_at).getTime()
        : undefined,
      githubCreatedAt: new Date(issue.created_at).getTime(),
      githubIssueId: String(issue.id),
      githubIssueNumber: issue.number,
      githubLabels: issue.labels.map((l) => l.name),
      githubMilestone: issue.milestone?.title,
      githubUpdatedAt: new Date(issue.updated_at).getTime(),
      htmlUrl: issue.html_url,
      state: issue.state,
      stateReason: issue.state_reason ?? undefined,
      title: issue.title,
    }));
  },
  returns: v.array(syncedIssue),
});

export const fetchLabels = internalAction({
  args: {
    installationToken: v.string(),
    repositoryFullName: v.string(),
  },
  handler: async (_ctx, args) => {
    const response = await fetch(
      `${GITHUB_API_URL}/repos/${args.repositoryFullName}/labels?per_page=100`,
      { headers: githubApiHeaders(args.installationToken) }
    );

    if (!response.ok) {
      throw await githubRefusal(response, "reading labels");
    }

    const labels = githubLabelsResponse.parse(await response.json());

    return labels.map((label) => ({
      color: label.color,
      description: label.description,
      id: String(label.id),
      name: label.name,
    }));
  },
  returns: v.array(githubLabel),
});

async function linkPromotedFeedback(
  ctx: MutationCtx,
  issue: Doc<"githubIssues">
): Promise<boolean> {
  const marker = feedbackIdFromIssueBody(issue.body);
  const feedbackId = marker ? ctx.db.normalizeId("feedback", marker) : null;
  const feedback = feedbackId ? await ctx.db.get(feedbackId) : null;
  if (!feedback || feedback.organizationId !== issue.organizationId) {
    return false;
  }
  if (!feedback.githubIssueId) {
    await attachIssueToFeedback(ctx, feedback, issue);
  }
  return true;
}

/** Runs on every GitHub event for an issue not yet linked to feedback, so a label added later still imports it. */
export const autoImportIssueToFeedback = internalMutation({
  args: { issueId: v.id("githubIssues") },
  handler: async (ctx, args) => {
    const issue = await ctx.db.get(args.issueId);
    if (!issue || issue.refletFeedbackId) {
      return null;
    }
    if (await linkPromotedFeedback(ctx, issue)) {
      return null;
    }

    const connection = await ctx.db.get(issue.githubConnectionId);
    if (!(connection?.issuesSyncEnabled && connection.autoSyncIssues)) {
      return null;
    }

    const mappings = await listConnectionMappings(ctx, connection._id);
    const mapping = findMatchingMapping(
      issue,
      mappings.filter((candidate) => candidate.autoSync)
    );
    if (mapping && (await roomForRequests(ctx, issue.organizationId)) > 0) {
      await importIssueAsFeedback(ctx, issue, mapping);
    }
    return null;
  },
  returns: v.null(),
});
