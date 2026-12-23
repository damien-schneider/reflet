import { v } from "convex/values";
import { internal } from "../../_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../../_generated/server";
import { sniffAttachmentType } from "../email/inbound/attachments";

export const getStoredFile = internalQuery({
  args: { attachmentId: v.id("supportAttachments") },
  handler: async (ctx, args) => {
    const attachment = await ctx.db.get(args.attachmentId);
    return attachment?.file.kind === "stored"
      ? {
          contentType: attachment.contentType,
          storageId: attachment.file.storageId,
        }
      : null;
  },
  returns: v.union(
    v.object({ contentType: v.string(), storageId: v.id("_storage") }),
    v.null()
  ),
});

export const discardAttachment = internalMutation({
  args: { attachmentId: v.id("supportAttachments") },
  handler: async (ctx, args) => {
    const attachment = await ctx.db.get(args.attachmentId);
    if (attachment?.file.kind !== "stored") {
      return null;
    }
    await ctx.storage.delete(attachment.file.storageId);
    await ctx.db.patch(attachment._id, {
      file: { kind: "skipped", reason: "unsupported_type" },
    });
    return null;
  },
  returns: v.null(),
});

/** Same check as inbound email: the bytes decide the type, not the sender. */
export const verifyAttachment = internalAction({
  args: { attachmentId: v.id("supportAttachments") },
  handler: async (ctx, args): Promise<null> => {
    const file = await ctx.runQuery(
      internal.support.uploads.verify.getStoredFile,
      args
    );
    if (!file) {
      return null;
    }
    const blob = await ctx.storage.get(file.storageId);
    const actualType =
      blob && sniffAttachmentType(new Uint8Array(await blob.arrayBuffer()));
    if (actualType !== file.contentType) {
      await ctx.runMutation(
        internal.support.uploads.verify.discardAttachment,
        args
      );
    }
    return null;
  },
  returns: v.null(),
});
