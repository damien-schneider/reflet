import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalMutation } from "../_generated/server";
import { feedbackDashboardPath } from "./new_feedback";
import { NOTIFICATION_SETTINGS_PATH } from "./preferences";
import { digestRecipientEmails, weeklyDigestOf } from "./weekly_digest_data";

const ORGANIZATIONS_PER_RUN = 200;

/** Asks for the digest of every organization, a page of them at a time. */
export const sendAllDigests = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { continueCursor, isDone, page } = await ctx.db
      .query("organizations")
      .paginate({
        cursor: args.cursor ?? null,
        numItems: ORGANIZATIONS_PER_RUN,
      });
    for (const organization of page) {
      await ctx.scheduler.runAfter(
        0,
        internal.notifications.weekly_digest.sendOrganizationDigest,
        { organizationId: organization._id }
      );
    }
    if (!isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.notifications.weekly_digest.sendAllDigests,
        { cursor: continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});

export const sendOrganizationDigest = internalMutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const organization = await ctx.db.get(args.organizationId);
    if (!organization) {
      return null;
    }
    const digest = await weeklyDigestOf(ctx, organization._id);
    const hasActivity =
      digest.newFeedbackCount > 0 ||
      digest.totalVotes > 0 ||
      digest.statusChanges.length > 0;
    if (!hasActivity) {
      return null;
    }
    const siteUrl = process.env.SITE_URL ?? "";
    // Members only: a public link would lead nowhere for a private workspace.
    const requestUrl = (feedbackId: Id<"feedback">): string =>
      `${siteUrl}${feedbackDashboardPath(organization.slug, feedbackId)}`;
    const email = {
      dashboardUrl: `${siteUrl}/dashboard/${organization.slug}`,
      newFeedbackCount: digest.newFeedbackCount,
      organizationName: organization.name,
      statusChanges: digest.statusChanges.map(({ feedbackId, ...change }) => ({
        ...change,
        url: requestUrl(feedbackId),
      })),
      topFeedback: digest.topFeedback.map((feedback) => ({
        status: feedback.status,
        title: feedback.title,
        url: requestUrl(feedback._id),
        voteCount: feedback.voteCount,
      })),
      totalVotes: digest.totalVotes,
      unsubscribeUrl: `${siteUrl}${NOTIFICATION_SETTINGS_PATH}`,
    };
    for (const to of await digestRecipientEmails(ctx, organization._id)) {
      await ctx.scheduler.runAfter(
        0,
        internal.email.renderer.sendWeeklyDigestEmail,
        { ...email, to }
      );
    }
    return null;
  },
  returns: v.null(),
});
