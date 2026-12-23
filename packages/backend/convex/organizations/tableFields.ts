import { defineTable } from "convex/server";
import { v } from "convex/values";
import { tagColorValidator } from "../feedback/tag_colors";
import {
  domainStatus,
  feedbackStatus,
  invitationStatus,
  memberRole,
  subscriptionStatus,
  subscriptionTier,
  widgetPosition,
} from "../shared/validators";

export const portalCover = v.union(
  v.literal("none"),
  v.literal("pill"),
  v.literal("cream"),
  v.literal("image")
);

export const portalFont = v.union(
  v.literal("instrument_sans"),
  v.literal("inter"),
  v.literal("system"),
  v.literal("serif"),
  v.literal("mono")
);

export const widgetLauncher = v.union(
  v.literal("icon_text"),
  v.literal("icon"),
  v.literal("text"),
  v.literal("hidden")
);

export const widgetPosters = v.union(
  v.literal("everyone"),
  v.literal("signed")
);

export const organizationTables = {
  activityLogs: defineTable({
    action: v.string(),
    authorId: v.string(),
    createdAt: v.number(),
    details: v.optional(v.string()),
    feedbackId: v.optional(v.id("feedback")),
    organizationId: v.id("organizations"),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_action_created_at", [
      "organizationId",
      "action",
      "createdAt",
    ])
    .index("by_feedback", ["feedbackId"]),

  invitations: defineTable({
    createdAt: v.number(),
    email: v.string(),
    expiresAt: v.number(),
    inviterId: v.string(),
    lastSentAt: v.optional(v.number()),
    organizationId: v.id("organizations"),
    role: memberRole,
    status: invitationStatus,
    token: v.string(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_email", ["email"])
    .index("by_token", ["token"])
    .index("by_status", ["status"]),

  milestoneFeedback: defineTable({
    addedAt: v.number(),
    addedBy: v.optional(v.string()),
    feedbackId: v.id("feedback"),
    milestoneId: v.id("milestones"),
  })
    .index("by_milestone", ["milestoneId"])
    .index("by_feedback", ["feedbackId"])
    .index("by_milestone_feedback", ["milestoneId", "feedbackId"]),

  milestones: defineTable({
    color: tagColorValidator,
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
    description: v.optional(v.string()),
    emoji: v.optional(v.string()),
    isPublic: v.boolean(),
    name: v.string(),
    order: v.number(),
    organizationId: v.id("organizations"),
    status: v.union(
      v.literal("active"),
      v.literal("completed"),
      v.literal("archived")
    ),
    /** A day without a time, see shared/calendar_day. */
    targetDate: v.optional(v.number()),
    timeHorizon: v.union(
      v.literal("now"),
      v.literal("next_month"),
      v.literal("next_quarter"),
      v.literal("half_year"),
      v.literal("next_year"),
      v.literal("future")
    ),
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_org_status", ["organizationId", "status"])
    .index("by_org_horizon", ["organizationId", "timeHorizon"]),

  organizationMembers: defineTable({
    createdAt: v.number(),
    organizationId: v.id("organizations"),
    role: memberRole,
    userId: v.string(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_user", ["userId"])
    .index("by_org_user", ["organizationId", "userId"]),

  // A slug an organization used before; keeps old public links resolving.
  organizationSlugHistory: defineTable({
    createdAt: v.number(),
    organizationId: v.id("organizations"),
    slug: v.string(),
  }).index("by_slug", ["slug"]),

  organizationStatuses: defineTable({
    color: tagColorValidator,
    createdAt: v.number(),
    icon: v.optional(v.string()),
    name: v.string(),
    order: v.number(),
    organizationId: v.id("organizations"),
    semanticStatus: feedbackStatus,
    updatedAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_org_order", ["organizationId", "order"]),
  organizations: defineTable({
    changelogSettings: v.optional(
      v.object({
        autoPublishImported: v.optional(v.boolean()),
        autoVersioning: v.optional(v.boolean()),
        pushToGithubOnPublish: v.optional(v.boolean()),
        targetBranch: v.optional(v.string()),
        versionIncrement: v.optional(v.string()),
        versionPrefix: v.optional(v.string()),
      })
    ),
    createdAt: v.number(),
    customDomain: v.optional(v.string()),
    customDomainChallengeToken: v.optional(v.string()),
    customDomainError: v.optional(v.string()),
    customDomainLastCheckedAt: v.optional(v.number()),
    /** Since when nobody proved the domain. Missing while it is active. */
    customDomainPendingSince: v.optional(v.number()),
    customDomainStatus: v.optional(domainStatus),
    customDomainVerification: v.optional(
      v.array(
        v.object({
          domain: v.string(),
          reason: v.optional(v.string()),
          type: v.string(),
          value: v.string(),
        })
      )
    ),
    feedbackSettings: v.optional(
      v.object({
        defaultStatus: v.optional(feedbackStatus),
        defaultView: v.optional(
          v.union(v.literal("roadmap"), v.literal("feed"))
        ),
        requireApproval: v.optional(v.boolean()),
      })
    ),
    feedbackWidgetSettings: v.optional(
      v.object({
        allowScreenshots: v.optional(v.boolean()),
        enabled: v.optional(v.boolean()),
        label: v.optional(v.string()),
        launcher: v.optional(widgetLauncher),
        position: v.optional(widgetPosition),
        showReleaseNotes: v.optional(v.boolean()),
        showRoadmap: v.optional(v.boolean()),
        whoCanPost: v.optional(widgetPosters),
      })
    ),
    // Missing on workspaces from before the guided first visit existed.
    firstVisit: v.optional(
      v.object({
        checklistDismissedAt: v.optional(v.number()),
        completedAt: v.optional(v.number()),
        skippedAt: v.optional(v.number()),
        startedAt: v.number(),
      })
    ),
    hideBranding: v.optional(v.boolean()),
    isPublic: v.boolean(),
    logo: v.optional(v.string()),
    name: v.string(),
    portalSettings: v.optional(
      v.object({
        corners: v.optional(v.number()),
        cover: v.optional(portalCover),
        coverStorageId: v.optional(v.id("_storage")),
        font: v.optional(portalFont),
        headline: v.optional(v.string()),
        spacing: v.optional(v.number()),
      })
    ),
    primaryColor: v.optional(v.string()),
    slug: v.string(),
    staleFeedbackSettings: v.optional(
      v.object({
        action: v.union(v.literal("archive"), v.literal("close")),
        daysInactive: v.number(),
        enabled: v.boolean(),
        excludeStatuses: v.optional(v.array(feedbackStatus)),
      })
    ),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
    subscriptionStatus,
    subscriptionTier,
    supportEnabled: v.optional(v.boolean()),
  })
    .index("by_slug", ["slug"])
    .index("by_public", ["isPublic"])
    .index("by_custom_domain", ["customDomain", "customDomainStatus"])
    .index("by_domain_pending_since", ["customDomainPendingSince"])
    .index("by_stripe_customer", ["stripeCustomerId"])
    .index("by_portal_cover", ["portalSettings.coverStorageId"])
    .searchIndex("search_name", { searchField: "name" }),

  tags: defineTable({
    color: tagColorValidator,
    createdAt: v.number(),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    name: v.string(),
    organizationId: v.id("organizations"),
    settings: v.optional(v.object({ isPublic: v.optional(v.boolean()) })),
    slug: v.string(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_organization", ["organizationId"])
    .index("by_org_slug", ["organizationId", "slug"]),
  /** Which stage took over from a deleted one, for work that still names it. */
  removedStages: defineTable({
    organizationId: v.id("organizations"),
    stageId: v.id("organizationStatuses"),
    successorId: v.id("organizationStatuses"),
  }).index("by_stage", ["stageId"]),
};
