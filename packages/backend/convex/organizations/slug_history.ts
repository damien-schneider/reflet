import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const findSlugHistory = (ctx: QueryCtx, slug: string) =>
  ctx.db
    .query("organizationSlugHistory")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();

/**
 * Resolves a slug to its organization, following slugs the organization used
 * before so links shared under an old name keep working.
 */
export const findOrganizationBySlug = async (
  ctx: QueryCtx,
  slug: string
): Promise<Doc<"organizations"> | null> => {
  const organization = await ctx.db
    .query("organizations")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  if (organization) {
    return organization;
  }
  const previous = await findSlugHistory(ctx, slug);
  return previous ? await ctx.db.get(previous.organizationId) : null;
};

/**
 * Another organization's old slug stays reserved: handing it over would send
 * that organization's shared links to a stranger's board.
 */
export const isSlugHeldByAnotherOrganization = async (
  ctx: QueryCtx,
  options: { organizationId?: Id<"organizations">; slug: string }
): Promise<boolean> => {
  const previous = await findSlugHistory(ctx, options.slug);
  return (
    previous !== null && previous.organizationId !== options.organizationId
  );
};

export const recordSlugChange = async (
  ctx: MutationCtx,
  options: { from: string; organizationId: Id<"organizations">; to: string }
): Promise<void> => {
  const reclaimed = await findSlugHistory(ctx, options.to);
  if (reclaimed) {
    await ctx.db.delete(reclaimed._id);
  }
  await ctx.db.insert("organizationSlugHistory", {
    createdAt: Date.now(),
    organizationId: options.organizationId,
    slug: options.from,
  });
};
