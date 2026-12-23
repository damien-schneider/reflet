/**
 * Repository read actions callable from the React client.
 * The installation token is minted and used server-side only — it never
 * reaches the browser.
 */

import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { action } from "../../_generated/server";
import { requireOrgAdminInAction } from "../../shared/action_access";
import { CONNECT_GITHUB_FIRST } from "./find_connection";
import { githubBranch } from "./release_actions";

interface RepoAccess {
  repositoryFullName: string;
  token: string;
}

async function requireRepoAccess(
  ctx: ActionCtx,
  organizationId: Id<"organizations">
): Promise<RepoAccess> {
  await requireOrgAdminInAction(
    ctx,
    organizationId,
    "browse the connected repository"
  );
  const connection = await ctx.runQuery(
    internal.integrations.github.queries.getConnectionInternal,
    { organizationId }
  );
  if (!connection) {
    throw new ConvexError(CONNECT_GITHUB_FIRST);
  }

  if (!connection.repositoryFullName) {
    throw new ConvexError("Pick a repository first.");
  }

  const { token } = await ctx.runAction(
    internal.integrations.github.node_actions.getInstallationTokenInternal,
    { installationId: connection.installationId }
  );

  return { repositoryFullName: connection.repositoryFullName, token };
}

export const listBranches = action({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args): Promise<Infer<typeof githubBranch>[]> => {
    const { repositoryFullName, token } = await requireRepoAccess(
      ctx,
      args.organizationId
    );

    return await ctx.runAction(
      internal.integrations.github.release_actions.fetchBranches,
      { installationToken: token, repositoryFullName }
    );
  },
  returns: v.array(githubBranch),
});
