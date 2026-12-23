import { v } from "convex/values";
import { mutation } from "../../_generated/server";
import { requireOrgAdmin } from "../../shared/access";
import { requireConversationAdmin } from "../access";
import { requireMessageBody } from "../conversation_writes";

/** Writes only the note: a preview or an unread count would reach the customer. */
export const add = mutation({
  args: {
    body: v.string(),
    conversationId: v.id("supportConversations"),
  },
  handler: async (ctx, args) => {
    const { conversation, user } = await requireConversationAdmin(
      ctx,
      args.conversationId,
      "write team notes"
    );
    return await ctx.db.insert("supportNotes", {
      authorId: user._id,
      body: requireMessageBody(args.body),
      conversationId: conversation._id,
      createdAt: Date.now(),
      organizationId: conversation.organizationId,
    });
  },
  returns: v.id("supportNotes"),
});

export const remove = mutation({
  args: { noteId: v.id("supportNotes") },
  handler: async (ctx, args) => {
    const note = await ctx.db.get(args.noteId);
    if (!note) {
      return null;
    }
    await requireOrgAdmin(ctx, note.organizationId, "delete team notes");
    await ctx.db.delete(note._id);
    return null;
  },
  returns: v.null(),
});
