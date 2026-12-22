import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation, mutation } from "../../_generated/server";
import { requireOrgAdmin } from "../../shared/access";
import { feedbackStatus } from "../../shared/validators";
import { promoteTrigger } from "./tableFields";
import { syncLinkedFeedback } from "./webhook_events";

export const toggleIssuesSync = mutation({
  args: {
    autoSync: v.optional(v.boolean()),
    enabled: v.boolean(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "configure issues sync");

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

    if (!connection) {
      throw new Error("No GitHub connection found");
    }

    await ctx.db.patch(connection._id, {
      autoSyncIssues: args.autoSync ?? args.enabled,
      issuesSyncEnabled: args.enabled,
      updatedAt: Date.now(),
    });

    return connection._id;
  },
});

export const setPromoteTrigger = mutation({
  args: {
    organizationId: v.id("organizations"),
    promoteStatus: v.optional(feedbackStatus),
    promoteTrigger,
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(
      ctx,
      args.organizationId,
      "configure issue promotion"
    );
    if (args.promoteTrigger === "on_status" && !args.promoteStatus) {
      throw new Error("Pick the status that creates the issue");
    }

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();
    if (!connection) {
      throw new Error("No GitHub connection found");
    }

    await ctx.db.patch(connection._id, {
      promoteStatus:
        args.promoteTrigger === "on_status" ? args.promoteStatus : undefined,
      promoteTrigger: args.promoteTrigger,
      updatedAt: Date.now(),
    });
    return connection._id;
  },
});

export const updateIssuesSyncStatus = internalMutation({
  args: {
    connectionId: v.id("githubConnections"),
    error: v.optional(v.string()),
    status: v.union(
      v.literal("idle"),
      v.literal("syncing"),
      v.literal("success"),
      v.literal("error")
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.connectionId, {
      lastIssuesSyncAt: Date.now(),
      lastIssuesSyncError: args.error,
      lastIssuesSyncStatus: args.status,
      updatedAt: Date.now(),
    });
  },
});

const syncedIssue = v.object({
  body: v.optional(v.string()),
  githubAssignees: v.optional(v.array(v.string())),
  githubAuthor: v.optional(v.string()),
  githubAuthorAvatarUrl: v.optional(v.string()),
  githubClosedAt: v.optional(v.number()),
  githubCreatedAt: v.number(),
  githubIssueId: v.string(),
  githubIssueNumber: v.number(),
  githubLabels: v.array(v.string()),
  githubMilestone: v.optional(v.string()),
  githubUpdatedAt: v.number(),
  htmlUrl: v.string(),
  state: v.union(v.literal("open"), v.literal("closed")),
  stateReason: v.optional(v.string()),
  title: v.string(),
});

async function saveSyncedIssue(
  ctx: MutationCtx,
  connection: Doc<"githubConnections">,
  issue: Infer<typeof syncedIssue>
): Promise<void> {
  const { stateReason, ...fields } = issue;
  const existing = await ctx.db
    .query("githubIssues")
    .withIndex("by_github_issue_id", (q) =>
      q
        .eq("githubConnectionId", connection._id)
        .eq("githubIssueId", issue.githubIssueId)
    )
    .first();
  if (!existing) {
    await ctx.db.insert("githubIssues", {
      ...fields,
      githubConnectionId: connection._id,
      lastSyncedAt: Date.now(),
      organizationId: connection.organizationId,
    });
    return;
  }
  await ctx.db.patch(existing._id, { ...fields, lastSyncedAt: Date.now() });
  // Only a change since the last sync moves the feedback, so a status set by hand in Reflet sticks.
  if (existing.refletFeedbackId && existing.state !== issue.state) {
    await syncLinkedFeedback(
      ctx,
      existing.refletFeedbackId,
      issue.state === "closed" ? "closed" : "reopened",
      {
        body: issue.body,
        number: issue.githubIssueNumber,
        state: issue.state,
        stateReason,
        title: issue.title,
      }
    );
  }
}

export const saveSyncedIssues = internalMutation({
  args: {
    issues: v.array(syncedIssue),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

    if (!connection) {
      throw new Error("No GitHub connection found");
    }

    for (const issue of args.issues) {
      await saveSyncedIssue(ctx, connection, issue);
    }

    const now = Date.now();
    await ctx.db.patch(connection._id, {
      lastIssuesSyncAt: now,
      lastIssuesSyncStatus: "success",
      updatedAt: now,
    });

    return { synced: args.issues.length };
  },
});
