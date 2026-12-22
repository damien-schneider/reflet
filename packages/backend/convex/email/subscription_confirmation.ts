import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { MAX_EMAIL_LENGTH } from "../shared/constants";
import { rateLimiter } from "../shared/rate_limits";
import { isValidEmail } from "../shared/validators";
import { whoIsOverLimit } from "../shared/visitor_limits";

export type SubscriptionList = "changelog" | "status";

export const normalizeSubscriberEmail = (rawEmail: string): string => {
  const email = rawEmail.trim().toLowerCase();
  if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
    throw new ConvexError("Enter a valid email address.");
  }
  return email;
};

export const isCallerVerifiedEmail = async (
  ctx: MutationCtx,
  email: string
): Promise<boolean> => {
  const user = await authComponent.safeGetAuthUser(ctx);
  return user?.emailVerified === true && user.email.toLowerCase() === email;
};

const TOO_MANY = {
  everybody: "Many people are signing up right now. Try again in an hour.",
  visitor:
    "You’ve signed up several addresses in a short time. Try again in an hour.",
};

/** Each address costs an email, so nobody signs up a whole list of them. */
export const enforceSubscriptionLimits = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<void> => {
  const user = await authComponent.safeGetAuthUser(ctx);
  const over = await whoIsOverLimit(ctx, {
    organizationId,
    perOrg: "emailSubscriptionPerOrg",
    perVisitor: "emailSubscriptionPerVisitor",
    personId: user?._id,
  });
  if (over) {
    throw new ConvexError(TOO_MANY[over]);
  }
};

export const sendSubscriptionConfirmation = async (
  ctx: MutationCtx,
  request: {
    email: string;
    list: SubscriptionList;
    organizationId?: Id<"organizations">;
    organizationName: string;
    token: string;
  }
): Promise<void> => {
  await rateLimiter.limit(ctx, "subscriptionConfirmationPerEmail", {
    key: request.email,
    throws: true,
  });
  const siteUrl = process.env.SITE_URL ?? "";
  const confirmUrl = `${siteUrl}/subscriptions/confirm?list=${request.list}&token=${request.token}`;
  await ctx.scheduler.runAfter(
    0,
    internal.email.renderer.sendSubscriptionConfirmationEmail,
    {
      confirmUrl,
      list: request.list,
      organizationId: request.organizationId,
      organizationName: request.organizationName,
      to: request.email,
    }
  );
};
