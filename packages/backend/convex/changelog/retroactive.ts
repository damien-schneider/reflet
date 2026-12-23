import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { consumeAiGenerationFor } from "../ai/usage_gate";
import { requireGithubConnection } from "../integrations/github/find_connection";
import {
  githubFailure,
  readGithubFailure,
} from "../integrations/github/github_failure";
import { isOrgMemberViewer, requireOrgAdmin } from "../shared/access";
import { goneError } from "../shared/gone";
import {
  deleteRelease,
  publishRelease,
  releaseSourceDate,
} from "./release_lifecycle";
import { isFinalStatus } from "./retroactive_pipeline/job_status";
import { changelogTables } from "./tableFields";

async function loadRetroactiveDrafts(
  ctx: MutationCtx,
  releaseIds: Id<"releases">[],
  action: string
): Promise<{ actorId: string; drafts: Doc<"releases">[] }> {
  const drafts: Doc<"releases">[] = [];
  for (const releaseId of releaseIds) {
    const release = await ctx.db.get(releaseId);
    if (!release) {
      throw goneError("release");
    }
    drafts.push(release);
  }

  const [firstDraft] = drafts;
  if (!firstDraft) {
    throw new Error(`No releases provided to ${action}`);
  }
  const { user } = await requireOrgAdmin(
    ctx,
    firstDraft.organizationId,
    `${action} releases`
  );

  for (const draft of drafts) {
    if (draft.organizationId !== firstDraft.organizationId) {
      throw goneError("release");
    }
    if (!draft.retroactivelyGenerated || draft.publishedAt) {
      throw new ConvexError(
        `“${draft.title}” is online already. Reload the page and choose again.`
      );
    }
  }
  return { actorId: user._id, drafts };
}

const latestJob = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"retroactiveJobs"> | null> =>
  ctx.db
    .query("retroactiveJobs")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .first();

export const startRetroactiveChangelog = mutation({
  args: {
    groupingStrategy: v.union(
      v.literal("tags"),
      v.literal("weekly"),
      v.literal("auto")
    ),
    organizationId: v.id("organizations"),
    skipExistingVersions: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireOrgAdmin(
      ctx,
      args.organizationId,
      "write past releases with AI"
    );
    await consumeAiGenerationFor(ctx, {
      organizationId: args.organizationId,
      userId: user._id,
    });

    // Only one runs at a time, so an active job is always the latest.
    const latest = await latestJob(ctx, args.organizationId);
    if (latest && !isFinalStatus(latest.status)) {
      throw new ConvexError(
        "Past releases are being written already. Wait for them to finish."
      );
    }

    const org = await ctx.db.get(args.organizationId);
    const connection = await requireGithubConnection(ctx, args.organizationId);

    const targetBranch =
      org?.changelogSettings?.targetBranch ??
      connection.repositoryDefaultBranch ??
      "main";
    const skipExisting = args.skipExistingVersions ?? true;

    const now = Date.now();
    const jobId = await ctx.db.insert("retroactiveJobs", {
      createdAt: now,
      groupingStrategy: args.groupingStrategy,
      organizationId: args.organizationId,
      skipExistingVersions: skipExisting,
      status: "pending",
      targetBranch,
      updatedAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.changelog.retroactive_actions.fetchTagsPhase,
      { jobId }
    );

    return jobId;
  },
  returns: v.id("retroactiveJobs"),
});

const requireJobAdmin = async (
  ctx: MutationCtx,
  jobId: Id<"retroactiveJobs">,
  action: string
): Promise<Doc<"retroactiveJobs">> => {
  const job = await ctx.db.get(jobId);
  if (!job) {
    throw goneError("run");
  }
  await requireOrgAdmin(ctx, job.organizationId, action);
  return job;
};

export const cancelRetroactiveChangelog = mutation({
  args: { jobId: v.id("retroactiveJobs") },
  handler: async (ctx, args) => {
    const job = await requireJobAdmin(
      ctx,
      args.jobId,
      "stop writing past releases"
    );
    if (!isFinalStatus(job.status)) {
      await ctx.db.patch(job._id, {
        status: "cancelled",
        updatedAt: Date.now(),
      });
    }
    return null;
  },
  returns: v.null(),
});

/** Admins. Puts away the result of a finished job; the drafts it made stay. */
export const dismissRetroactiveJob = mutation({
  args: { jobId: v.id("retroactiveJobs") },
  handler: async (ctx, args) => {
    const job = await requireJobAdmin(
      ctx,
      args.jobId,
      "dismiss retroactive changelog jobs"
    );
    if (!isFinalStatus(job.status)) {
      throw new ConvexError("Cancel the job before dismissing it");
    }
    await ctx.db.patch(job._id, { dismissedAt: Date.now() });
    return null;
  },
  returns: v.null(),
});

/** Members. The latest backfill, or null when there is none or it was dismissed. */
export const getRetroactiveJob = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }
    const latest = await latestJob(ctx, args.organizationId);
    return latest && latest.dismissedAt === undefined
      ? { ...latest, error: readGithubFailure(latest.error) }
      : null;
  },
  returns: v.union(
    v.object({
      ...changelogTables.retroactiveJobs.validator.fields,
      _creationTime: v.number(),
      _id: v.id("retroactiveJobs"),
      error: v.optional(githubFailure),
    }),
    v.null()
  ),
});

export const publishRetroactiveDrafts = mutation({
  args: {
    releaseIds: v.array(v.id("releases")),
    useHistoricalDates: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { actorId, drafts } = await loadRetroactiveDrafts(
      ctx,
      args.releaseIds,
      "publish"
    );

    const now = Date.now();
    for (const draft of drafts) {
      const snapshot = await ctx.db
        .query("releaseCommits")
        .withIndex("by_release", (q) => q.eq("releaseId", draft._id))
        .first();
      const publishedAt = args.useHistoricalDates
        ? releaseSourceDate(draft, snapshot)
        : now;
      await publishRelease(ctx, draft, {
        actorId,
        announce: false,
        publishedAt,
      });
    }
    return null;
  },
  returns: v.null(),
});

export const discardRetroactiveDrafts = mutation({
  args: {
    releaseIds: v.array(v.id("releases")),
  },
  handler: async (ctx, args) => {
    const { drafts } = await loadRetroactiveDrafts(
      ctx,
      args.releaseIds,
      "discard"
    );

    for (const draft of drafts) {
      await deleteRelease(ctx, draft);
    }
    return null;
  },
  returns: v.null(),
});
