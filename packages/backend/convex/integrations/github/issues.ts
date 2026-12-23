import { v } from "convex/values";
import { query } from "../../_generated/server";
import { tagColorValidator } from "../../feedback/tag_colors";
import { isOrgMemberViewer } from "../../shared/access";
import { storedRow } from "../../shared/stored_row";
import { feedbackStatus, githubSyncStatus } from "../../shared/validators";
import { findGithubConnection } from "./find_connection";
import { githubFailure, readGithubFailure } from "./github_failure";
import { githubTables, promoteTrigger } from "./tableFields";

export const getLabelMappings = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return [];
    }

    const connection = await findGithubConnection(ctx, args.organizationId);

    if (!connection) {
      return [];
    }

    const mappings = await ctx.db
      .query("githubLabelMappings")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connection._id)
      )
      .collect();

    // Enrich with tag names
    const enrichedMappings = await Promise.all(
      mappings.map(async (mapping) => {
        const tag = mapping.targetTagId
          ? await ctx.db.get(mapping.targetTagId)
          : null;

        return {
          ...mapping,
          tagColor: tag?.color,
          tagName: tag?.name,
        };
      })
    );

    return enrichedMappings;
  },
  returns: v.array(
    storedRow("githubLabelMappings", githubTables.githubLabelMappings).extend({
      tagColor: v.optional(tagColorValidator),
      tagName: v.optional(v.string()),
    })
  ),
});

export const getIssueSyncStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }

    const connection = await findGithubConnection(ctx, args.organizationId);

    if (!connection) {
      return {
        autoSync: false,
        isEnabled: false,
        lastSyncAt: undefined,
        lastSyncStatus: undefined,
        mappingsCount: 0,
        promoteStatus: undefined,
        promoteTrigger: "manual" as const,
        syncedIssuesCount: 0,
      };
    }

    // Count mappings
    const mappings = await ctx.db
      .query("githubLabelMappings")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connection._id)
      )
      .collect();

    // Count synced issues
    const issues = await ctx.db
      .query("githubIssues")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connection._id)
      )
      .collect();

    return {
      autoSync: connection.autoSyncIssues ?? false,
      importedCount: issues.filter((i) => i.refletFeedbackId).length,
      isEnabled: connection.issuesSyncEnabled ?? false,
      lastSyncAt: connection.lastIssuesSyncAt,
      lastSyncError: readGithubFailure(connection.lastIssuesSyncError),
      lastSyncStatus: connection.lastIssuesSyncStatus,
      mappingsCount: mappings.length,
      promoteStatus: connection.promoteStatus,
      promoteTrigger: connection.promoteTrigger ?? "manual",
      syncedIssuesCount: issues.length,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      autoSync: v.boolean(),
      importedCount: v.optional(v.number()),
      isEnabled: v.boolean(),
      lastSyncAt: v.optional(v.number()),
      lastSyncError: v.optional(githubFailure),
      lastSyncStatus: v.optional(githubSyncStatus),
      mappingsCount: v.number(),
      promoteStatus: v.optional(feedbackStatus),
      promoteTrigger,
      syncedIssuesCount: v.number(),
    })
  ),
});
