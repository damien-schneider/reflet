import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { deleteScreenshotRecord } from "../feedback/screenshots";
import { captureSourceValidator } from "../feedback/tableFields";
import { requireOwned } from "./owned_record";

export const listScreenshots = internalQuery({
  args: {
    feedbackId: v.id("feedback"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOwned(ctx, "feedback", {
      id: args.feedbackId,
      organizationId: args.organizationId,
    });

    const screenshots = await ctx.db
      .query("feedbackScreenshots")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", args.feedbackId))
      .collect();

    return await Promise.all(
      screenshots.map(async (s) => ({
        _id: s._id,
        captureSource: s.captureSource,
        createdAt: s.createdAt,
        filename: s.filename,
        mimeType: s.mimeType,
        pageUrl: s.pageUrl,
        size: s.size,
        url: s.annotatedStorageId
          ? await ctx.storage.getUrl(s.annotatedStorageId)
          : await ctx.storage.getUrl(s.storageId),
      }))
    );
  },
  returns: v.array(
    v.object({
      _id: v.id("feedbackScreenshots"),
      captureSource: captureSourceValidator,
      createdAt: v.number(),
      filename: v.string(),
      mimeType: v.string(),
      pageUrl: v.optional(v.string()),
      size: v.number(),
      url: v.union(v.string(), v.null()),
    })
  ),
});

export const deleteScreenshot = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    screenshotId: v.id("feedbackScreenshots"),
  },
  handler: async (ctx, args) => {
    const screenshot = await requireOwned(ctx, "feedbackScreenshots", {
      id: args.screenshotId,
      organizationId: args.organizationId,
    });

    await deleteScreenshotRecord(ctx, screenshot);

    return null;
  },
  returns: v.null(),
});
