import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { authComponent } from "../../auth/auth";
import { findUserIdByEmail } from "../../auth/user_by_email";

const MAX_ROWS_PER_ADDRESS = 20;

/** A subscriber row holds an address directly or through the signed-in account. */
export const subscriberAddress = async (
  ctx: QueryCtx,
  subscriber: Doc<"changelogSubscribers">
): Promise<string | undefined> => {
  if (subscriber.email) {
    return subscriber.email.toLowerCase();
  }
  if (!subscriber.userId) {
    return;
  }
  const user = await authComponent.getAnyUserById(ctx, subscriber.userId);
  return user && user.emailVerified !== false
    ? user.email.toLowerCase()
    : undefined;
};

/** The same person can subscribe signed in and by email. */
export const subscriptionsOfAccount = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  { email, userId }: { email: string; userId: string | null }
): Promise<Doc<"changelogSubscribers">[]> => {
  const byEmail = await ctx.db
    .query("changelogSubscribers")
    .withIndex("by_email_org", (q) =>
      q.eq("email", email).eq("organizationId", organizationId)
    )
    .take(MAX_ROWS_PER_ADDRESS);
  const byUser = userId
    ? await ctx.db
        .query("changelogSubscribers")
        .withIndex("by_user_org", (q) =>
          q.eq("userId", userId).eq("organizationId", organizationId)
        )
        .take(MAX_ROWS_PER_ADDRESS)
    : [];
  return [...byEmail, ...byUser];
};

export const subscriptionsOfAddress = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<Doc<"changelogSubscribers">[]> =>
  await subscriptionsOfAccount(ctx, organizationId, {
    email,
    userId: await findUserIdByEmail(ctx, email),
  });

/** Every row one unsubscribe link or one removal has to cover. */
export const sameAddressSubscriptions = async (
  ctx: QueryCtx,
  subscription: Doc<"changelogSubscribers">
): Promise<Doc<"changelogSubscribers">[]> => {
  const email = await subscriberAddress(ctx, subscription);
  const others = email
    ? await subscriptionsOfAddress(ctx, subscription.organizationId, email)
    : [];
  return [
    subscription,
    ...others.filter((other) => other._id !== subscription._id),
  ];
};
