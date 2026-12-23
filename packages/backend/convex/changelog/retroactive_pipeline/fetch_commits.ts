import { z } from "zod";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { GITHUB_API_URL } from "../../integrations/github/github_constants";
import type { GitTag } from "../source";
import {
  fetchComparedCommits,
  fetchGitHub,
  getErrorMessage,
  githubCommitSchema,
  TAG_PAIRS_PER_BATCH,
} from "./github";
import { groupCommitsByWeek } from "./grouping";
import { reportProgress, saveGroupCommits } from "./job_state";

export interface CommitFetch {
  /** Where the previous batch stopped: a tag pair, or a page of commits. */
  cursor: number | undefined;
  jobId: Id<"retroactiveJobs">;
  previouslyFetched: number;
  repoFullName: string;
  /** Newest first. */
  tags: GitTag[];
  token: string;
}

async function scheduleNextBatch(
  ctx: ActionCtx,
  jobId: Id<"retroactiveJobs">,
  cursor: number
): Promise<void> {
  await ctx.scheduler.runAfter(
    0,
    internal.changelog.retroactive_actions.fetchCommitsPhase,
    { cursor, jobId }
  );
}

async function scheduleGrouping(
  ctx: ActionCtx,
  jobId: Id<"retroactiveJobs">
): Promise<void> {
  await ctx.scheduler.runAfter(
    0,
    internal.changelog.retroactive_pipeline.group_phase.groupCommitsPhase,
    { jobId }
  );
}

/** Saves the commits between two tags. A pair GitHub cannot compare counts 0. */
async function saveTagPair(
  ctx: ActionCtx,
  fetch: CommitFetch,
  pair: { base: GitTag; head: GitTag }
): Promise<{ isSkipped: boolean; saved: number }> {
  const { base, head } = pair;
  try {
    const { commits } = await fetchComparedCommits({
      baseRef: base.sha,
      headSha: head.sha,
      repoFullName: fetch.repoFullName,
      token: fetch.token,
    });
    await saveGroupCommits(ctx, fetch.jobId, { commits, groupId: head.name });
    return { isSkipped: false, saved: commits.length };
  } catch (error) {
    console.warn(
      `[retroactive] Failed to compare ${base.name}...${head.name}: ${getErrorMessage(error)}`
    );
    return { isSkipped: true, saved: 0 };
  }
}

/**
 * Returns the total commit count, including commits fetched by earlier batches.
 * Schedules the next batch or the grouping phase; a last batch that found
 * nothing returns without scheduling so the caller can fall back to time-based
 * fetching.
 */
export async function fetchCommitsByTags(
  ctx: ActionCtx,
  fetch: CommitFetch
): Promise<number> {
  const { jobId, tags } = fetch;
  const pairCount = tags.length - 1;
  const startIndex = fetch.cursor ?? 0;
  const endIndex = Math.min(startIndex + TAG_PAIRS_PER_BATCH, pairCount);
  let totalFetched = fetch.previouslyFetched;
  let skippedPairs = 0;

  for (let i = startIndex; i < endIndex; i++) {
    const base = tags[i + 1];
    const head = tags[i];
    if (!(base && head)) {
      continue;
    }
    const { isSkipped, saved } = await saveTagPair(ctx, fetch, { base, head });
    totalFetched += saved;
    skippedPairs += isSkipped ? 1 : 0;
  }

  if (skippedPairs > 0) {
    console.warn(
      `[retroactive] Skipped ${skippedPairs} of ${endIndex - startIndex} tag pairs due to errors`
    );
  }
  await reportProgress(ctx, jobId, {
    currentStep: `Fetched commits for ${endIndex} of ${pairCount} tag pairs (${totalFetched} commits)`,
    fetchedCommits: totalFetched,
  });

  if (endIndex < pairCount) {
    await scheduleNextBatch(ctx, jobId, endIndex);
  } else if (totalFetched > 0) {
    await scheduleGrouping(ctx, jobId);
  }
  return totalFetched;
}

export async function fetchCommitsByTime(
  ctx: ActionCtx,
  fetch: CommitFetch,
  branch: string
): Promise<void> {
  const { jobId, repoFullName, tags } = fetch;
  const page = (fetch.cursor ?? 0) + 1;
  const { data: rawCommits, linkHeader } = await fetchGitHub(
    `${GITHUB_API_URL}/repos/${repoFullName}/commits?per_page=100&sha=${encodeURIComponent(branch)}&page=${page}`,
    fetch.token,
    z.array(githubCommitSchema)
  );

  if (rawCommits.length === 0 && page === 1) {
    console.warn(
      `[retroactive] GitHub returned 0 commits for ${repoFullName} branch=${branch}. This may indicate a permissions issue with the GitHub App installation token.`
    );
  }

  let totalFetched = fetch.previouslyFetched;
  const taggedShas = new Set(tags.map((tag) => tag.sha));
  for (const [groupId, commits] of groupCommitsByWeek(rawCommits, taggedShas)) {
    await saveGroupCommits(ctx, jobId, { commits, groupId });
    totalFetched += commits.length;
  }
  await reportProgress(ctx, jobId, {
    currentStep: `Fetched ${totalFetched} commits (page ${page})`,
    fetchedCommits: totalFetched,
  });

  const hasNextPage =
    (linkHeader?.includes('rel="next"') ?? false) && rawCommits.length > 0;
  await (hasNextPage
    ? scheduleNextBatch(ctx, jobId, page)
    : scheduleGrouping(ctx, jobId));
}
