import { v } from "convex/values";
import { internalQuery, query } from "../../_generated/server";
import { isOrgMemberViewer } from "../../shared/access";

/**
 * Get GitHub connection for an organization
 */
export const getConnection = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

    if (!connection) {
      return null;
    }

    // webhookSecret verifies inbound GitHub payloads; accessibleRepositories
    // lists the connector's private repos — both server-side only
    const { accessibleRepositories, webhookSecret, ...safeConnection } =
      connection;
    return safeConnection;
  },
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

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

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
});

export const getConnectionStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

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
      lastSyncError: connection.lastSyncError,
      lastSyncStatus: connection.lastSyncStatus,
      linkedByUserId: connection.linkedByUserId,
      repositoryFullName: connection.repositoryFullName,
      webhookCleanupError: connection.webhookCleanupError,
    };
  },
});

export const getReleaseSyncStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return { githubOnly: [], refletOnly: [], synced: [] };
    }

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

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

    const githubOnly = githubReleases
      .filter((gr) => !(gr.isDraft || gr.refletReleaseId))
      .map((gr) => ({
        _id: gr._id,
        createdAt: gr.createdAt,
        githubReleaseId: gr.githubReleaseId,
        htmlUrl: gr.htmlUrl,
        name: gr.name,
        publishedAt: gr.publishedAt,
        tagName: gr.tagName,
      }));

    const refletOnly = refletReleases
      .filter((r) => r.publishedAt && !r.githubReleaseId && !r.syncedFromGithub)
      .map((r) => ({
        _id: r._id,
        githubPushError: r.githubPushError,
        githubPushErrorType: r.githubPushErrorType,
        githubPushStatus: r.githubPushStatus,
        publishedAt: r.publishedAt,
        title: r.title,
        version: r.version,
      }));

    const synced = refletReleases
      .filter((r) => r.githubReleaseId)
      .map((r) => ({
        _id: r._id,
        githubHtmlUrl: r.githubHtmlUrl,
        githubReleaseId: r.githubReleaseId,
        publishedAt: r.publishedAt,
        title: r.title,
        version: r.version,
      }));

    return { githubOnly, refletOnly, synced };
  },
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
    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

    return connection;
  },
});

export const getReleasePushContext = internalQuery({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      return null;
    }
    const organization = await ctx.db.get(release.organizationId);
    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", release.organizationId)
      )
      .first();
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
});
