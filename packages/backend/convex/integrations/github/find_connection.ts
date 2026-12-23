import { ConvexError } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/** A workspace has one GitHub connection at most. */
export const CONNECT_GITHUB_FIRST = "Connect GitHub first.";

export async function findGithubConnection(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"githubConnections"> | null> {
  return await ctx.db
    .query("githubConnections")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .first();
}

/** For what a person asks for: without a connection there is nothing to do. */
export async function requireGithubConnection(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"githubConnections">> {
  const connection = await findGithubConnection(ctx, organizationId);
  if (!connection) {
    throw new ConvexError(CONNECT_GITHUB_FIRST);
  }
  return connection;
}
