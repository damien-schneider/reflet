import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { isStorageAttached } from "../shared/fresh_upload";
import { hasPublicAddress } from "./public_files";

const FILES_PER_RUN = 100;
const TIME_TO_ATTACH_MS = 24 * 60 * 60 * 1000;

const isInUse = async (
  ctx: QueryCtx,
  storageId: Id<"_storage">
): Promise<boolean> =>
  (await isStorageAttached(ctx, storageId)) ||
  (await hasPublicAddress(ctx, storageId));

/**
 * Deletes files that were uploaded and never attached. An upload is good for
 * half an hour, so after a day nothing can still pick it up. Each file is
 * looked at once: deleting one that was in use is up to whatever used it.
 */
export const removeUnusedFiles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const progress = await ctx.db.query("uploadSweeps").first();
    if (!progress) {
      // Addresses given out before this were not remembered, so older files stay.
      await ctx.db.insert("uploadSweeps", { checkedUntil: now });
      return null;
    }

    const files = await ctx.db.system
      .query("_storage")
      .withIndex("by_creation_time", (q) =>
        q
          .gt("_creationTime", progress.checkedUntil)
          .lt("_creationTime", now - TIME_TO_ATTACH_MS)
      )
      .take(FILES_PER_RUN);
    for (const { _id: storageId } of files) {
      if (!(await isInUse(ctx, storageId))) {
        await ctx.storage.delete(storageId);
      }
    }

    const last = files.at(-1);
    if (last) {
      await ctx.db.patch(progress._id, { checkedUntil: last._creationTime });
    }
    if (files.length === FILES_PER_RUN) {
      await ctx.scheduler.runAfter(
        0,
        internal.uploads.sweep.removeUnusedFiles,
        {}
      );
    }
    return null;
  },
  returns: v.null(),
});
