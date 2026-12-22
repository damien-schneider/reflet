import { v } from "convex/values";
import { query } from "../../_generated/server";
import { requireAuthUser } from "../../shared/access";
import { isOrgAdminViewer } from "../access";
import { resolveMessageSenders } from "../people";

const MAX_NOTES = 200;

export const list = query({
  args: { conversationId: v.id("supportConversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (
      !(
        conversation &&
        (await isOrgAdminViewer(ctx, conversation.organizationId))
      )
    ) {
      return [];
    }
    const viewer = await requireAuthUser(ctx);
    const newestFirst = await ctx.db
      .query("supportNotes")
      .withIndex("by_conversation_created", (q) =>
        q.eq("conversationId", conversation._id)
      )
      .order("desc")
      .take(MAX_NOTES);
    const authors = await resolveMessageSenders(
      ctx,
      newestFirst.map((note) => note.authorId)
    );
    return newestFirst.reverse().map((note) => {
      const author = authors.get(note.authorId);
      return {
        _id: note._id,
        author: { image: author?.image, name: author?.name ?? author?.email },
        body: note.body,
        createdAt: note.createdAt,
        isOwn: note.authorId === viewer._id,
      };
    });
  },
  returns: v.array(
    v.object({
      _id: v.id("supportNotes"),
      author: v.object({
        image: v.optional(v.string()),
        name: v.optional(v.string()),
      }),
      body: v.string(),
      createdAt: v.number(),
      isOwn: v.boolean(),
    })
  ),
});
