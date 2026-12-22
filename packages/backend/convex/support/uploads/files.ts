import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { inspectFreshUpload } from "../../shared/fresh_upload";
import {
  ATTACHMENT_UPLOAD_POLICY,
  attachmentFilename,
  MAX_ATTACHMENTS_PER_EMAIL,
} from "../email/inbound/attachments";

/** A file the sender has just posted to an upload URL. */
export const messageUpload = v.object({
  filename: v.string(),
  storageId: v.id("_storage"),
});

type MessageUpload = Infer<typeof messageUpload>;

export interface MessageFile {
  contentType: string;
  filename: string;
  size: number;
  storageId: Id<"_storage">;
}

const UPLOAD_ERRORS = {
  content_type: "Only PNG, JPEG, WebP, GIF and PDF files can be attached.",
  missing: "This file is no longer available. Attach it again.",
  too_large: "Files must be 10 MB or smaller.",
} as const;

export const requireMessageFiles = async (
  ctx: MutationCtx,
  uploads: MessageUpload[] | undefined
): Promise<MessageFile[]> => {
  const requested = uploads ?? [];
  if (requested.length > MAX_ATTACHMENTS_PER_EMAIL) {
    throw new ConvexError(
      `Attach up to ${MAX_ATTACHMENTS_PER_EMAIL} files to a message.`
    );
  }
  if (
    new Set(requested.map((upload) => upload.storageId)).size !==
    requested.length
  ) {
    throw new ConvexError("The same file was attached twice.");
  }
  const files: MessageFile[] = [];
  for (const { filename, storageId } of requested) {
    const upload = await inspectFreshUpload(
      ctx,
      storageId,
      ATTACHMENT_UPLOAD_POLICY
    );
    if (!upload.ok) {
      throw new ConvexError(UPLOAD_ERRORS[upload.reason]);
    }
    files.push({
      contentType: upload.contentType,
      filename: attachmentFilename(filename),
      size: upload.size,
      storageId,
    });
  }
  return files;
};

export const attachMessageFiles = async (
  ctx: MutationCtx,
  message: {
    conversationId: Id<"supportConversations">;
    messageId: Id<"supportMessages">;
  },
  files: MessageFile[]
): Promise<void> => {
  for (const { storageId, ...file } of files) {
    const attachmentId = await ctx.db.insert("supportAttachments", {
      ...file,
      ...message,
      file: { kind: "stored", storageId },
    });
    // The type so far is only what the sender claimed.
    await ctx.scheduler.runAfter(
      0,
      internal.support.uploads.verify.verifyAttachment,
      { attachmentId }
    );
  }
};
