"use node";

import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { internalAction } from "../../_generated/server";
import type { ReleaseCommit } from "../tableFields";
import { clusterCommitsWithAI } from "./ai_clustering";
import { getErrorMessage, MAX_GROUPS } from "./github";
import type { GroupMap, GroupMapValue } from "./grouping";
import {
  buildGroupMap,
  groupCommitsByTagBoundaries,
  newestGroups,
} from "./grouping";
import { loadActiveJob, reportProgress, saveGroupCommits } from "./job_state";

type Job = Doc<"retroactiveJobs">;

interface CommitDoc {
  _id: Id<"retroactiveCommits">;
  commits: ReleaseCommit[];
  groupId: string;
}

async function saveRegroupedCommits(
  ctx: ActionCtx,
  jobId: Id<"retroactiveJobs">,
  regrouped: { groupMap: GroupMap; oldDocs: CommitDoc[] }
): Promise<void> {
  for (const doc of regrouped.oldDocs) {
    await ctx.runMutation(
      internal.changelog.retroactive_mutations.deleteCommitDoc,
      { commitDocId: doc._id }
    );
  }
  for (const [groupId, { commits }] of regrouped.groupMap) {
    await saveGroupCommits(ctx, jobId, { commits, groupId });
  }
}

/** "auto" regroups what was fetched: by tag when there are tags, else with AI. */
async function groupCommits(
  ctx: ActionCtx,
  job: Job,
  commitDocs: CommitDoc[]
): Promise<GroupMap> {
  if (job.groupingStrategy !== "auto") {
    return buildGroupMap(commitDocs);
  }
  const tags = job.tags ?? [];
  let groupMap: GroupMap;
  if (tags.length > 1) {
    const commits = commitDocs.flatMap((doc) => doc.commits);
    groupMap = groupCommitsByTagBoundaries(commits, tags);
  } else {
    await reportProgress(ctx, job._id, {
      currentStep: "Clustering commits by semantic similarity...",
    });
    groupMap = await clusterCommitsWithAI(commitDocs);
  }
  await saveRegroupedCommits(ctx, job._id, { groupMap, oldDocs: commitDocs });
  return groupMap;
}

async function withoutExistingVersions(
  ctx: ActionCtx,
  job: Job,
  entries: [string, GroupMapValue][]
): Promise<[string, GroupMapValue][]> {
  const tagNames = new Set((job.tags ?? []).map((tag) => tag.name));
  const usedVersions = new Set(
    await ctx.runQuery(
      internal.changelog.retroactive_mutations.listUsedVersions,
      {
        organizationId: job.organizationId,
        versions: entries
          .map(([groupId]) => groupId)
          .filter((groupId) => tagNames.has(groupId)),
      }
    )
  );
  return entries.filter(([groupId]) => !usedVersions.has(groupId));
}

async function completeWithoutGroups(
  ctx: ActionCtx,
  jobId: Id<"retroactiveJobs">,
  currentStep: string
): Promise<void> {
  console.warn(`[retroactive] Completed with 0 groups: ${currentStep}`);
  await reportProgress(ctx, jobId, {
    completedAt: Date.now(),
    currentStep,
    status: "completed",
    totalGroups: 0,
  });
}

async function groupAndScheduleNotes(ctx: ActionCtx, job: Job): Promise<void> {
  const commitDocs = await ctx.runQuery(
    internal.changelog.retroactive_mutations.getAllCommitsForJob,
    { jobId: job._id }
  );
  const totalCommits = commitDocs.reduce(
    (sum, doc) => sum + doc.commits.length,
    0
  );
  if (totalCommits === 0) {
    await completeWithoutGroups(
      ctx,
      job._id,
      "No commits were retrieved from GitHub. Check that the repository has commits on the configured branch."
    );
    return;
  }

  const found = Array.from(await groupCommits(ctx, job, commitDocs));
  const kept = job.skipExistingVersions
    ? await withoutExistingVersions(ctx, job, found)
    : found;
  const groups = newestGroups(kept, job.tags ?? [], MAX_GROUPS);

  await ctx.runMutation(
    internal.changelog.retroactive_mutations.updateJobGroups,
    { groups, jobId: job._id }
  );
  await reportProgress(ctx, job._id, {
    currentStep: `Organized ${groups.length} groups for release generation`,
    processedGroups: 0,
    totalGroups: groups.length,
  });

  if (groups.length > 0) {
    await ctx.scheduler.runAfter(
      0,
      internal.changelog.retroactive_pipeline.notes_phase.generateNotesPhase,
      { groupIndex: 0, jobId: job._id }
    );
    return;
  }
  await completeWithoutGroups(
    ctx,
    job._id,
    found.length > 0
      ? `${found.length} groups were found but all were filtered out (existing versions). Try unchecking "Skip existing versions".`
      : `No groups could be formed from ${totalCommits} commits.`
  );
}

/**
 * Phase 3: organize fetched commits into groups for release generation.
 */
export const groupCommitsPhase = internalAction({
  args: { jobId: v.id("retroactiveJobs") },
  handler: async (ctx, args) => {
    const job = await loadActiveJob(ctx, args.jobId);
    if (!job) {
      return;
    }
    try {
      await groupAndScheduleNotes(ctx, job);
    } catch (error) {
      await reportProgress(ctx, args.jobId, {
        error: `Failed to group commits: ${getErrorMessage(error)}`,
        status: "error",
      });
    }
  },
});
