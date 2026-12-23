import { v } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import {
  deriveSlugFromName,
  isValidSlug,
  slugify,
  withRandomSuffix,
} from "./slug";
import { isSlugHeldByAnotherOrganization } from "./slug_history";

const LAST_NUMBERED_TRY = 9;

const isFree = async (ctx: QueryCtx, slug: string): Promise<boolean> => {
  const holder = await ctx.db
    .query("organizations")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  return !(holder || (await isSlugHeldByAnotherOrganization(ctx, { slug })));
};

/** "acme", then "acme-2" to "acme-9", then "acme-k3f9x2". */
const findFreeSlug = async (ctx: QueryCtx, name: string): Promise<string> => {
  const preferred = deriveSlugFromName(name);
  if (await isFree(ctx, preferred)) {
    return preferred;
  }
  for (let number = 2; number <= LAST_NUMBERED_TRY; number += 1) {
    const numbered = `${preferred}-${number}`;
    if (isValidSlug(numbered) && (await isFree(ctx, numbered))) {
      return numbered;
    }
  }
  return withRandomSuffix(preferred);
};

/**
 * The address a new workspace with this name would get, for the form that
 * creates it. Null while the name is empty or nobody is signed in.
 */
export const forName = query({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!(user && slugify(args.name))) {
      return null;
    }
    const slug = await findFreeSlug(ctx, args.name);
    return { isTaken: slug !== slugify(args.name), slug };
  },
  returns: v.union(
    v.object({
      /** The plain name is used by someone else or reserved. */
      isTaken: v.boolean(),
      slug: v.string(),
    }),
    v.null()
  ),
});
