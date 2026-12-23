import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { mutation, query } from "../../_generated/server";
import { authComponent } from "../../auth/auth";
import { requireOrgAdmin } from "../../shared/access";
import { goneError } from "../../shared/gone";
import { sameAddressSubscriptions } from "./addresses";

const MAX_PAGE_SIZE = 100;

const subscriberRow = v.object({
  email: v.string(),
  id: v.id("changelogSubscribers"),
  image: v.union(v.string(), v.null()),
  /** Known only for people who subscribed while signed in. */
  name: v.union(v.string(), v.null()),
  /** `waiting`: the address has not been confirmed yet, so it gets no email. */
  state: v.union(v.literal("confirmed"), v.literal("waiting")),
  subscribedAt: v.number(),
});

const rowOf = async (
  ctx: QueryCtx,
  subscriber: Doc<"changelogSubscribers">
): Promise<typeof subscriberRow.type | null> => {
  const account = subscriber.userId
    ? await authComponent.getAnyUserById(ctx, subscriber.userId)
    : null;
  const email = subscriber.email ?? account?.email;
  return email
    ? {
        email,
        id: subscriber._id,
        image: account?.image ?? null,
        name: account?.name ?? null,
        state:
          subscriber.confirmationToken === undefined ? "confirmed" : "waiting",
        subscribedAt: subscriber.subscribedAt,
      }
    : null;
};

/** Admins only: these are the email addresses of customers. */
export const list = query({
  args: {
    organizationId: v.id("organizations"),
    paginationOpts: paginationOptsValidator,
    /** Keeps addresses and names containing this text. Pages can come out short. */
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "see subscribers");
    const result = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .filter((q) => q.eq(q.field("unsubscribedAt"), undefined))
      .paginate({
        ...args.paginationOpts,
        numItems: Math.min(args.paginationOpts.numItems, MAX_PAGE_SIZE),
      });
    const rows = await Promise.all(
      result.page.map((subscriber) => rowOf(ctx, subscriber))
    );
    const search = args.search?.trim().toLowerCase() ?? "";
    return {
      continueCursor: result.continueCursor,
      isDone: result.isDone,
      page: rows
        .filter((row) => row !== null)
        .filter((row) =>
          `${row.email} ${row.name ?? ""}`.toLowerCase().includes(search)
        ),
    };
  },
  returns: v.object({
    continueCursor: v.string(),
    isDone: v.boolean(),
    page: v.array(subscriberRow),
  }),
});

/** Removes the address, however many ways it subscribed. */
export const remove = mutation({
  args: { id: v.id("changelogSubscribers") },
  handler: async (ctx, args) => {
    const subscriber = await ctx.db.get(args.id);
    if (!subscriber) {
      throw goneError("subscriber");
    }
    await requireOrgAdmin(ctx, subscriber.organizationId, "remove subscribers");
    for (const row of await sameAddressSubscriptions(ctx, subscriber)) {
      await ctx.db.delete(row._id);
    }
    return null;
  },
  returns: v.null(),
});
