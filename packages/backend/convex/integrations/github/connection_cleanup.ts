import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { removeMirror } from "./release_mirror";

async function deleteConnectionIssues(
  ctx: MutationCtx,
  connectionId: Id<"githubConnections">
): Promise<void> {
  const issues = await ctx.db
    .query("githubIssues")
    .withIndex("by_connection", (q) => q.eq("githubConnectionId", connectionId))
    .collect();
  for (const issue of issues) {
    await ctx.db.delete(issue._id);
  }
}

/** Deletes a connection and every row keyed by it; feedback and releases keep their links to GitHub. */
export async function deleteConnectionCascade(
  ctx: MutationCtx,
  connectionId: Id<"githubConnections">
): Promise<void> {
  const releases = await ctx.db
    .query("githubReleases")
    .withIndex("by_connection", (q) => q.eq("githubConnectionId", connectionId))
    .collect();
  for (const release of releases) {
    await ctx.db.delete(release._id);
  }
  const mappings = await ctx.db
    .query("githubLabelMappings")
    .withIndex("by_connection", (q) => q.eq("githubConnectionId", connectionId))
    .collect();
  for (const mapping of mappings) {
    await ctx.db.delete(mapping._id);
  }
  await deleteConnectionIssues(ctx, connectionId);
  await ctx.db.delete(connectionId);
}

async function scheduleWebhookRemoval(
  ctx: MutationCtx,
  connection: Doc<"githubConnections">
): Promise<void> {
  const { repositoryFullName, webhookId } = connection;
  if (!(repositoryFullName && webhookId)) {
    return;
  }
  await ctx.scheduler.runAfter(
    0,
    internal.integrations.github.webhook_actions.removeReplacedWebhook,
    {
      connectionId: connection._id,
      installationId: connection.installationId,
      repositoryFullName,
      webhookId,
    }
  );
}

/**
 * Switching repositories drops what belonged to the old one: its issue and
 * release mirrors, its webhook (also deleted on GitHub), and its sync history.
 * Release auto-sync turns off because the new repository has no webhook until
 * the admin turns it on.
 */
export async function forgetPreviousRepository(
  ctx: MutationCtx,
  connection: Doc<"githubConnections">
): Promise<void> {
  const releases = await ctx.db
    .query("githubReleases")
    .withIndex("by_connection", (q) =>
      q.eq("githubConnectionId", connection._id)
    )
    .collect();
  for (const release of releases) {
    await removeMirror(ctx, release);
  }
  await deleteConnectionIssues(ctx, connection._id);
  await scheduleWebhookRemoval(ctx, connection);
  await ctx.db.patch(connection._id, {
    autoSyncReleases: false,
    lastIssuesSyncAt: undefined,
    lastIssuesSyncError: undefined,
    lastIssuesSyncStatus: undefined,
    lastSyncAt: undefined,
    lastSyncError: undefined,
    lastSyncStatus: undefined,
    webhookId: undefined,
    webhookSecret: undefined,
  });
}
