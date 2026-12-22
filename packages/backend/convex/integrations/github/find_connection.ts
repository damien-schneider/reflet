import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/** A workspace has one GitHub connection at most. */
export async function findGithubConnection(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"githubConnections"> | null> {
  return await ctx.db
    .query("githubConnections")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .first();
}
