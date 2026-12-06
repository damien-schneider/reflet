import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
  feedbackStatus,
  githubConnectionStatus,
  githubSyncStatus,
  websiteReferenceStatus,
} from "../../shared/validators";

export const promoteTrigger = v.union(
  v.literal("manual"),
  v.literal("on_status"),
  v.literal("on_create")
);

export const accessibleRepository = v.object({
  fullName: v.string(),
  id: v.string(),
});

export const githubTables = {
  githubConnections: defineTable({
    accessibleRepositories: v.optional(v.array(accessibleRepository)),
    accountAvatarUrl: v.optional(v.string()),
    accountLogin: v.string(),
    accountType: v.union(v.literal("user"), v.literal("organization")),
    autoSyncIssues: v.optional(v.boolean()),
    autoSyncReleases: v.optional(v.boolean()),
    createdAt: v.number(),
    installationId: v.string(),
    issuesSyncEnabled: v.optional(v.boolean()),
    lastIssuesSyncAt: v.optional(v.number()),
    lastIssuesSyncError: v.optional(v.string()),
    lastIssuesSyncStatus: v.optional(githubSyncStatus),
    lastSyncAt: v.optional(v.number()),
    lastSyncError: v.optional(v.string()),
    lastSyncStatus: v.optional(githubSyncStatus),
    linkedByUserId: v.optional(v.string()),
    organizationId: v.id("organizations"),
    promoteStatus: v.optional(feedbackStatus),
    promoteTrigger: v.optional(promoteTrigger),
    repositoryDefaultBranch: v.optional(v.string()),
    repositoryFullName: v.optional(v.string()),
    repositoryId: v.optional(v.string()),
    status: githubConnectionStatus,
    updatedAt: v.number(),
    /** Why Reflet could not delete its webhook from a repository it left. */
    webhookCleanupError: v.optional(v.string()),
    webhookId: v.optional(v.string()),
    webhookSecret: v.optional(v.string()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_installation", ["installationId"])
    .index("by_installation_repository", ["installationId", "repositoryId"]),

  githubIssues: defineTable({
    body: v.optional(v.string()),
    githubAssignees: v.optional(v.array(v.string())),
    githubAuthor: v.optional(v.string()),
    githubAuthorAvatarUrl: v.optional(v.string()),
    githubClosedAt: v.optional(v.number()),
    githubConnectionId: v.id("githubConnections"),
    githubCreatedAt: v.number(),
    githubIssueId: v.string(),
    githubIssueNumber: v.number(),
    githubLabels: v.array(v.string()),
    githubMilestone: v.optional(v.string()),
    githubUpdatedAt: v.number(),
    htmlUrl: v.string(),
    lastSyncedAt: v.number(),
    organizationId: v.id("organizations"),
    refletFeedbackId: v.optional(v.id("feedback")),
    state: v.union(v.literal("open"), v.literal("closed")),
    title: v.string(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_connection", ["githubConnectionId"])
    .index("by_github_issue_id", ["githubConnectionId", "githubIssueId"])
    .index("by_github_issue_number", [
      "githubConnectionId",
      "githubIssueNumber",
    ])
    .index("by_reflet_feedback", ["refletFeedbackId"]),

  githubLabelMappings: defineTable({
    autoSync: v.boolean(),
    createdAt: v.number(),
    defaultStatus: v.optional(feedbackStatus),
    githubConnectionId: v.id("githubConnections"),
    githubLabelColor: v.optional(v.string()),
    githubLabelName: v.string(),
    organizationId: v.id("organizations"),
    syncClosedIssues: v.optional(v.boolean()),
    targetTagId: v.optional(v.id("tags")),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_connection", ["githubConnectionId"])
    .index("by_connection_label", ["githubConnectionId", "githubLabelName"]),

  githubReleases: defineTable({
    body: v.optional(v.string()),
    createdAt: v.number(),
    githubConnectionId: v.id("githubConnections"),
    githubReleaseId: v.string(),
    htmlUrl: v.string(),
    isDraft: v.boolean(),
    isPrerelease: v.boolean(),
    lastSyncedAt: v.number(),
    name: v.optional(v.string()),
    organizationId: v.id("organizations"),
    publishedAt: v.optional(v.number()),
    refletReleaseId: v.optional(v.id("releases")),
    tagName: v.string(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_org_tag", ["organizationId", "tagName"])
    .index("by_reflet_release", ["refletReleaseId"])
    .index("by_connection", ["githubConnectionId"])
    .index("by_github_release_id", ["githubConnectionId", "githubReleaseId"]),

  userGithubConnections: defineTable({
    accountAvatarUrl: v.optional(v.string()),
    accountLogin: v.string(),
    accountType: v.union(v.literal("user"), v.literal("organization")),
    createdAt: v.number(),
    installationId: v.string(),
    status: githubConnectionStatus,
    updatedAt: v.number(),
    userId: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_installation", ["installationId"]),

  websiteReferences: defineTable({
    createdAt: v.number(),
    description: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
    lastFetchedAt: v.optional(v.number()),
    organizationId: v.id("organizations"),
    scrapedContent: v.optional(v.string()),
    status: websiteReferenceStatus,
    title: v.optional(v.string()),
    updatedAt: v.number(),
    url: v.string(),
  }).index("by_organization", ["organizationId"]),
};
