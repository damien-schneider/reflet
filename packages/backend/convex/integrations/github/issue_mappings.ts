import { v } from "convex/values";
import { internalMutation, mutation } from "../../_generated/server";
import { roomForRequests } from "../../billing/requests/room";
import { requireOrgAdmin } from "../../shared/access";
import { goneError } from "../../shared/gone";
import { requireGithubConnection } from "./find_connection";
import {
  findMatchingMapping,
  importIssueAsFeedback,
  listConnectionMappings,
} from "./issue_import";

export const upsertLabelMapping = mutation({
  args: {
    autoSync: v.boolean(),
    defaultStatus: v.optional(
      v.union(
        v.literal("open"),
        v.literal("under_review"),
        v.literal("planned"),
        v.literal("in_progress"),
        v.literal("completed"),
        v.literal("closed")
      )
    ),
    githubLabelColor: v.optional(v.string()),
    githubLabelName: v.string(),
    organizationId: v.id("organizations"),
    syncClosedIssues: v.optional(v.boolean()),
    targetTagId: v.optional(v.id("tags")),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "configure label mappings");

    const connection = await requireGithubConnection(ctx, args.organizationId);

    if (args.targetTagId) {
      const targetTag = await ctx.db.get(args.targetTagId);
      if (targetTag?.organizationId !== args.organizationId) {
        throw goneError("tag");
      }
    }

    const now = Date.now();

    const existing = await ctx.db
      .query("githubLabelMappings")
      .withIndex("by_connection_label", (q) =>
        q
          .eq("githubConnectionId", connection._id)
          .eq("githubLabelName", args.githubLabelName)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        autoSync: args.autoSync,
        defaultStatus: args.defaultStatus,
        githubLabelColor: args.githubLabelColor,
        syncClosedIssues: args.syncClosedIssues,
        targetTagId: args.targetTagId,
        updatedAt: now,
      });
      return existing._id;
    }

    const mappingId = await ctx.db.insert("githubLabelMappings", {
      autoSync: args.autoSync,
      createdAt: now,
      defaultStatus: args.defaultStatus,
      githubConnectionId: connection._id,
      githubLabelColor: args.githubLabelColor,
      githubLabelName: args.githubLabelName,
      organizationId: args.organizationId,
      syncClosedIssues: args.syncClosedIssues,
      targetTagId: args.targetTagId,
      updatedAt: now,
    });

    return mappingId;
  },
  returns: v.id("githubLabelMappings"),
});

export const deleteLabelMapping = mutation({
  args: {
    mappingId: v.id("githubLabelMappings"),
  },
  handler: async (ctx, args) => {
    const mapping = await ctx.db.get(args.mappingId);
    if (!mapping) {
      throw goneError("label");
    }

    await requireOrgAdmin(ctx, mapping.organizationId, "delete label mappings");

    await ctx.db.delete(args.mappingId);
    return true;
  },
  returns: v.boolean(),
});

/**
 * Manual "Sync issues now": every mapping imports, as far as the plan has room.
 * A mapping's autoSync only governs webhook-driven imports.
 */
export const autoImportIssuesByLabel = internalMutation({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const connection = await requireGithubConnection(ctx, args.organizationId);
    if (!connection.issuesSyncEnabled) {
      return { imported: 0 };
    }

    const mappings = await listConnectionMappings(ctx, connection._id);
    if (mappings.length === 0) {
      return { imported: 0 };
    }

    const issues = await ctx.db
      .query("githubIssues")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connection._id)
      )
      .collect();

    const room = await roomForRequests(ctx, args.organizationId);
    let imported = 0;
    for (const issue of issues) {
      const mapping = issue.refletFeedbackId
        ? undefined
        : findMatchingMapping(issue, mappings);
      if (mapping && imported < room) {
        await importIssueAsFeedback(ctx, issue, mapping);
        imported++;
      }
    }

    return { imported };
  },
  returns: v.object({ imported: v.number() }),
});
