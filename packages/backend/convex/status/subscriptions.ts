import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { orgPublicBaseUrl } from "../domains/publicUrl";
import {
  isCallerVerifiedEmail,
  normalizeSubscriberEmail,
  sendSubscriptionConfirmation,
} from "../email/subscription_confirmation";
import { requireOrgMember } from "../shared/access";
import { cappedCountValidator, countUpTo } from "../shared/capped_count";
import { rateLimiter } from "../shared/rate_limits";

const MAX_COUNTED_SUBSCRIBERS = 2000;

/** People who get status emails; addresses still to be confirmed are not counted. */
export const getConfirmedSubscriberCount = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    return await countUpTo(
      ctx.db
        .query("statusSubscribers")
        .withIndex("by_org_confirmation", (q) =>
          q
            .eq("organizationId", args.organizationId)
            .eq("confirmationToken", undefined)
        ),
      MAX_COUNTED_SUBSCRIBERS
    );
  },
  returns: cappedCountValidator,
});

export const subscribe = mutation({
  args: {
    email: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const email = normalizeSubscriberEmail(args.email);
    const organization = await ctx.db.get(args.organizationId);
    if (!organization?.isPublic) {
      throw new Error("Workspace not found");
    }
    await rateLimiter.limit(ctx, "emailSubscriptionPerOrg", {
      key: args.organizationId,
      throws: true,
    });

    const existing = await ctx.db
      .query("statusSubscribers")
      .withIndex("by_email_org", (q) =>
        q.eq("email", email).eq("organizationId", args.organizationId)
      )
      .unique();
    if (existing && !existing.confirmationToken) {
      return null;
    }
    const isVerifiedOwner = await isCallerVerifiedEmail(ctx, email);
    if (existing && isVerifiedOwner) {
      await ctx.db.patch(existing._id, { confirmationToken: undefined });
      return null;
    }

    const confirmationToken =
      existing?.confirmationToken ??
      (isVerifiedOwner ? undefined : crypto.randomUUID());
    if (!existing) {
      await ctx.db.insert("statusSubscribers", {
        confirmationToken,
        email,
        organizationId: args.organizationId,
        subscribedAt: Date.now(),
        unsubscribeToken: crypto.randomUUID(),
      });
    }
    if (confirmationToken) {
      await sendSubscriptionConfirmation(ctx, {
        email,
        list: "status",
        organizationId: organization._id,
        organizationName: organization.name,
        token: confirmationToken,
      });
    }
    return null;
  },
  returns: v.null(),
});

export const confirm = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const subscriber = await ctx.db
      .query("statusSubscribers")
      .withIndex("by_confirmation_token", (q) =>
        q.eq("confirmationToken", args.token)
      )
      .unique();

    if (!subscriber) {
      throw new ConvexError(
        "This link has expired. Subscribe again to get a new one."
      );
    }

    await ctx.db.patch(subscriber._id, { confirmationToken: undefined });
    const organization = await ctx.db.get(subscriber.organizationId);
    return organization
      ? {
          organizationName: organization.name,
          statusPageUrl: `${orgPublicBaseUrl(organization)}/status`,
        }
      : null;
  },
  returns: v.union(
    v.null(),
    v.object({ organizationName: v.string(), statusPageUrl: v.string() })
  ),
});

export const unsubscribe = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const subscriber = await ctx.db
      .query("statusSubscribers")
      .withIndex("by_unsubscribe_token", (q) =>
        q.eq("unsubscribeToken", args.token)
      )
      .unique();

    if (!subscriber) {
      return { organizationName: null, success: false };
    }

    await ctx.db.delete(subscriber._id);
    const organization = await ctx.db.get(subscriber.organizationId);
    return { organizationName: organization?.name ?? null, success: true };
  },
  returns: v.object({
    organizationName: v.union(v.string(), v.null()),
    success: v.boolean(),
  }),
});
