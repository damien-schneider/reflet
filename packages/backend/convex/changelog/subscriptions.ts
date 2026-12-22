import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "../_generated/server";
import { authComponent } from "../auth/auth";
import { findUserIdByEmail } from "../auth/helpers";
import { getOrgTier } from "../billing/org_subscription";
import {
  isCallerVerifiedEmail,
  normalizeSubscriberEmail,
  sendSubscriptionConfirmation,
} from "../email/subscription_confirmation";
import { isOrgMemberViewer, requireAuthUser } from "../shared/access";
import { rateLimiter } from "../shared/rate_limits";

function generateUnsubscribeToken(): string {
  return crypto.randomUUID();
}

/** Release notes reach subscribers by email, so only an audience that may read the changelog can subscribe. */
const requireChangelogAudience = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizations">> => {
  const org = await ctx.db.get(organizationId);
  if (!org) {
    throw new Error("Organization not found");
  }
  if (!(org.isPublic || (await isOrgMemberViewer(ctx, organizationId)))) {
    throw new Error("Organization not found");
  }
  return org;
};

/**
 * Who a publish will email (team only): confirmed subscribers, and whether the
 * plan sends release emails at all (they need Pro).
 */
export const getAnnouncementAudience = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await isOrgMemberViewer(ctx, args.organizationId))) {
      return null;
    }

    const subscribers = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return {
      emailsEnabled: (await getOrgTier(ctx, args.organizationId)) === "pro",
      subscriberCount: subscribers.filter(
        (subscriber) => subscriber.confirmationToken === undefined
      ).length,
    };
  },
  returns: v.union(
    v.null(),
    v.object({ emailsEnabled: v.boolean(), subscriberCount: v.number() })
  ),
});

/**
 * Check if user is subscribed to changelog
 */
export const isSubscribed = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return false;
    }

    const subscription = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_user_org", (q) =>
        q.eq("userId", user._id).eq("organizationId", args.organizationId)
      )
      .unique();

    return !!subscription;
  },
});

/**
 * Subscribe to changelog updates
 */
export const subscribe = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);
    await requireChangelogAudience(ctx, args.organizationId);

    // Check if already subscribed
    const existing = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_user_org", (q) =>
        q.eq("userId", user._id).eq("organizationId", args.organizationId)
      )
      .unique();

    if (existing) {
      return existing._id;
    }

    const subscriberId = await ctx.db.insert("changelogSubscribers", {
      organizationId: args.organizationId,
      subscribedAt: Date.now(),
      unsubscribeToken: generateUnsubscribeToken(),
      userId: user._id,
    });

    return subscriberId;
  },
});

/**
 * Unsubscribe from changelog updates
 */
export const unsubscribe = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const subscription = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_user_org", (q) =>
        q.eq("userId", user._id).eq("organizationId", args.organizationId)
      )
      .unique();

    if (subscription) {
      await ctx.db.delete(subscription._id);
    }

    return true;
  },
});

/**
 * Subscribe to changelog by email; anonymous addresses stay pending until confirmed
 */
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

    const existing = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_email_org", (q) =>
        q.eq("email", email).eq("organizationId", args.organizationId)
      )
      .first();
    const isVerifiedOwner = await isCallerVerifiedEmail(ctx, email);

    const isConfirmed =
      existing !== null && existing.confirmationToken === undefined;
    if (isConfirmed) {
      return null;
    }
    if (existing && isVerifiedOwner) {
      await ctx.db.patch(existing._id, { confirmationToken: undefined });
      return null;
    }

    const confirmationToken =
      existing?.confirmationToken ??
      (isVerifiedOwner ? undefined : crypto.randomUUID());
    if (!existing) {
      await ctx.db.insert("changelogSubscribers", {
        confirmationToken,
        email,
        organizationId: args.organizationId,
        subscribedAt: Date.now(),
        unsubscribeToken: generateUnsubscribeToken(),
      });
    }
    if (confirmationToken) {
      await sendSubscriptionConfirmation(ctx, {
        email,
        list: "changelog",
        organizationName: org.name,
        token: confirmationToken,
      });
    }
    return null;
  },
  returns: v.null(),
});

/**
 * Confirm a pending email subscription (double opt-in link)
 */
export const confirmByToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const subscription = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_confirmation_token", (q) =>
        q.eq("confirmationToken", args.token)
      )
      .unique();

    if (!subscription) {
      throw new Error("Invalid or expired confirmation link");
    }

    await ctx.db.patch(subscription._id, { confirmationToken: undefined });
    return null;
  },
  returns: v.null(),
});

/** A subscriber row holds an address directly or through the signed-in account. */
const subscriberAddress = async (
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
  return user?.email.toLowerCase();
};

/** The same person can subscribe signed in and by email; one unsubscribe link stops both. */
const sameAddressSubscriptions = async (
  ctx: QueryCtx,
  subscription: Doc<"changelogSubscribers">
): Promise<Doc<"changelogSubscribers">[]> => {
  const { organizationId } = subscription;
  const email = await subscriberAddress(ctx, subscription);
  const userId =
    subscription.userId ?? (email ? await findUserIdByEmail(ctx, email) : null);
  const byEmail = email
    ? await ctx.db
        .query("changelogSubscribers")
        .withIndex("by_email_org", (q) =>
          q.eq("email", email).eq("organizationId", organizationId)
        )
        .collect()
    : [];
  const byUser = userId
    ? await ctx.db
        .query("changelogSubscribers")
        .withIndex("by_user_org", (q) =>
          q.eq("userId", userId).eq("organizationId", organizationId)
        )
        .collect()
    : [];
  return [subscription, ...byEmail, ...byUser];
};

/** Removes every subscription of the token's address; false when the token is unknown. */
const unsubscribeWithToken = async (
  ctx: MutationCtx,
  token: string
): Promise<boolean> => {
  const subscription = await ctx.db
    .query("changelogSubscribers")
    .withIndex("by_unsubscribe_token", (q) => q.eq("unsubscribeToken", token))
    .unique();
  if (!subscription) {
    return false;
  }

  const rows = await sameAddressSubscriptions(ctx, subscription);
  for (const id of new Set(rows.map((row) => row._id))) {
    await ctx.db.delete(id);
  }
  return true;
};

/**
 * Unsubscribe from changelog by token (the link in every release email)
 */
export const unsubscribeByToken = mutation({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    if (!(await unsubscribeWithToken(ctx, args.token))) {
      throw new Error("Invalid or expired unsubscribe token");
    }
    return true;
  },
  returns: v.boolean(),
});

/** RFC 8058 one-click unsubscribe posted by mail clients. */
export const unsubscribeOneClick = internalMutation({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => await unsubscribeWithToken(ctx, args.token),
  returns: v.boolean(),
});

/**
 * Confirmed subscriber addresses for a release email (internal use only),
 * one per address even when it subscribed both signed in and by email.
 */
export const getRecipientsByOrganization = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const subscribers = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    const recipients = new Map<string, string>();
    for (const subscriber of subscribers) {
      if (subscriber.confirmationToken !== undefined) {
        continue;
      }
      const email = await subscriberAddress(ctx, subscriber);
      if (email && !recipients.has(email)) {
        recipients.set(email, subscriber.unsubscribeToken);
      }
    }
    return [...recipients].map(([email, unsubscribeToken]) => ({
      email,
      unsubscribeToken,
    }));
  },
  returns: v.array(
    v.object({ email: v.string(), unsubscribeToken: v.string() })
  ),
});
