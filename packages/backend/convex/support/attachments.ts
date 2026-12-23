import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { skippedAttachmentReason } from "./email/tableFields";

export const supportAttachmentView = v.object({
  contentType: v.string(),
  filename: v.string(),
  id: v.id("supportAttachments"),
  size: v.number(),
  skipped: v.optional(skippedAttachmentReason),
  url: v.union(v.string(), v.null()),
});

const MAX_ATTACHMENTS_PER_CONVERSATION = 1000;

export type SupportAttachmentView = Infer<typeof supportAttachmentView>;

export const attachmentViewsByMessage = async (
  ctx: QueryCtx,
  conversationId: Id<"supportConversations">
): Promise<Map<Id<"supportMessages">, SupportAttachmentView[]>> => {
  const attachments = await ctx.db
    .query("supportAttachments")
    .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
    .order("desc")
    .take(MAX_ATTACHMENTS_PER_CONVERSATION);

  const views = new Map<Id<"supportMessages">, SupportAttachmentView[]>();
  for (const attachment of attachments.reverse()) {
    const { file } = attachment;
    const view: SupportAttachmentView = {
      contentType: attachment.contentType,
      filename: attachment.filename,
      id: attachment._id,
      size: attachment.size,
      ...(file.kind === "stored"
        ? { url: await ctx.storage.getUrl(file.storageId) }
        : { skipped: file.reason, url: null }),
    };
    views.set(attachment.messageId, [
      ...(views.get(attachment.messageId) ?? []),
      view,
    ]);
  }
  return views;
};
