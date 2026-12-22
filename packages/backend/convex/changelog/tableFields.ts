import { defineTable } from "convex/server";
import type { Infer } from "convex/values";
import { v } from "convex/values";
import { feedbackStatus } from "../shared/validators";

export const releaseCommitValidator = v.object({
  author: v.string(),
  date: v.string(),
  fullMessage: v.string(),
  message: v.string(),
  sha: v.string(),
});
export type ReleaseCommit = Infer<typeof releaseCommitValidator>;

export const releaseFileValidator = v.object({
  additions: v.number(),
  deletions: v.number(),
  filename: v.string(),
  status: v.string(),
});
export type ReleaseFile = Infer<typeof releaseFileValidator>;

export const releasePullRequestValidator = v.object({
  body: v.optional(v.string()),
  number: v.number(),
  title: v.string(),
  url: v.string(),
});
export type ReleasePullRequest = Infer<typeof releasePullRequestValidator>;

export const releaseSourceValidator = v.object({
  baseRef: v.optional(v.string()),
  commits: v.array(releaseCommitValidator),
  files: v.array(releaseFileValidator),
  headRef: v.string(),
  headSha: v.string(),
  maintainerNotes: v.optional(v.string()),
  pullRequests: v.array(releasePullRequestValidator),
  totalCommits: v.number(),
});

export const releaseDraftOriginValidator = v.union(
  v.literal("ai"),
  v.literal("github")
);

export const releaseDraftStatusValidator = v.union(
  v.literal("pending"),
  v.literal("applied"),
  v.literal("dismissed")
);

/** What happens around a publish besides the page itself. Chosen per release. */
export const announcementValidator = v.object({
  emailSubscribers: v.boolean(),
  /** Stage the linked requests move to, or null to leave them where they are. */
  moveRequestsTo: v.union(v.id("organizationStatuses"), v.null()),
  notifyVoters: v.boolean(),
  pushToGithub: v.boolean(),
});
export type Announcement = Infer<typeof announcementValidator>;

export const changelogTables = {
  changelogSubscribers: defineTable({
    confirmationToken: v.optional(v.string()),
    // The spent confirmation token, so opening the link twice still answers.
    confirmedWithToken: v.optional(v.string()),
    email: v.optional(v.string()),
    organizationId: v.id("organizations"),
    subscribedAt: v.number(),
    // Set for 30 days after an unsubscribe by link, so it can be undone.
    unsubscribedAt: v.optional(v.number()),
    unsubscribeToken: v.string(),
    userId: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_organization", ["organizationId"])
    .index("by_user_org", ["userId", "organizationId"])
    .index("by_email_org", ["email", "organizationId"])
    .index("by_unsubscribe_token", ["unsubscribeToken"])
    .index("by_confirmation_token", ["confirmationToken"])
    .index("by_confirmed_with_token", ["confirmedWithToken"])
    .index("by_unsubscribed", ["unsubscribedAt"]),

  releaseCommits: defineTable({
    baseRef: v.optional(v.string()),
    commits: v.array(releaseCommitValidator),
    createdAt: v.number(),
    files: v.optional(v.array(releaseFileValidator)),
    headRef: v.optional(v.string()),
    headSha: v.optional(v.string()),
    pullRequests: v.optional(v.array(releasePullRequestValidator)),
    releaseId: v.id("releases"),
    totalCommits: v.optional(v.number()),
  }).index("by_release", ["releaseId"]),

  releaseDrafts: defineTable({
    createdAt: v.number(),
    description: v.string(),
    organizationId: v.id("organizations"),
    origin: releaseDraftOriginValidator,
    releaseId: v.id("releases"),
    resolvedAt: v.optional(v.number()),
    source: v.optional(releaseSourceValidator),
    status: releaseDraftStatusValidator,
    title: v.optional(v.string()),
  })
    .index("by_release", ["releaseId"])
    .index("by_release_status", ["releaseId", "status"]),

  releaseFeedback: defineTable({
    createdAt: v.number(),
    feedbackId: v.id("feedback"),
    releaseId: v.id("releases"),
  })
    .index("by_release", ["releaseId"])
    .index("by_feedback", ["feedbackId"])
    .index("by_release_feedback", ["releaseId", "feedbackId"]),
  // One row per address a request email went to, with its one-click
  // unsubscribe token. `unsubscribedAt` stops request emails from this workspace.
  releaseEmailContacts: defineTable({
    createdAt: v.number(),
    email: v.string(),
    organizationId: v.id("organizations"),
    token: v.string(),
    unsubscribedAt: v.optional(v.number()),
  })
    .index("by_email_org", ["email", "organizationId"])
    .index("by_token", ["token"]),
  releases: defineTable({
    // What was chosen for the last publish or for the pending schedule.
    announcement: v.optional(announcementValidator),
    announcementJobId: v.optional(v.id("_scheduled_functions")),
    // When the emails of a fresh publish leave. Until then it can be undone.
    announcesAt: v.optional(v.number()),
    authorId: v.optional(v.string()),
    createdAt: v.number(),
    description: v.optional(v.string()),
    githubHtmlUrl: v.optional(v.string()),
    githubPushError: v.optional(v.string()),
    githubPushErrorType: v.optional(v.string()),
    githubPushStatus: v.optional(
      v.union(v.literal("pending"), v.literal("success"), v.literal("failed"))
    ),
    githubReleaseId: v.optional(v.string()),
    githubSyncedAt: v.optional(v.number()),
    milestoneId: v.optional(v.id("milestones")),
    notifiedAt: v.optional(v.number()),
    organizationId: v.id("organizations"),
    publishedAt: v.optional(v.number()),
    retroactivelyGenerated: v.optional(v.boolean()),
    scheduledBy: v.optional(v.string()),
    scheduledFeedbackStatus: v.optional(feedbackStatus),
    scheduledJobId: v.optional(v.id("_scheduled_functions")),
    scheduledPublishAt: v.optional(v.number()),
    // Emails handed to the email provider for this release.
    sentCount: v.optional(v.number()),
    syncedFromGithub: v.optional(v.boolean()),
    title: v.string(),
    updatedAt: v.number(),
    version: v.optional(v.string()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_published", ["organizationId", "publishedAt"])
    .index("by_github_release", ["organizationId", "githubReleaseId"])
    .index("by_org_version", ["organizationId", "version"])
    .index("by_scheduled", ["scheduledPublishAt"])
    .searchIndex("search_title", {
      filterFields: ["organizationId"],
      searchField: "title",
    }),

  retroactiveCommits: defineTable({
    commits: v.array(releaseCommitValidator),
    createdAt: v.number(),
    groupId: v.string(),
    jobId: v.id("retroactiveJobs"),
  })
    .index("by_job", ["jobId"])
    .index("by_job_group", ["jobId", "groupId"]),

  retroactiveJobs: defineTable({
    completedAt: v.optional(v.number()),

    createdAt: v.number(),

    // Results
    createdReleaseIds: v.optional(v.array(v.id("releases"))),
    currentStep: v.optional(v.string()),
    dismissedAt: v.optional(v.number()),

    // Error info
    error: v.optional(v.string()),
    fetchedCommits: v.optional(v.number()),
    groupingStrategy: v.union(
      v.literal("tags"),
      v.literal("weekly"),
      v.literal("auto")
    ),

    // Commit groups
    groups: v.optional(
      v.array(
        v.object({
          commitCount: v.number(),
          dateFrom: v.number(),
          dateTo: v.number(),
          error: v.optional(v.string()),
          generatedDescription: v.optional(v.string()),
          generatedTitle: v.optional(v.string()),
          id: v.string(),
          releaseId: v.optional(v.id("releases")),
          status: v.union(
            v.literal("pending"),
            v.literal("generating"),
            v.literal("generated"),
            v.literal("created"),
            v.literal("skipped"),
            v.literal("error")
          ),
          title: v.string(),
          version: v.optional(v.string()),
        })
      )
    ),
    organizationId: v.id("organizations"),
    processedGroups: v.optional(v.number()),
    skipExistingVersions: v.boolean(),
    status: v.union(
      v.literal("pending"),
      v.literal("fetching_tags"),
      v.literal("fetching_commits"),
      v.literal("generating"),
      v.literal("creating_releases"),
      v.literal("completed"),
      v.literal("error"),
      v.literal("cancelled")
    ),

    // Fetched tags
    tags: v.optional(v.array(v.object({ name: v.string(), sha: v.string() }))),
    targetBranch: v.string(),
    totalCommits: v.optional(v.number()),
    totalGroups: v.optional(v.number()),

    // Progress tracking
    totalTags: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_organization", ["organizationId"]),
};
