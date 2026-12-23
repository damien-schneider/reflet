import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { publicAuthor } from "../detail_validator";
import type { PersonResolver } from "../people/person";
import { externalPerson } from "../people/person";
import { teamCommentAuthor } from "../team_comment_author";
import { DELETED_COMMENT_BODY, withoutEmptyPlaces } from "./deleted_comment";

const MAX_COMMENTS = 1000;

const publicComment = v.object({
  author: v.union(v.null(), publicAuthor),
  body: v.string(),
  createdAt: v.number(),
  deletedAt: v.optional(v.number()),
  id: v.id("comments"),
  isOfficial: v.boolean(),
  isTeam: v.boolean(),
  updatedAt: v.number(),
});

/** What `publicThread` returns. */
export const publicThreadValidator = v.array(
  publicComment.extend({ replies: v.array(publicComment) })
);

interface ThreadReader {
  includeEmails: boolean;
  organization: Doc<"organizations">;
  people: PersonResolver;
}

async function writerOf(
  ctx: QueryCtx,
  comment: Doc<"comments">,
  reader: ThreadReader
) {
  const externalUser = comment.externalUserId
    ? await ctx.db.get(comment.externalUserId)
    : null;
  if (externalUser) {
    const person = externalPerson(externalUser, reader.includeEmails);
    return {
      avatar: person.image ?? undefined,
      email: person.email,
      isExternal: true,
      name: person.name ?? undefined,
    };
  }
  if (comment.authorId) {
    const person = await reader.people.accountPerson(comment.authorId);
    return {
      avatar: person.image ?? undefined,
      email: person.email,
      isExternal: false,
      name: person.name ?? undefined,
    };
  }
  const team = teamCommentAuthor(comment, {
    isMember: reader.includeEmails,
    organization: reader.organization,
  });
  return team
    ? {
        avatar: team.image,
        email: undefined,
        isExternal: false,
        name: team.name,
      }
    : null;
}

/**
 * A conversation as the API and the widget show it: comments with their
 * replies. Team notes are never part of it, whatever the credential.
 */
export async function publicThread(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  reader: ThreadReader & {
    sortBy: "newest" | "oldest";
    teamIds: ReadonlySet<string>;
  }
) {
  const comments = await ctx.db
    .query("comments")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .order("desc")
    .take(MAX_COMMENTS);
  const oldestFirst = withoutEmptyPlaces(
    comments
      .filter((comment) => !comment.isInternal)
      .reverse()
      .sort((a, b) => a.createdAt - b.createdAt)
  );
  const shared =
    reader.sortBy === "newest" ? oldestFirst.reverse() : oldestFirst;

  const shape = async (comment: Doc<"comments">) => ({
    author: await writerOf(ctx, comment, reader),
    body: comment.deletedAt ? DELETED_COMMENT_BODY : comment.body,
    createdAt: comment.createdAt,
    deletedAt: comment.deletedAt,
    id: comment._id,
    isOfficial: comment.isOfficial,
    isTeam:
      comment.isOfficial ||
      (comment.authorId !== undefined && reader.teamIds.has(comment.authorId)),
    updatedAt: comment.updatedAt,
  });

  const roots = shared.filter((comment) => !comment.parentId);
  return await Promise.all(
    roots.map(async (comment) => ({
      ...(await shape(comment)),
      replies: await Promise.all(
        shared.filter((reply) => reply.parentId === comment._id).map(shape)
      ),
    }))
  );
}
