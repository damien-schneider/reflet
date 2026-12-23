import { v } from "convex/values";
import { z } from "zod";
import { internal } from "../../_generated/api";
import { action, internalAction } from "../../_generated/server";
import { requireAuthUser } from "../../shared/access";
import { requireOrgAdminInAction } from "../../shared/action_access";
import { GITHUB_API_URL } from "./github_constants";
import { fetchAllPages } from "./github_pagination";
import { resolveUserInstallation } from "./user_access";

/**
 * Connects a GitHub App installation for the authenticated caller. Only the
 * caller's own GitHub token decides which installation and repositories they
 * reach — nothing about the installation is taken from the request.
 */
export const connectInstallation = action({
  args: {
    githubUserToken: v.string(),
    installationId: v.optional(v.string()),
    organizationId: v.optional(v.id("organizations")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    if (args.organizationId) {
      await requireOrgAdminInAction(
        ctx,
        args.organizationId,
        "connect GitHub to a workspace"
      );
    }

    const previousConnection = await ctx.runQuery(
      internal.integrations.github.queries.getUserGithubConnection,
      { userId: user._id }
    );
    const installation = await resolveUserInstallation(args.githubUserToken, {
      previousInstallationId: previousConnection?.installationId,
      requestedInstallationId: args.installationId,
    });
    if (!installation) {
      return { status: "needs_installation" as const };
    }

    const { accessibleRepositories, ...account } = installation;
    const userConnectionId = await ctx.runMutation(
      internal.integrations.github.installation_mutations.saveUserInstallation,
      { ...account, userId: user._id }
    );

    if (args.organizationId) {
      await ctx.runMutation(
        internal.integrations.github.installation_mutations.linkRepoToOrg,
        {
          accessibleRepositories,
          linkedByUserId: user._id,
          organizationId: args.organizationId,
          userGithubConnectionId: userConnectionId,
        }
      );
    }

    return { status: "connected" as const };
  },
  returns: v.union(
    v.object({ status: v.literal("connected") }),
    v.object({ status: v.literal("needs_installation") })
  ),
});

export const githubRepository = v.object({
  defaultBranch: v.string(),
  description: v.union(v.null(), v.string()),
  fullName: v.string(),
  id: v.string(),
  isPrivate: v.boolean(),
  name: v.string(),
});

const installationRepositoriesPageSchema = z.object({
  repositories: z.array(
    z.object({
      default_branch: z.string(),
      description: z.string().nullable(),
      full_name: z.string(),
      id: z.number(),
      name: z.string(),
      private: z.boolean(),
    })
  ),
});

export const fetchRepositories = internalAction({
  args: {
    installationToken: v.string(),
  },
  handler: async (_ctx, args) => {
    const repositories = await fetchAllPages(
      `${GITHUB_API_URL}/installation/repositories?per_page=100`,
      args.installationToken,
      (page) => installationRepositoriesPageSchema.parse(page).repositories
    );

    return repositories.map((repo) => ({
      defaultBranch: repo.default_branch,
      description: repo.description,
      fullName: repo.full_name,
      id: String(repo.id),
      isPrivate: repo.private,
      name: repo.name,
    }));
  },
  returns: v.array(githubRepository),
});
