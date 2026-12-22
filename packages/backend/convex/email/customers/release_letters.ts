"use node";

import { ChangelogNotificationEmail } from "@reflet/email/templates/changelog-notification-email";
import { FeedbackShippedEmail } from "@reflet/email/templates/feedback-shipped-email";
import type { FunctionReturnType } from "convex/server";
import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { internalAction } from "../../_generated/server";
import { releaseRecipient } from "../../changelog/announcements/audience";
import { shippedSubject } from "../../notifications/told_words";
import {
  deliverUnlessSuppressed,
  oneClickUnsubscribe,
  senderNamed,
} from "../deliver";
import { changelogOneClickUrl } from "./unsubscribe_routes";

type Batch = NonNullable<
  FunctionReturnType<typeof internal.changelog.announcements.letters.prepare>
>;
type Letter = Batch["letters"][number];

const sendLetter = async (
  ctx: ActionCtx,
  releaseId: Id<"releases">,
  { brand, letter, organizationId, release }: Batch & { letter: Letter }
): Promise<boolean> => {
  const token = letter.unsubscribeToken;
  const content = {
    hideBranding: brand.hideBranding,
    organizationLogo: brand.logo,
    organizationName: brand.name,
    releaseDescription: release.excerpt,
    releaseTitle: release.title,
    releaseUrl: release.url,
    releaseVersion: release.version,
    unsubscribeUrl: `${process.env.SITE_URL ?? ""}/subscriptions/unsubscribe?list=changelog&token=${token}`,
  };
  const asked = letter.requests.length > 0;
  return await deliverUnlessSuppressed(
    ctx,
    asked
      ? FeedbackShippedEmail({ ...content, requests: letter.requests })
      : ChangelogNotificationEmail(content),
    {
      emailType: asked ? "feedback_shipped" : "changelog_notification",
      from: senderNamed(brand.name),
      headers: oneClickUnsubscribe(changelogOneClickUrl(token)),
      organizationId,
      releaseId,
      subject: asked ? shippedSubject(release.title) : release.title,
      to: letter.email,
    }
  );
};

/** One failed address must not keep the others from hearing about the release. */
export const sendBatch = internalAction({
  args: {
    recipients: v.array(releaseRecipient),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args): Promise<null> => {
    const batch: Batch | null = await ctx.runMutation(
      internal.changelog.announcements.letters.prepare,
      args
    );
    if (!batch) {
      return null;
    }
    let count = 0;
    for (const letter of batch.letters) {
      try {
        const isSent = await sendLetter(ctx, args.releaseId, {
          ...batch,
          letter,
        });
        count += isSent ? 1 : 0;
      } catch (error) {
        console.error(
          "[release emails] could not send one email:",
          error instanceof Error ? error.message : "unknown error"
        );
      }
    }
    if (count > 0) {
      await ctx.runMutation(
        internal.changelog.announcements.letters.recordSent,
        { count, releaseId: args.releaseId }
      );
    }
    return null;
  },
  returns: v.null(),
});
