import { v } from "convex/values";
import { z } from "zod";
import { internalAction } from "../../_generated/server";
import { GITHUB_API_URL, githubApiHeaders } from "./github_constants";

const branchesSchema = z.array(
  z.object({ name: z.string(), protected: z.boolean() })
);

/**
 * Fetch branches from a GitHub repository
 * Used by the setup wizard to let users pick a target branch
 */
export const fetchBranches = internalAction({
  args: {
    installationToken: v.string(),
    repositoryFullName: v.string(),
  },
  handler: async (_ctx, args) => {
    const response = await fetch(
      `${GITHUB_API_URL}/repos/${args.repositoryFullName}/branches?per_page=100`,
      { headers: githubApiHeaders(args.installationToken) }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch branches: ${response.statusText}`);
    }

    const branches = branchesSchema.parse(await response.json());
    return branches.map((branch) => ({
      isProtected: branch.protected,
      name: branch.name,
    }));
  },
  returns: v.array(v.object({ isProtected: v.boolean(), name: v.string() })),
});
