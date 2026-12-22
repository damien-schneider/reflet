import { defineTable } from "convex/server";
import { v } from "convex/values";

export const apiKeySource = v.union(
  v.literal("dashboard"),
  v.literal("cli"),
  v.literal("widget")
);

export const adminApiTables = {
  apiRequestLogs: defineTable({
    devtoolsTokenId: v.optional(v.id("devtoolsTokens")),
    endpoint: v.string(),
    method: v.string(),
    organizationApiKeyId: v.optional(v.id("organizationApiKeys")),
    organizationId: v.id("organizations"),
    statusCode: v.number(),
    teamTokenId: v.optional(v.id("teamAccessTokens")),
    timestamp: v.number(),
    userAgent: v.optional(v.string()),
  })
    .index("by_organization_time", ["organizationId", "timestamp"])
    .index("by_org_key_time", ["organizationApiKeyId", "timestamp"])
    .index("by_devtools_token_time", ["devtoolsTokenId", "timestamp"])
    .index("by_timestamp", ["timestamp"]),

  externalUsers: defineTable({
    avatar: v.optional(v.string()),
    createdAt: v.number(),
    email: v.optional(v.string()),
    externalId: v.string(),
    lastSeenAt: v.number(),
    metadata: v.optional(v.any()),
    name: v.optional(v.string()),
    organizationId: v.id("organizations"),
    verified: v.optional(v.boolean()),
  })
    .index("by_organization_external", ["organizationId", "externalId"])
    .index("by_organization_email", ["organizationId", "email"])
    .searchIndex("search_name", {
      filterFields: ["organizationId"],
      searchField: "name",
    })
    .searchIndex("search_email", {
      filterFields: ["organizationId"],
      searchField: "email",
    }),

  // Which sites the feedback widget and SDK call from, one row per host.
  feedbackInstallHosts: defineTable({
    host: v.string(),
    lastRefusedAt: v.optional(v.number()),
    lastSeenAt: v.optional(v.number()),
    organizationId: v.id("organizations"),
    sdkVersion: v.optional(v.string()),
  })
    .index("by_organization_host", ["organizationId", "host"])
    .index("by_organization_seen", ["organizationId", "lastSeenAt"])
    .index("by_organization_refused", ["organizationId", "lastRefusedAt"]),

  feedbackVisitors: defineTable({
    createdAt: v.number(),
    lastSeenAt: v.number(),
    metadata: v.optional(
      v.object({
        url: v.optional(v.string()),
        userAgent: v.optional(v.string()),
      })
    ),
    organizationId: v.id("organizations"),
    visitorId: v.string(),
  }).index("by_organization_visitor", ["organizationId", "visitorId"]),
  organizationApiKeys: defineTable({
    allowedDomains: v.optional(v.array(v.string())),
    createdAt: v.number(),
    deactivatedAt: v.optional(v.number()),
    isActive: v.boolean(),
    lastUsedAt: v.optional(v.number()),
    name: v.string(),
    organizationId: v.id("organizations"),
    publicKey: v.string(),
    rateLimit: v.optional(
      v.object({
        requestsPerMinute: v.number(),
      })
    ),
    secretCreatedAt: v.optional(v.number()),
    secretKeyHash: v.string(),
    source: v.optional(apiKeySource),
    tagId: v.optional(v.id("tags")),
  })
    .index("by_organization", ["organizationId"])
    .index("by_public_key", ["publicKey"])
    .index("by_secret_key_hash", ["secretKeyHash"])
    .index("by_org_tag", ["organizationId", "tagId"]),
};
