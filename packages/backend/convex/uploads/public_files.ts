import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export const hasPublicAddress = async (
  ctx: QueryCtx,
  storageId: Id<"_storage">
): Promise<boolean> =>
  (await ctx.db
    .query("publicFiles")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first()) !== null;

/** The address of a stored file, remembered because any text may show it now. */
export const giveOutAddress = async (
  ctx: MutationCtx,
  storageId: Id<"_storage">
): Promise<string | null> => {
  const url = await ctx.storage.getUrl(storageId);
  if (url && !(await hasPublicAddress(ctx, storageId))) {
    await ctx.db.insert("publicFiles", { storageId, url });
  }
  return url;
};

const isOurFile = async (ctx: QueryCtx, url: string): Promise<boolean> =>
  (await ctx.db
    .query("publicFiles")
    .withIndex("by_url", (q) => q.eq("url", url))
    .first()) !== null;

/**
 * A picture on somebody else’s server tells its owner who reads the request.
 * `kept` are the files it has already, which may stay whatever they are.
 */
export const requireOurFiles = async (
  ctx: QueryCtx,
  attachments: string[] = [],
  kept: string[] = []
): Promise<void> => {
  for (const url of attachments) {
    if (!(kept.includes(url) || (await isOurFile(ctx, url)))) {
      throw new ConvexError(
        "Upload the file here. A link to a file somewhere else can’t be attached."
      );
    }
  }
};
