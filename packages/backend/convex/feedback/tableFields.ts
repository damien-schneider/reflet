import { defineTable } from "convex/server";
import { v } from "convex/values";
import { feedbackStatus } from "../shared/validators";

export const captureSourceValidator = v.union(
  v.literal("widget"),
  v.literal("element"),
  v.literal("upload"),
  v.literal("paste")
);

export const screenshotAnnotationValidator = v.object({
  color: v.optional(v.string()),
  endX: v.optional(v.number()),
  endY: v.optional(v.number()),
  height: v.optional(v.number()),
  points: v.optional(v.array(v.object({ x: v.number(), y: v.number() }))),
  text: v.optional(v.string()),
  type: v.union(
    v.literal("rectangle"),
    v.literal("spotlight"),
    v.literal("arrow"),
    v.literal("text"),
    v.literal("blur"),
    v.literal("pen"),
    v.literal("highlight")
  ),
  width: v.optional(v.number()),
  x: v.number(),
  y: v.number(),
});

export const elementSelectionValidator = v.object({
  comment: v.optional(v.string()),
  componentStack: v.array(v.string()),
  html: v.string(),
  label: v.string(),
  rect: v.object({
    height: v.number(),
    width: v.number(),
    x: v.number(),
    y: v.number(),
  }),
  region: v.optional(v.string()),
  selector: v.string(),
  sourceLocation: v.optional(v.string()),
  text: v.optional(v.string()),
});

export const feedbackContextValidator = v.object({
  browser: v.optional(v.string()),
  consoleEvents: v.optional(
    v.array(
      v.object({
        level: v.union(v.literal("error"), v.literal("warn")),
        message: v.string(),
        timestamp: v.number(),
      })
    )
  ),
  device: v.optional(v.string()),
  language: v.optional(v.string()),
  metadata: v.optional(v.record(v.string(), v.string())),
  os: v.optional(v.string()),
  pageTitle: v.optional(v.string()),
  referrer: v.optional(v.string()),
  screen: v.optional(v.object({ height: v.number(), width: v.number() })),
  sdkVersion: v.optional(v.string()),
  selections: v.optional(v.array(elementSelectionValidator)),
  timezone: v.optional(v.string()),
  url: v.optional(v.string()),
  userAgent: v.optional(v.string()),
  viewport: v.optional(
    v.object({
      devicePixelRatio: v.number(),
      height: v.number(),
      width: v.number(),
    })
  ),
});

export const feedbackTables = {
  autoTaggingJobs: defineTable({
    completedAt: v.optional(v.number()),
    errors: v.array(
      v.object({
        error: v.string(),
        feedbackId: v.id("feedback"),
      })
    ),
    failedItems: v.number(),
    organizationId: v.id("organizations"),
    processedItems: v.number(),
    startedAt: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("completed"),
      v.literal("failed")
    ),
    successfulItems: v.number(),
    totalItems: v.number(),
  }).index("by_organization", ["organizationId"]),

  comments: defineTable({
    // The coding agent that wrote an official comment through the API.
    agentName: v.optional(v.string()),
    attachments: v.optional(v.array(v.string())),
    authorId: v.optional(v.string()),
    body: v.string(),
    createdAt: v.number(),
    // Its author took it back while others had answered it. Nothing of it is left.
    deletedAt: v.optional(v.number()),
    externalUserId: v.optional(v.id("externalUsers")),
    feedbackId: v.id("feedback"),
    // A team note. It never leaves the members of the organization.
    isInternal: v.optional(v.boolean()),
    isOfficial: v.boolean(),
    parentId: v.optional(v.id("comments")),
    updatedAt: v.number(),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_author", ["authorId"])
    .index("by_parent", ["parentId"])
    .index("by_external_user", ["externalUserId"]),
  feedback: defineTable({
    // The member who posted the request on behalf of a customer.
    addedBy: v.optional(v.string()),
    aiClarification: v.optional(v.string()),
    aiClarificationGeneratedAt: v.optional(v.number()),
    aiDraftReply: v.optional(v.string()),
    aiDraftReplyGeneratedAt: v.optional(v.number()),
    aiJunk: v.optional(v.number()),
    aiNeedsReview: v.optional(v.number()),
    aiTagExclusions: v.optional(v.array(v.id("tags"))),
    aiUsefulness: v.optional(v.number()),
    aiUsefulnessGeneratedAt: v.optional(v.number()),
    // When webhooks were told that this request exists. They are told once.
    announcedAt: v.optional(v.number()),
    assigneeId: v.optional(v.string()),
    attachments: v.optional(v.array(v.string())),
    authorId: v.optional(v.string()),
    claimedAt: v.optional(v.number()),
    claimedBy: v.optional(v.string()),
    commentCount: v.number(),
    completedAt: v.optional(v.number()),
    complexity: v.optional(
      v.union(
        v.null(),
        v.literal("trivial"),
        v.literal("simple"),
        v.literal("moderate"),
        v.literal("complex"),
        v.literal("very_complex")
      )
    ),
    // Left by somebody without an account. Only the team may see it.
    contactEmail: v.optional(v.string()),
    context: v.optional(feedbackContextValidator),
    createdAt: v.number(),
    /** A day without a time, see shared/calendar_day. */
    deadline: v.optional(v.number()),
    decision: v.optional(v.string()),
    decisionUpdatedAt: v.optional(v.number()),
    decisionUpdatedBy: v.optional(v.string()),
    deletedAt: v.optional(v.number()),
    description: v.string(),
    downvoteCount: v.optional(v.number()),
    externalUserId: v.optional(v.id("externalUsers")),
    firstAnsweredAt: v.optional(v.number()),
    githubHtmlUrl: v.optional(v.string()),
    githubIssueId: v.optional(v.string()),
    githubIssueNumber: v.optional(v.number()),
    // Set while its GitHub issue is being created, and kept when that failed.
    githubPromotion: v.optional(
      v.object({
        runningSince: v.optional(v.number()),
        triedSince: v.number(),
      })
    ),
    isApproved: v.boolean(),
    isInternal: v.optional(v.boolean()),
    isMerged: v.optional(v.boolean()),
    isPinned: v.boolean(),
    // The pull request whose text says "fixes reflet:<id>".
    linkedPullRequest: v.optional(
      v.object({
        number: v.number(),
        state: v.union(v.literal("open"), v.literal("merged")),
        updatedAt: v.number(),
        url: v.string(),
      })
    ),
    mergedIntoId: v.optional(v.id("feedback")),
    // Team notes. `commentCount` only counts what everybody can read.
    noteCount: v.optional(v.number()),
    needsClarification: v.optional(v.boolean()),
    newFeedbackAlertPending: v.optional(v.boolean()),
    organizationId: v.id("organizations"),
    organizationStatusId: v.optional(v.id("organizationStatuses")),
    priority: v.optional(
      v.union(
        v.null(),
        v.literal("critical"),
        v.literal("high"),
        v.literal("medium"),
        v.literal("low"),
        v.literal("none")
      )
    ),
    publicationRejectedAt: v.optional(v.number()),
    publicationReviewedAt: v.optional(v.number()),
    publicationReviewedBy: v.optional(v.string()),
    // The member who asked for a review first. Only a person can publish it.
    reviewRequestedBy: v.optional(v.string()),
    roadmapOrder: v.optional(v.number()),
    sessionProposalId: v.optional(v.id("sessionProposals")),
    source: v.optional(
      v.union(v.literal("web"), v.literal("api"), v.literal("widget"))
    ),
    status: feedbackStatus,
    syncedFromGithub: v.optional(v.boolean()),
    timeEstimate: v.optional(v.union(v.string(), v.null())),
    title: v.string(),
    updatedAt: v.number(),
    upvoteCount: v.optional(v.number()),
    voteCount: v.number(),
    // The highest vote count its author was congratulated on.
    voteMilestoneTold: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_org_counted", [
      "organizationId",
      "deletedAt",
      "isMerged",
      "isApproved",
      "isInternal",
    ])
    .index("by_org_approved", ["organizationId", "isApproved"])
    .index("by_org_approved_votes", [
      "organizationId",
      "isApproved",
      "voteCount",
    ])
    .index("by_author", ["authorId"])
    .index("by_org_author", ["organizationId", "authorId"])
    .index("by_status", ["status"])
    .index("by_org_status", ["organizationId", "status"])
    .index("by_org_status_updated", ["organizationId", "status", "updatedAt"])
    .index("by_org_source", ["organizationId", "source"])
    .index("by_claimed_at", ["claimedAt"])
    .index("by_org_claimed_at", ["organizationId", "claimedAt"])
    .index("by_org_deleted_at", ["organizationId", "deletedAt"])
    .index("by_deleted_at", ["deletedAt"])
    .index("by_deleted_votes", ["deletedAt", "voteCount"])
    .index("by_org_status_id", ["organizationStatusId"])
    .index("by_github_issue", ["organizationId", "githubIssueId"])
    .index("by_external_user", ["externalUserId"])
    .index("by_assignee", ["organizationId", "assigneeId"])
    .index("by_merged_into", ["mergedIntoId"])
    .index("by_session_proposal", ["sessionProposalId"])
    .searchIndex("search_title", {
      filterFields: ["organizationId"],
      searchField: "title",
    })
    .searchIndex("search_description", {
      filterFields: ["organizationId"],
      searchField: "description",
    }),

  feedbackScreenshots: defineTable({
    annotatedStorageId: v.optional(v.id("_storage")),
    annotations: v.optional(v.array(screenshotAnnotationValidator)),
    captureSource: captureSourceValidator,
    createdAt: v.number(),
    externalUserId: v.optional(v.id("externalUsers")),
    feedbackId: v.id("feedback"),
    filename: v.string(),
    height: v.optional(v.number()),
    mimeType: v.string(),
    organizationId: v.id("organizations"),
    pageUrl: v.optional(v.string()),
    size: v.number(),
    storageId: v.id("_storage"),
    uploadedBy: v.optional(v.string()),
    width: v.optional(v.number()),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_organization", ["organizationId"])
    .index("by_storage", ["storageId"])
    .index("by_annotated_storage", ["annotatedStorageId"]),

  feedbackSubscriptions: defineTable({
    createdAt: v.number(),
    externalUserId: v.optional(v.id("externalUsers")),
    feedbackId: v.id("feedback"),
    userId: v.optional(v.string()),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_user", ["userId"])
    .index("by_feedback_user", ["feedbackId", "userId"])
    .index("by_feedback_external_user", ["feedbackId", "externalUserId"]),

  feedbackTags: defineTable({
    appliedByAi: v.optional(v.boolean()),
    feedbackId: v.id("feedback"),
    tagId: v.id("tags"),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_tag", ["tagId"])
    .index("by_feedback_tag", ["feedbackId", "tagId"]),

  feedbackVotes: defineTable({
    createdAt: v.number(),
    externalUserId: v.optional(v.id("externalUsers")),
    feedbackId: v.id("feedback"),
    userId: v.optional(v.string()),
    voteType: v.union(v.literal("upvote"), v.literal("downvote")),
  })
    .index("by_feedback", ["feedbackId"])
    .index("by_feedback_created_at", ["feedbackId", "createdAt"])
    .index("by_feedback_type", ["feedbackId", "voteType"])
    .index("by_user", ["userId"])
    .index("by_external_user", ["externalUserId"])
    .index("by_feedback_user", ["feedbackId", "userId"])
    .index("by_feedback_external_user", ["feedbackId", "externalUserId"]),
};
