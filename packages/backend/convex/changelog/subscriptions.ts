import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internalMutation, mutation, query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import {
  isCallerVerifiedEmail,
  normalizeSubscriberEmail,
  sendSubscriptionConfirmation,
} from "../email/subscription_confirmation";
import { isOrgMemberViewer, requireAuthUser } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";
import { countAudience } from "./announcements/audience_count";
import { sameAddressSubscriptions } from "./subscribers/addresses";
import {
  confirmSubscription,
  emailLinkResult,
  resumeEmails,
  stopEmails,
} from "./subscribers/by_token";

const EXPIRED_UNSUBSCRIBE_LINK = "This link has expired.";

/** Release notes reach subscribers by email, so only an audience that may read the changelog can subscribe. */
const requireChangelogAudience = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizations">> => {
  const org = await ctx.db.get(organizationId);
  if (
    !(org && (org.isPublic || (await isOrgMemberViewer(ctx, organizationId))))
  ) {
    throw new Error("Workspace not found");
  }
  return org;
};

const subscriptionOfUser = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  userId: string
): Promise<Doc<"changelogSubscribers"> | null> =>
  ctx.db
    .query("changelogSubscribers")
    .withIndex("by_user_org", (q) =>
      q.eq("userId", userId).eq("organizationId", organizationId)
    )
    .unique();

/**
 * How many people a release can be emailed to (team only), and whether the plan
 * sends release emails at all. For one release, use
 * `changelog.announcements.queries.getAudience`.
 */
export const getAnnouncementAudience = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }
    const { isPartial, subscribers } = await countAudience(ctx, {
      organizationId: args.organizationId,
      requestIds: [],
    });
    const tier = await getOrgTier(ctx, args.organizationId);
    return {
      emailsEnabled: PLAN_LIMITS[tier].releaseEmails,
      isPartial,
      subscriberCount: subscribers,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      emailsEnabled: v.boolean(),
      /** There are more subscribers than were counted. */
      isPartial: v.boolean(),
      subscriberCount: v.number(),
    })
  ),
});

export const isSubscribed = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const subscription = user
      ? await subscriptionOfUser(ctx, args.organizationId, user._id)
      : null;
    return subscription !== null && subscription.unsubscribedAt === undefined;
  },
  returns: v.boolean(),
});

export const subscribe = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    await requireChangelogAudience(ctx, args.organizationId);

    const existing = await subscriptionOfUser(
      ctx,
      args.organizationId,
      user._id
    );
    if (existing) {
      await ctx.db.patch(existing._id, { unsubscribedAt: undefined });
      return existing._id;
    }
    return await ctx.db.insert("changelogSubscribers", {
      organizationId: args.organizationId,
      subscribedAt: Date.now(),
      unsubscribeToken: crypto.randomUUID(),
      userId: user._id,
    });
  },
  returns: v.id("changelogSubscribers"),
});

/** Stops every email to this person, also when they once typed their address. */
export const unsubscribe = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    const subscription = await subscriptionOfUser(
      ctx,
      args.organizationId,
      user._id
    );
    const rows = subscription
      ? await sameAddressSubscriptions(ctx, subscription)
      : [];
    for (const row of rows) {
      await ctx.db.delete(row._id);
    }
    return true;
  },
  returns: v.boolean(),
});

/** Stores the address and returns the token it has to be confirmed with, if any. */
const saveSubscriber = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  email: string
): Promise<string | undefined> => {
  const existing = await ctx.db
    .query("changelogSubscribers")
    .withIndex("by_email_org", (q) =>
      q.eq("email", email).eq("organizationId", organizationId)
    )
    .first();
  const isActive =
    existing !== null &&
    existing.confirmationToken === undefined &&
    existing.unsubscribedAt === undefined;
  if (isActive) {
    return;
  }
  // Whoever left has to confirm again: anybody could have typed the address.
  const confirmationToken = (await isCallerVerifiedEmail(ctx, email))
    ? undefined
    : (existing?.confirmationToken ?? crypto.randomUUID());
  if (existing) {
    await ctx.db.patch(existing._id, {
      confirmationToken,
      unsubscribedAt: undefined,
    });
  } else {
    await ctx.db.insert("changelogSubscribers", {
      confirmationToken,
      email,
      organizationId,
      subscribedAt: Date.now(),
      unsubscribeToken: crypto.randomUUID(),
    });
  }
  return confirmationToken;
};

/** Anonymous addresses stay pending until confirmed. */
export const subscribeByEmail = mutation({
  args: {
    email: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const email = normalizeSubscriberEmail(args.email);
    const org = await requireChangelogAudience(ctx, args.organizationId);
    await rateLimiter.limit(ctx, "emailSubscriptionPerOrg", {
      key: args.organizationId,
      throws: true,
    });
    const token = await saveSubscriber(ctx, args.organizationId, email);
    if (token) {
      await sendSubscriptionConfirmation(ctx, {
        email,
        list: "changelog",
        organizationId: org._id,
        organizationName: org.name,
        token,
      });
    }
    return null;
  },
  returns: v.null(),
});

/** The link in the confirmation email. Opening it twice is fine. */
export const confirmByToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const result = await confirmSubscription(ctx, args.token);
    if (!result) {
      throw new ConvexError(
        "This link has expired. Subscribe again to get a new one."
      );
    }
    return result;
  },
  returns: emailLinkResult,
});

/** The link in every release email. No account needed, and it can be undone. */
export const unsubscribeByToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const result = await stopEmails(ctx, args.token);
    if (!result) {
      throw new ConvexError(EXPIRED_UNSUBSCRIBE_LINK);
    }
    return result;
  },
  returns: emailLinkResult,
});

/** Undoes `unsubscribeByToken` with the same token, for 30 days. */
export const resubscribeByToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const result = await resumeEmails(ctx, args.token);
    if (!result) {
      throw new ConvexError(EXPIRED_UNSUBSCRIBE_LINK);
    }
    return result;
  },
  returns: emailLinkResult,
});

/** RFC 8058 one-click unsubscribe posted by mail clients. */
export const unsubscribeOneClick = internalMutation({
  args: { token: v.string() },
  handler: async (ctx, args) => (await stopEmails(ctx, args.token)) !== null,
  returns: v.boolean(),
});
