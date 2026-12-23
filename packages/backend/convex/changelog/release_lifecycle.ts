import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { undoReleaseMoves } from "../roadmap/pending_moves";
import type { FeedbackStatusValue } from "../shared/validators";
import { stageTargetOf, usualAnnouncement } from "./announcements/choice";
import {
  ANNOUNCEMENT_DELAY_MS,
  cancelAnnouncement,
  scheduleAnnouncement,
} from "./announcements/delivery";
import { moveLinkedRequests } from "./feedback_status";
import type { Announcement, ReleaseCommit } from "./tableFields";

export interface PublishReleaseOptions {
  actorId: string;
  /** Off for backfilled history: nobody hears about it, whatever the choices. */
  announce: boolean;
  /** Who hears about a live release. Left out, what was chosen for it before. */
  announcement?: Announcement;
  /** Phase the linked requests move to. Wins over `announcement.moveRequestsTo`. */
  feedbackStatus?: FeedbackStatusValue;
  publishedAt: number;
}

/** The emails leave first, then the stage changes are told. */
const STAGE_MOVES_SETTLE_MS = ANNOUNCEMENT_DELAY_MS + 1000;

const CLEARED_SCHEDULE = {
  scheduledBy: undefined,
  scheduledFeedbackStatus: undefined,
  scheduledJobId: undefined,
  scheduledPublishAt: undefined,
} as const;

export async function cancelPendingScheduledPublish(
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<void> {
  if (!release.scheduledJobId) {
    return;
  }
  const job = await ctx.db.system.get(release.scheduledJobId);
  if (job?.state.kind === "pending") {
    await ctx.scheduler.cancel(release.scheduledJobId);
  }
}

/** Puts a release online. What it sets off waits a minute, so it can be undone. */
export async function publishRelease(
  ctx: MutationCtx,
  release: Doc<"releases">,
  options: PublishReleaseOptions
): Promise<void> {
  if (release.publishedAt) {
    throw new ConvexError("This release is published already.");
  }
  const announcement = options.announce
    ? (options.announcement ??
      release.announcement ??
      (await usualAnnouncement(ctx, release)))
    : undefined;
  await cancelPendingScheduledPublish(ctx, release);
  await ctx.db.patch(release._id, {
    ...CLEARED_SCHEDULE,
    announcement,
    publishedAt: options.publishedAt,
    updatedAt: Date.now(),
  });

  const target = await stageTargetOf(ctx, release, {
    announcement,
    feedbackStatus: options.feedbackStatus,
  });
  if (target) {
    await moveLinkedRequests(ctx, release, {
      actorId: options.actorId,
      quietForMs: announcement && STAGE_MOVES_SETTLE_MS,
      target,
    });
  }
  if (announcement) {
    await scheduleAnnouncement(ctx, release._id);
  }
}

/** Stops an announcement that has not left. False when it is too late. */
async function takeBackAnnouncement(
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<boolean> {
  if (!(await cancelAnnouncement(ctx, release))) {
    return false;
  }
  await undoReleaseMoves(ctx, release._id);
  return true;
}

/** Takes a release offline. Returns whether nobody had heard about it yet. */
export async function unpublishRelease(
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<boolean> {
  await cancelPendingScheduledPublish(ctx, release);
  const nobodyHeard = await takeBackAnnouncement(ctx, release);
  await ctx.db.patch(release._id, {
    ...CLEARED_SCHEDULE,
    announcementJobId: undefined,
    announcesAt: undefined,
    publishedAt: undefined,
    updatedAt: Date.now(),
  });
  return nobodyHeard;
}

async function deleteReleaseChildren(
  ctx: MutationCtx,
  releaseId: Id<"releases">
): Promise<void> {
  const children = [
    ...(await ctx.db
      .query("releaseFeedback")
      .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
      .collect()),
    ...(await ctx.db
      .query("releaseCommits")
      .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
      .collect()),
    ...(await ctx.db
      .query("releaseDrafts")
      .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
      .collect()),
  ];
  for (const child of children) {
    await ctx.db.delete(child._id);
  }
}

export async function deleteRelease(
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<void> {
  await cancelPendingScheduledPublish(ctx, release);
  await takeBackAnnouncement(ctx, release);
  await deleteReleaseChildren(ctx, release._id);

  const mirrors = await ctx.db
    .query("githubReleases")
    .withIndex("by_reflet_release", (q) => q.eq("refletReleaseId", release._id))
    .collect();
  for (const mirror of mirrors) {
    await ctx.db.patch(mirror._id, { refletReleaseId: undefined });
  }

  await ctx.db.delete(release._id);
}

export async function findReleaseByVersion(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  version: string
): Promise<Doc<"releases"> | null> {
  return await ctx.db
    .query("releases")
    .withIndex("by_org_version", (q) =>
      q.eq("organizationId", organizationId).eq("version", version)
    )
    .first();
}

export async function assertVersionAvailable(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  { current, version }: { current?: string; version: string | undefined }
): Promise<void> {
  if (!version || version === current) {
    return;
  }
  if (await findReleaseByVersion(ctx, organizationId, version)) {
    throw new ConvexError(
      `Version ${version} is already used by another release`
    );
  }
}

function newestCommitTime(commits: ReleaseCommit[]): number | undefined {
  const commitTimes = commits
    .map((commit) => Date.parse(commit.date))
    .filter((time) => !Number.isNaN(time));
  return commitTimes.length === 0 ? undefined : Math.max(...commitTimes);
}

export function releaseSourceDate(
  release: Doc<"releases">,
  snapshot: Doc<"releaseCommits"> | null
): number {
  const newestCommitAt = snapshot
    ? newestCommitTime(snapshot.commits)
    : undefined;
  return newestCommitAt ?? release.createdAt;
}
