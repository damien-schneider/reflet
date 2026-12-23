import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { githubFailureOf } from "../../integrations/github/github_failure";
import type { JobProgress } from "../retroactive_mutations";
import { MAX_SOURCE_COMMITS } from "../source";
import type { ReleaseCommit } from "../tableFields";

type JobId = Id<"retroactiveJobs">;

export async function loadActiveJob(
  ctx: ActionCtx,
  jobId: JobId
): Promise<Doc<"retroactiveJobs"> | null> {
  const job = await ctx.runQuery(
    internal.changelog.retroactive_mutations.getJobInternal,
    { jobId }
  );
  if (job?.status === "cancelled") {
    await ctx.runMutation(
      internal.changelog.retroactive_mutations.discardJobCommits,
      { jobId }
    );
    return null;
  }
  return job;
}

export async function reportProgress(
  ctx: ActionCtx,
  jobId: JobId,
  progress: JobProgress
): Promise<void> {
  await ctx.runMutation(
    internal.changelog.retroactive_mutations.updateJobProgress,
    { ...progress, jobId }
  );
}

/** Ends the job. The team reads why; the raw error stays in the log. */
export async function failJob(
  ctx: ActionCtx,
  jobId: JobId,
  error: unknown
): Promise<void> {
  console.error("[retroactive] The job stopped", error);
  await reportProgress(ctx, jobId, {
    error: githubFailureOf(error),
    status: "error",
  });
}

/** Commits are stored in batches: one document must stay under 1 MB. */
export async function saveGroupCommits(
  ctx: ActionCtx,
  jobId: JobId,
  group: { commits: ReleaseCommit[]; groupId: string }
): Promise<void> {
  const { commits, groupId } = group;
  for (let start = 0; start < commits.length; start += MAX_SOURCE_COMMITS) {
    await ctx.runMutation(
      internal.changelog.retroactive_mutations.saveCommitBatch,
      {
        commits: commits.slice(start, start + MAX_SOURCE_COMMITS),
        groupId,
        jobId,
      }
    );
  }
}
