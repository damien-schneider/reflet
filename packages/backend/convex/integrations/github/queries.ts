import { v } from "convex/values";
import { internalQuery, query } from "../../_generated/server";
import { changelogTables } from "../../changelog/tableFields";
import { organizationTables } from "../../organizations/tableFields";
import { isOrgMemberViewer } from "../../shared/access";
import { storedRow } from "../../shared/stored_row";
import { githubSyncStatus } from "../../shared/validators";
import { findGithubConnection } from "./find_connection";
import { githubFailure, readGithubFailure } from "./github_failure";
import { groupBySync, releasesBySync } from "./release_sync_state";
import { githubTables } from "./tableFields";

const githubConnectionRow = storedRow(
  "githubConnections",
  githubTables.githubConnections
);

/**
 * Get GitHub connection for an organization
 */
export const getConnection = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }

    const connection = await findGithubConnection(ctx, args.organizationId);

    if (!connection) {
      return null;
    }

    // webhookSecret verifies inbound GitHub payloads; accessibleRepositories
    // lists the connector's private repos — both server-side only
    const { accessibleRepositories, webhookSecret, ...safeConnection } =
      connection;
    return safeConnection;
  },
  returns: v.union(
    v.null(),
    githubConnectionRow.omit("accessibleRepositories", "webhookSecret")
  ),
});

/**
 * List synced GitHub releases for an organization
 */
export const listGithubReleases = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return [];
    }

    const connection = await findGithubConnection(ctx, args.organizationId);

    if (!connection) {
      return [];
    }

    const releases = await ctx.db
      .query("githubReleases")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connection._id)
      )
      .collect();

    releases.sort(
      (a, b) => (b.publishedAt || b.createdAt) - (a.publishedAt || a.createdAt)
    );

    return releases;
  },
  returns: v.array(storedRow("githubReleases", githubTables.githubReleases)),
});

export const getConnectionStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }

    const connection = await findGithubConnection(ctx, args.organizationId);

    if (!connection) {
      return {
        autoSyncEnabled: false,
        hasRepository: false,
        hasWebhook: false,
        isConnected: false,
      };
    }

    return {
      accountAvatarUrl: connection.accountAvatarUrl,
      accountLogin: connection.accountLogin,
      autoSyncEnabled: Boolean(connection.autoSyncReleases),
      hasRepository: Boolean(connection.repositoryId),
      hasWebhook: Boolean(connection.webhookId),
      isConnected: connection.status === "connected",
      isOwnerLeft: connection.status === "owner_left",
      lastSyncAt: connection.lastSyncAt,
      lastSyncError: readGithubFailure(connection.lastSyncError),
      lastSyncStatus: connection.lastSyncStatus,
      linkedByUserId: connection.linkedByUserId,
      repositoryFullName: connection.repositoryFullName,
      webhookCleanupError: connection.webhookCleanupError,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      accountAvatarUrl: v.optional(v.string()),
      accountLogin: v.optional(v.string()),
      autoSyncEnabled: v.boolean(),
      hasRepository: v.boolean(),
      hasWebhook: v.boolean(),
      isConnected: v.boolean(),
      isOwnerLeft: v.optional(v.boolean()),
      lastSyncAt: v.optional(v.number()),
      lastSyncError: v.optional(githubFailure),
      lastSyncStatus: v.optional(githubSyncStatus),
      linkedByUserId: v.optional(v.string()),
      repositoryFullName: v.optional(v.string()),
      webhookCleanupError: v.optional(v.string()),
    })
  ),
});

export const getReleaseSyncStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return { githubOnly: [], refletOnly: [], synced: [] };
    }

    const connection = await findGithubConnection(ctx, args.organizationId);

    if (!connection) {
      return { githubOnly: [], refletOnly: [], synced: [] };
    }

    const githubReleases = await ctx.db
      .query("githubReleases")
      .withIndex("by_connection", (q) =>
        q.eq("githubConnectionId", connection._id)
      )
      .collect();

    const refletReleases = await ctx.db
      .query("releases")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return groupBySync(githubReleases, refletReleases);
  },
  returns: releasesBySync,
});

/**
 * Get a user's GitHub connection by userId
 */
export const getUserGithubConnection = internalQuery({
  args: { userId: v.string() },
  handler: async (ctx, args) =>
    await ctx.db
      .query("userGithubConnections")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first(),
  returns: v.union(
    v.object({
      _creationTime: v.number(),
      _id: v.id("userGithubConnections"),
      accountAvatarUrl: v.optional(v.string()),
      accountLogin: v.string(),
      accountType: v.union(v.literal("user"), v.literal("organization")),
      createdAt: v.number(),
      installationId: v.string(),
      status: v.union(
        v.literal("connected"),
        v.literal("pending"),
        v.literal("error"),
        v.literal("owner_left")
      ),
      updatedAt: v.number(),
      userId: v.string(),
    }),
    v.null()
  ),
});

export const getConnectionForRepository = internalQuery({
  args: { installationId: v.string(), repositoryId: v.string() },
  handler: async (ctx, args) => {
    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_installation_repository", (q) =>
        q
          .eq("installationId", args.installationId)
          .eq("repositoryId", args.repositoryId)
      )
      .first();
    if (!connection) {
      return null;
    }
    return {
      _id: connection._id,
      organizationId: connection.organizationId,
      webhookSecret: connection.webhookSecret,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("githubConnections"),
      organizationId: v.id("organizations"),
      webhookSecret: v.optional(v.string()),
    })
  ),
});

/**
 * Internal query to get GitHub connection for an organization
 */
export const getConnectionInternal = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const connection = await findGithubConnection(ctx, args.organizationId);

    return connection;
  },
  returns: v.union(v.null(), githubConnectionRow),
});

export const getReleasePushContext = internalQuery({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      return null;
    }
    const organization = await ctx.db.get(release.organizationId);
    const connection = await findGithubConnection(ctx, release.organizationId);
    const sourceSnapshot = await ctx.db
      .query("releaseCommits")
      .withIndex("by_release", (q) => q.eq("releaseId", release._id))
      .first();
    return {
      connection,
      headSha: sourceSnapshot?.headSha,
      organization,
      release,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      connection: v.union(v.null(), githubConnectionRow),
      headSha: v.optional(v.string()),
      organization: v.union(
        v.null(),
        storedRow("organizations", organizationTables.organizations)
      ),
      release: storedRow("releases", changelogTables.releases),
    })
  ),
});
