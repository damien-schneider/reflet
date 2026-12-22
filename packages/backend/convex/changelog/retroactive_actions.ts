"use node";

import { v } from "convex/values";
import { z } from "zod";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { internalAction } from "../_generated/server";
import { GITHUB_API_URL } from "../integrations/github/github_constants";
import type { CommitFetch } from "./retroactive_pipeline/fetch_commits";
import {
  fetchCommitsByTags,
  fetchCommitsByTime,
} from "./retroactive_pipeline/fetch_commits";
import {
  fetchAllTags,
  fetchGitHub,
  getErrorMessage,
  githubBranchExists,
} from "./retroactive_pipeline/github";
import {
  loadActiveJob,
  reportProgress,
} from "./retroactive_pipeline/job_state";
import { sortTagsNewestFirst } from "./source";

const repositorySchema = z.object({ default_branch: z.string() });

/** The connected repository and a token that can read it. */
async function openRepository(
  ctx: ActionCtx,
  job: Doc<"retroactiveJobs">
): Promise<{ repoFullName: string; token: string }> {
  const connection = await ctx.runQuery(
    internal.integrations.github.queries.getConnectionInternal,
    { organizationId: job.organizationId }
  );
  if (!connection?.repositoryFullName) {
    throw new Error("No GitHub repository connected");
  }
  const { token } = await ctx.runAction(
    internal.integrations.github.node_actions.getInstallationTokenInternal,
    { installationId: connection.installationId }
  );
  return { repoFullName: connection.repositoryFullName, token };
}

/**
 * Phase 1: fetch every tag of the connected repository.
 */
export const fetchTagsPhase = internalAction({
  args: { jobId: v.id("retroactiveJobs") },
  handler: async (ctx, args) => {
    const job = await loadActiveJob(ctx, args.jobId);
    if (!job) {
      return;
    }

    try {
      await reportProgress(ctx, args.jobId, {
        currentStep: "Fetching tags...",
        status: "fetching_tags",
      });
      const { repoFullName, token } = await openRepository(ctx, job);
      const tags = sortTagsNewestFirst(await fetchAllTags(token, repoFullName));

      await reportProgress(ctx, args.jobId, {
        currentStep: `Found ${tags.length} version tags`,
        tags,
        totalTags: tags.length,
      });
      await ctx.scheduler.runAfter(
        0,
        internal.changelog.retroactive_actions.fetchCommitsPhase,
        { jobId: args.jobId }
      );
    } catch (error) {
      await reportProgress(ctx, args.jobId, {
        error: `Failed to fetch tags: ${getErrorMessage(error)}`,
        status: "error",
      });
    }
  },
});

/**
 * The job's branch wins when it still exists; a stale one falls back to the
 * repo default. Doubles as the access check: a token that cannot read the repo
 * fails here with a clearer message than a later 404 on the commits endpoint.
 */
async function resolveEffectiveBranch(
  token: string,
  repoFullName: string,
  targetBranch: string
): Promise<string> {
  let defaultBranch: string;
  try {
    const { data } = await fetchGitHub(
      `${GITHUB_API_URL}/repos/${repoFullName}`,
      token,
      repositorySchema
    );
    defaultBranch = data.default_branch;
  } catch (repoError) {
    throw new Error(
      `GitHub App cannot access ${repoFullName}. Check that the repository is included in the App’s repository access settings. Error: ${getErrorMessage(repoError)}`
    );
  }

  if (await githubBranchExists(token, repoFullName, targetBranch)) {
    return targetBranch;
  }
  console.warn(
    `[retroactive] Branch "${targetBranch}" not found in ${repoFullName}, using default "${defaultBranch}"`
  );
  return defaultBranch;
}

async function fetchCommitBatch(
  ctx: ActionCtx,
  job: Doc<"retroactiveJobs">,
  cursor: number | undefined
): Promise<void> {
  const { repoFullName, token } = await openRepository(ctx, job);
  const branch = await resolveEffectiveBranch(
    token,
    repoFullName,
    job.targetBranch
  );
  const batch: CommitFetch = {
    cursor,
    jobId: job._id,
    previouslyFetched: job.fetchedCommits ?? 0,
    repoFullName,
    tags: job.tags ?? [],
    token,
  };

  // "auto" and "weekly" always fetch by time — tag comparison breaks when
  // two tags share no common ancestor, e.g. after a force push
  const useTagStrategy =
    job.groupingStrategy === "tags" && batch.tags.length > 1;
  if (!useTagStrategy) {
    await fetchCommitsByTime(ctx, batch, branch);
    return;
  }

  const fetched = await fetchCommitsByTags(ctx, batch);
  if (fetched === 0 && !cursor) {
    console.warn(
      "[retroactive] Tag-based fetching produced 0 commits, falling back to time-based fetching"
    );
    await fetchCommitsByTime(ctx, { ...batch, previouslyFetched: 0 }, branch);
  }
}

/**
 * Phase 2: fetch commits, grouped either by tag pairs or by time window.
 */
export const fetchCommitsPhase = internalAction({
  args: {
    cursor: v.optional(v.number()),
    jobId: v.id("retroactiveJobs"),
  },
  handler: async (ctx, args) => {
    const job = await loadActiveJob(ctx, args.jobId);
    if (!job) {
      return;
    }

    try {
      await reportProgress(ctx, args.jobId, {
        currentStep: "Fetching commits...",
        status: "fetching_commits",
      });
      await fetchCommitBatch(ctx, job, args.cursor);
    } catch (error) {
      await reportProgress(ctx, args.jobId, {
        error: `Failed to fetch commits: ${getErrorMessage(error)}`,
        status: "error",
      });
    }
  },
});
