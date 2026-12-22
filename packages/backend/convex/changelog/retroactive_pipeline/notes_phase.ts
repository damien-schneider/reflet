"use node";

import type { Infer } from "convex/values";
import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { internalAction } from "../../_generated/server";
import type { GitTag } from "../source";
import { MAX_SOURCE_COMMITS } from "../source";
import type { ReleaseCommit } from "../tableFields";
import { generateReleaseProse } from "./assistant";
import { getErrorMessage } from "./github";
import { loadActiveJob, reportProgress } from "./job_state";

type Job = Doc<"retroactiveJobs">;
type Group = NonNullable<Job["groups"]>[number];

const groupPosition = v.object({
  groupIndex: v.number(),
  jobId: v.id("retroactiveJobs"),
});
type GroupPosition = Infer<typeof groupPosition>;

async function loadGroupCommitsNewestFirst(
  ctx: ActionCtx,
  jobId: Id<"retroactiveJobs">,
  groupId: string
): Promise<ReleaseCommit[]> {
  const commitDocs = await ctx.runQuery(
    internal.changelog.retroactive_mutations.getCommitsForGroup,
    { groupId, jobId }
  );
  return commitDocs
    .flatMap((doc) => doc.commits)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

async function scheduleNextGroupOrFinish(
  ctx: ActionCtx,
  { groupIndex, jobId }: GroupPosition,
  totalGroups: number
): Promise<void> {
  const nextIndex = groupIndex + 1;
  if (nextIndex < totalGroups) {
    await ctx.scheduler.runAfter(
      0,
      internal.changelog.retroactive_pipeline.notes_phase.generateNotesPhase,
      { groupIndex: nextIndex, jobId }
    );
    return;
  }
  await ctx.scheduler.runAfter(
    0,
    internal.changelog.retroactive_pipeline.notes_phase.createReleasesPhase,
    { jobId }
  );
}

async function writeGroupNotes(
  ctx: ActionCtx,
  position: GroupPosition,
  { group, job }: { group: Group; job: Job }
): Promise<void> {
  await reportProgress(ctx, position.jobId, {
    currentStep: `Generating notes for ${group.title} (${position.groupIndex + 1}/${job.groups?.length ?? 0})`,
    status: "generating",
  });
  await ctx.runMutation(
    internal.changelog.retroactive_mutations.updateGroupStatus,
    { ...position, status: "generating" }
  );

  const commits = await loadGroupCommitsNewestFirst(
    ctx,
    position.jobId,
    group.id
  );
  if (commits.length === 0) {
    await ctx.runMutation(
      internal.changelog.retroactive_mutations.updateGroupStatus,
      { ...position, status: "skipped" }
    );
    return;
  }

  const { description, title } = await generateReleaseProse({
    commits: commits.slice(0, MAX_SOURCE_COMMITS),
    totalCommits: commits.length,
    version: group.version ?? group.title,
  });
  await ctx.runMutation(
    internal.changelog.retroactive_mutations.updateGroupStatus,
    {
      ...position,
      generatedDescription: description,
      generatedTitle: title || group.title,
      status: "generated",
    }
  );
  await reportProgress(ctx, position.jobId, {
    processedGroups: (job.processedGroups ?? 0) + 1,
  });
}

/**
 * Phase 4: generate release notes with AI, one group per invocation.
 */
export const generateNotesPhase = internalAction({
  args: groupPosition,
  handler: async (ctx, args) => {
    const job = await loadActiveJob(ctx, args.jobId);
    if (!job?.groups) {
      return;
    }

    const group = job.groups[args.groupIndex];
    if (group?.status === "pending") {
      try {
        await writeGroupNotes(ctx, args, { group, job });
      } catch (error) {
        await ctx.runMutation(
          internal.changelog.retroactive_mutations.updateGroupStatus,
          { ...args, error: getErrorMessage(error), status: "error" }
        );
      }
    }
    await scheduleNextGroupOrFinish(ctx, args, job.groups.length);
  },
});

/** The tag a version was cut from, and the one before it. Tags: newest first. */
function tagRange(tags: GitTag[], version: string | undefined) {
  const index = tags.findIndex((tag) => tag.name === version);
  const head = tags[index];
  return {
    baseRef: head ? tags[index + 1]?.name : undefined,
    headRef: head?.name,
    headSha: head?.sha,
  };
}

/** The new draft, or null when its version was taken in the meantime. */
async function createDraft(
  ctx: ActionCtx,
  job: Job,
  { group, groupIndex }: { group: Group; groupIndex: number }
): Promise<Id<"releases"> | null> {
  const commits = await loadGroupCommitsNewestFirst(ctx, job._id, group.id);
  const releaseId = await ctx.runMutation(
    internal.changelog.retroactive_mutations.createDraftRelease,
    {
      description: group.generatedDescription ?? "",
      organizationId: job.organizationId,
      snapshot: {
        ...tagRange(job.tags ?? [], group.version),
        commits: commits.slice(0, MAX_SOURCE_COMMITS),
        totalCommits: commits.length,
      },
      title: group.generatedTitle ?? group.title,
      version: group.version,
    }
  );
  await ctx.runMutation(
    internal.changelog.retroactive_mutations.updateGroupStatus,
    releaseId
      ? { groupIndex, jobId: job._id, releaseId, status: "created" }
      : {
          error: `Version ${group.version} already exists`,
          groupIndex,
          jobId: job._id,
          status: "skipped",
        }
  );
  return releaseId;
}

async function createDrafts(ctx: ActionCtx, job: Job): Promise<void> {
  await reportProgress(ctx, job._id, {
    currentStep: "Creating draft releases...",
    status: "creating_releases",
  });

  const createdReleaseIds: Id<"releases">[] = [];
  for (const [groupIndex, group] of (job.groups ?? []).entries()) {
    if (group.status !== "generated") {
      continue;
    }
    if (!(await loadActiveJob(ctx, job._id))) {
      return;
    }
    const releaseId = await createDraft(ctx, job, { group, groupIndex });
    if (releaseId) {
      createdReleaseIds.push(releaseId);
    }
  }

  await reportProgress(ctx, job._id, {
    completedAt: Date.now(),
    createdReleaseIds,
    currentStep: `Created ${createdReleaseIds.length} draft releases`,
    status: "completed",
  });
}

/**
 * Phase 5: turn the generated notes into draft releases.
 */
export const createReleasesPhase = internalAction({
  args: { jobId: v.id("retroactiveJobs") },
  handler: async (ctx, args) => {
    const job = await loadActiveJob(ctx, args.jobId);
    if (!job?.groups) {
      return;
    }
    try {
      await createDrafts(ctx, job);
    } catch (error) {
      await reportProgress(ctx, args.jobId, {
        error: `Failed to create releases: ${getErrorMessage(error)}`,
        status: "error",
      });
    }
  },
});
