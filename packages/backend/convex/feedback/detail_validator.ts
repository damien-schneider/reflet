import { v } from "convex/values";
import { feedbackStatus } from "../shared/validators";
import { feedbackContextValidator } from "./tableFields";

/** Who wrote something, for the API. The email only with a team credential. */
export const publicAuthor = v.object({
  avatar: v.optional(v.string()),
  email: v.optional(v.string()),
  isExternal: v.boolean(),
  name: v.optional(v.string()),
});

/** What `shapeFeedbackDetail` returns; the private fields only with a team credential. */
export const feedbackDetailValidator = v.object({
  assigneeId: v.optional(v.string()),
  author: v.union(v.null(), publicAuthor),
  claimedBy: v.optional(v.string()),
  commentCount: v.number(),
  completedAt: v.optional(v.number()),
  context: v.optional(feedbackContextValidator),
  createdAt: v.number(),
  description: v.string(),
  githubHtmlUrl: v.optional(v.string()),
  githubIssueNumber: v.optional(v.number()),
  hasVoted: v.boolean(),
  id: v.id("feedback"),
  isInternal: v.optional(v.boolean()),
  isPinned: v.boolean(),
  isSubscribed: v.boolean(),
  organizationStatus: v.union(
    v.null(),
    v.object({
      color: v.string(),
      id: v.id("organizationStatuses"),
      name: v.string(),
    })
  ),
  publication: v.optional(
    v.union(
      v.literal("internal"),
      v.literal("rejected"),
      v.literal("approved"),
      v.literal("pending")
    )
  ),
  status: feedbackStatus,
  syncedFromGithub: v.optional(v.boolean()),
  tags: v.array(
    v.object({
      color: v.string(),
      id: v.id("tags"),
      name: v.string(),
      slug: v.string(),
    })
  ),
  title: v.string(),
  updatedAt: v.number(),
  voteCount: v.number(),
});
