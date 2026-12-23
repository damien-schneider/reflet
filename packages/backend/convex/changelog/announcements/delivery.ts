import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../../_generated/server";
import { getOrgTier } from "../../billing/org_subscription";
import { PLAN_LIMITS } from "../../billing/plan_limits";
import type { ReleaseRecipient } from "./audience";
import {
  AUDIENCE_START,
  addToAudience,
  audienceCursor,
  audiencePage,
  audienceRequestFields,
} from "./audience";
import { announcedRequestIds } from "./linked_requests";
import { createAudienceReader } from "./readers/audience_reader";

/** How long publishing can be undone before anything leaves. */
export const ANNOUNCEMENT_DELAY_MS = 60_000;

const RECIPIENTS_PER_BATCH = 50;
const BATCH_INTERVAL_MS = 1000;

export const scheduleAnnouncement = async (
  ctx: MutationCtx,
  releaseId: Id<"releases">
): Promise<void> => {
  const announcementJobId = await ctx.scheduler.runAfter(
    ANNOUNCEMENT_DELAY_MS,
    internal.changelog.announcements.delivery.announce,
    { releaseId }
  );
  await ctx.db.patch(releaseId, {
    announcementJobId,
    announcesAt: Date.now() + ANNOUNCEMENT_DELAY_MS,
  });
};

/** Cancels an announcement nobody received yet. False when it already left. */
export const cancelAnnouncement = async (
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<boolean> => {
  const { announcementJobId } = release;
  if (!announcementJobId) {
    return false;
  }
  const job = await ctx.db.system.get(announcementJobId);
  if (job?.state.kind !== "pending") {
    return false;
  }
  await ctx.scheduler.cancel(announcementJobId);
  return true;
};

/**
 * Subscribers and voters hear about a release once: the first emails claim
 * `notifiedAt`, so unpublish + republish never emails them again.
 */
const claimEmails = async (
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<boolean> => {
  const { announcement, notifiedAt, organizationId } = release;
  const wantsEmails =
    announcement?.emailSubscribers || announcement?.notifyVoters;
  if (!wantsEmails || notifiedAt !== undefined) {
    return false;
  }
  if (!PLAN_LIMITS[await getOrgTier(ctx, organizationId)].releaseEmails) {
    return false;
  }
  await ctx.db.patch(release._id, { notifiedAt: Date.now(), sentCount: 0 });
  return true;
};

/** Runs once the time to undo is over. */
export const announce = internalMutation({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!(release?.publishedAt && release.announcement)) {
      return null;
    }
    await ctx.db.patch(release._id, {
      announcementJobId: undefined,
      announcesAt: undefined,
    });
    if (release.announcement.pushToGithub) {
      await ctx.scheduler.runAfter(
        0,
        internal.integrations.github.node_actions.pushReleaseToGithub,
        { releaseId: release._id, requested: true }
      );
    }
    if (await claimEmails(ctx, release)) {
      await ctx.scheduler.runAfter(
        0,
        internal.changelog.announcements.delivery.sendEmails,
        { releaseId: release._id }
      );
    }
    return null;
  },
  returns: v.null(),
});

export const getAudienceRequest = internalQuery({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!(release?.publishedAt && release.announcement)) {
      return null;
    }
    return {
      emailSubscribers: release.announcement.emailSubscribers,
      organizationId: release.organizationId,
      requestIds: release.announcement.notifyVoters
        ? await announcedRequestIds(ctx, release)
        : [],
    };
  },
  returns: v.union(v.object(audienceRequestFields), v.null()),
});

export const readAudiencePage = internalQuery({
  args: { ...audienceRequestFields, cursor: audienceCursor },
  handler: async (ctx, { cursor, ...request }) => {
    const readPage = await createAudienceReader(ctx, request);
    return await readPage(cursor);
  },
  returns: audiencePage,
});

/** Gathers one recipient per address, then hands them over in batches. */
export const sendEmails = internalAction({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args): Promise<null> => {
    const request = await ctx.runQuery(
      internal.changelog.announcements.delivery.getAudienceRequest,
      args
    );
    if (!request) {
      return null;
    }
    const audience = new Map<string, ReleaseRecipient>();
    let cursor: typeof AUDIENCE_START | null = AUDIENCE_START;
    while (cursor) {
      const page: typeof audiencePage.type = await ctx.runQuery(
        internal.changelog.announcements.delivery.readAudiencePage,
        { ...request, cursor }
      );
      addToAudience(audience, page.members);
      cursor = page.next;
    }
    const recipients = [...audience.values()];
    for (
      let start = 0;
      start < recipients.length;
      start += RECIPIENTS_PER_BATCH
    ) {
      await ctx.scheduler.runAfter(
        (start / RECIPIENTS_PER_BATCH) * BATCH_INTERVAL_MS,
        internal.email.customers.release_letters.sendBatch,
        {
          recipients: recipients.slice(start, start + RECIPIENTS_PER_BATCH),
          releaseId: args.releaseId,
        }
      );
    }
    return null;
  },
  returns: v.null(),
});
