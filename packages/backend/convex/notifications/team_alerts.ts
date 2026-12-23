import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { isGloballySuppressed } from "../email/suppression";
import { rateLimiter } from "../shared/rate_limits";
import { DEFAULT_PREFERENCES } from "./preferences";

type EmailPreference =
  | "emailOnFeedbackShipped"
  | "emailOnInboxMessage"
  | "emailOnNewFeedback"
  | "emailOnWeeklyDigest";

interface Recipient {
  preference: EmailPreference;
  userId: string;
}

/** Why somebody cannot be emailed. */
export type Unreachable = "no_verified_email" | "turned_off";

export type Reach = { email: string } | { unreachable: Unreachable };

/** The verified address of an account, or why these emails do not reach it. */
export const reachByEmail = async (
  ctx: QueryCtx,
  recipient: Recipient
): Promise<Reach> => {
  const preferences = await ctx.db
    .query("userNotificationPreferences")
    .withIndex("by_user", (q) => q.eq("userId", recipient.userId))
    .first();
  const wantsEmail =
    preferences?.[recipient.preference] ??
    DEFAULT_PREFERENCES[recipient.preference];
  if (!wantsEmail) {
    return { unreachable: "turned_off" };
  }
  const account = await authComponent.getAnyUserById(ctx, recipient.userId);
  if (!account?.email || account.emailVerified === false) {
    return { unreachable: "no_verified_email" };
  }
  return (await isGloballySuppressed(ctx, account.email))
    ? { unreachable: "turned_off" }
    : { email: account.email };
};

export const optedInEmailAddress = async (
  ctx: QueryCtx,
  recipient: Recipient
): Promise<string | null> => {
  const reach = await reachByEmail(ctx, recipient);
  return "email" in reach ? reach.email : null;
};

export const teamAlertEmailAddress = async (
  ctx: MutationCtx,
  alert: {
    preference: EmailPreference;
    rateLimit: "newFeedbackAlertPerMember" | "supportInboxAlertPerMember";
    userId: string;
  }
): Promise<string | null> => {
  const email = await optedInEmailAddress(ctx, alert);
  if (!email) {
    return null;
  }
  const { ok } = await rateLimiter.limit(ctx, alert.rateLimit, {
    key: alert.userId,
  });
  return ok ? email : null;
};
