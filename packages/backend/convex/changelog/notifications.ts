"use node";

import { setTimeout as sleep } from "node:timers/promises";
import type { Infer } from "convex/values";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { internalAction } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { orgPublicBaseUrl } from "../domains/publicUrl";
import { CHANGELOG_ONE_CLICK_UNSUBSCRIBE_PATH } from "./http_routes";
import { releaseExcerpt } from "./release_text";

const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 100;
// The email template shows at most 300 characters; cut at a word here instead.
const EMAIL_EXCERPT_LENGTH = 300;
const DEFAULT_EXCERPT = "Check out the latest updates.";

interface Recipient {
  email: string;
  unsubscribeToken: string;
}

interface ReleaseEmail {
  organizationId: Id<"organizations">;
  organizationName: string;
  releaseDescription: string;
  releaseId: Id<"releases">;
  releaseTitle: string;
  releaseUrl: string;
  releaseVersion?: string;
  siteUrl: string;
}

async function sendEmailToRecipient(
  ctx: ActionCtx,
  recipient: Recipient,
  { siteUrl, ...email }: ReleaseEmail
): Promise<boolean> {
  const isSuppressed = await ctx.runQuery(
    internal.email.suppression.isEmailSuppressed,
    { email: recipient.email }
  );
  if (isSuppressed) {
    return false;
  }

  const token = recipient.unsubscribeToken;
  await ctx.runAction(internal.email.renderer.sendChangelogNotificationEmail, {
    ...email,
    listUnsubscribeUrl: `${process.env.CONVEX_SITE_URL ?? ""}${CHANGELOG_ONE_CLICK_UNSUBSCRIBE_PATH}?token=${token}`,
    to: recipient.email,
    unsubscribeUrl: `${siteUrl}/subscriptions/unsubscribe?list=changelog&token=${token}`,
  });
  return true;
}

async function processRecipientBatch(
  ctx: ActionCtx,
  batch: Recipient[],
  email: ReleaseEmail
): Promise<{ sent: number; errors: string[] }> {
  let sent = 0;
  const errors: string[] = [];

  for (const recipient of batch) {
    try {
      if (await sendEmailToRecipient(ctx, recipient, email)) {
        sent++;
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      console.error(
        "[Changelog Notifications] Failed to send email:",
        errorMsg
      );
      errors.push(errorMsg);
    }
  }

  return { errors, sent };
}

async function buildReleaseEmail(
  ctx: ActionCtx,
  releaseId: Id<"releases">
): Promise<ReleaseEmail | string> {
  const release = await ctx.runQuery(
    internal.changelog.notifications_helpers.getRelease,
    { releaseId }
  );
  if (!release) {
    return "Release not found";
  }
  const org = await ctx.runQuery(
    internal.changelog.notifications_helpers.getOrganization,
    { organizationId: release.organizationId }
  );
  if (!org) {
    return "Organization not found";
  }

  const siteUrl = process.env.SITE_URL ?? "";
  const excerpt = releaseExcerpt(
    release.description ?? "",
    EMAIL_EXCERPT_LENGTH
  );
  return {
    organizationId: org._id,
    organizationName: org.name,
    releaseDescription: excerpt || DEFAULT_EXCERPT,
    releaseId,
    releaseTitle: release.title,
    releaseUrl: `${orgPublicBaseUrl(org)}/changelog#release-${releaseId}`,
    releaseVersion: release.version,
    siteUrl,
  };
}

const notificationResult = v.object({
  emailsSent: v.optional(v.number()),
  error: v.optional(v.string()),
  errors: v.optional(v.array(v.string())),
  reason: v.optional(v.string()),
  skipped: v.optional(v.boolean()),
  success: v.boolean(),
  totalSubscribers: v.optional(v.number()),
});

type NotificationResult = Infer<typeof notificationResult>;

/** Scheduled once per release by `publishRelease`, on its first announced publish. */
export const sendReleaseNotifications = internalAction({
  args: {
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args): Promise<NotificationResult> => {
    const email = await buildReleaseEmail(ctx, args.releaseId);
    if (typeof email === "string") {
      console.error(`[Changelog Notifications] ${email}:`, args.releaseId);
      return { error: email, success: false };
    }

    if ((await getOrgTier(ctx, email.organizationId)) !== "pro") {
      return { reason: "Not Pro tier", skipped: true, success: true };
    }

    const recipients: Recipient[] = await ctx.runQuery(
      internal.changelog.subscriptions.getRecipientsByOrganization,
      { organizationId: email.organizationId }
    );

    let totalSent = 0;
    const allErrors: string[] = [];
    for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
      const batch = recipients.slice(i, i + BATCH_SIZE);
      const { sent, errors } = await processRecipientBatch(ctx, batch, email);
      totalSent += sent;
      allErrors.push(...errors);

      if (i + BATCH_SIZE < recipients.length) {
        await sleep(BATCH_DELAY_MS);
      }
    }

    return {
      emailsSent: totalSent,
      errors: allErrors.length > 0 ? allErrors : undefined,
      success: true,
      totalSubscribers: recipients.length,
    };
  },
  returns: notificationResult,
});
