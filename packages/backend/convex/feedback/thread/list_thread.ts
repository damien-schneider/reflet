import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import type { Person, PersonResolver } from "../people/person";
import { externalPerson, personKind } from "../people/person";
import { teamCommentAuthor } from "../team_comment_author";
import { DELETED_COMMENT_BODY, withoutEmptyPlaces } from "./deleted_comment";

const MAX_COMMENTS = 500;

export const listedComment = v.object({
  _creationTime: v.number(),
  _id: v.id("comments"),
  attachments: v.array(v.string()),
  author: v.optional(
    v.object({
      company: v.optional(v.string()),
      email: v.optional(v.string()),
      image: v.optional(v.string()),
      name: v.optional(v.string()),
    })
  ),
  body: v.string(),
  canDelete: v.boolean(),
  canEdit: v.boolean(),
  createdAt: v.number(),
  /** Set when its author took it back. There are answers to it, so its place stays. */
  deletedAt: v.optional(v.number()),
  feedbackId: v.id("feedback"),
  isInternal: v.boolean(),
  isOfficial: v.boolean(),
  isTeam: v.boolean(),
  kind: personKind,
  parentId: v.optional(v.id("comments")),
  updatedAt: v.number(),
});

type ListedComment = Infer<typeof listedComment>;

interface ThreadViewer {
  isAdmin: boolean;
  isMember: boolean;
  organization: Doc<"organizations">;
  people: PersonResolver;
  userId: string | undefined;
}

const shownAuthor = (person: Person): ListedComment["author"] => ({
  company: person.company ?? undefined,
  email: person.email,
  image: person.image ?? undefined,
  name: person.name ?? undefined,
});

/** Who wrote a comment. Raw user and widget-user ids never leave the server. */
async function writerOf(
  ctx: QueryCtx,
  comment: Doc<"comments">,
  viewer: ThreadViewer
): Promise<Pick<ListedComment, "author" | "isTeam" | "kind">> {
  if (comment.authorId) {
    const person = await viewer.people.accountPerson(comment.authorId);
    return {
      author: shownAuthor(person),
      isTeam: comment.isOfficial || person.kind === "team",
      kind: person.kind,
    };
  }
  const externalUser = comment.externalUserId
    ? await ctx.db.get(comment.externalUserId)
    : null;
  if (externalUser) {
    const person = externalPerson(externalUser, viewer.isMember);
    return {
      author: shownAuthor(person),
      isTeam: comment.isOfficial,
      kind: person.kind,
    };
  }
  return {
    author: teamCommentAuthor(comment, viewer),
    isTeam: comment.isOfficial,
    kind: comment.isOfficial ? "cli" : "visitor",
  };
}

/** The latest comments of a request, oldest first, as one viewer may see them. */
export async function listThread(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  viewer: ThreadViewer
): Promise<ListedComment[]> {
  const latest = await ctx.db
    .query("comments")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .order("desc")
    .take(MAX_COMMENTS);
  const visible = withoutEmptyPlaces(
    latest
      .filter((comment) => viewer.isMember || !comment.isInternal)
      .reverse()
      .sort((a, b) => a.createdAt - b.createdAt)
  );

  return await Promise.all(
    visible.map(async (comment) => {
      const isOwn =
        viewer.userId !== undefined && comment.authorId === viewer.userId;
      return {
        _creationTime: comment._creationTime,
        _id: comment._id,
        attachments: comment.attachments ?? [],
        body: comment.deletedAt ? DELETED_COMMENT_BODY : comment.body,
        canDelete: isOwn || viewer.isAdmin,
        canEdit: isOwn,
        createdAt: comment.createdAt,
        deletedAt: comment.deletedAt,
        feedbackId: comment.feedbackId,
        isInternal: comment.isInternal === true,
        isOfficial: comment.isOfficial,
        parentId: comment.parentId,
        updatedAt: comment.updatedAt,
        ...(await writerOf(ctx, comment, viewer)),
      };
    })
  );
}
