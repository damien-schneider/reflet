import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalMutation, internalQuery } from "../_generated/server";
import { randomSecretHex } from "../shared/hmac";
import { rateLimiter } from "../shared/rate_limits";

const API_KEY_RANDOM_BYTES = 24;

export const findActivePublicApiKey = async (
  ctx: QueryCtx,
  publicKey: string
): Promise<Doc<"organizationApiKeys"> | null> => {
  const key = await ctx.db
    .query("organizationApiKeys")
    .withIndex("by_public_key", (q) => q.eq("publicKey", publicKey))
    .unique();
  return key?.isActive ? key : null;
};

const apiKeyValidation = v.object({
  /** Publishable keys only: browser origins this key may be used from. Empty means any. */
  allowedDomains: v.optional(v.array(v.string())),
  error: v.optional(v.string()),
  isSecretKey: v.optional(v.boolean()),
  organizationApiKeyId: v.optional(v.id("organizationApiKeys")),
  organizationId: v.optional(v.id("organizations")),
  /** HMAC key for widget user tokens. Server-side only, never returned to a client. */
  secretKeyHash: v.optional(v.string()),
  success: v.boolean(),
});
export type ApiKeyValidation = Infer<typeof apiKeyValidation>;

export function generateApiKey(prefix: "fb_pub" | "fb_sec"): string {
  return `${prefix}_${randomSecretHex(API_KEY_RANDOM_BYTES)}`;
}

/**
 * SHA-256 hash for secret keys using Web Crypto API
 */
export async function hashSecretKey(key: string): Promise<string> {
  const encoded = new TextEncoder().encode(key);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Validate an API key (public or secret)
 */
export const validateApiKey = internalQuery({
  args: {
    apiKey: v.string(),
  },
  handler: async (ctx, args): Promise<ApiKeyValidation> => {
    const { apiKey } = args;

    // Determine key type
    const isPublicKey = apiKey.startsWith("fb_pub_");
    const isSecretKey = apiKey.startsWith("fb_sec_");

    if (!(isPublicKey || isSecretKey)) {
      return { error: "Invalid API key format", success: false };
    }

    if (isPublicKey) {
      // Look up organization API key by public key
      const orgApiKeyRecord = await ctx.db
        .query("organizationApiKeys")
        .withIndex("by_public_key", (q) => q.eq("publicKey", apiKey))
        .unique();

      if (!orgApiKeyRecord) {
        return { error: "Invalid API key", success: false };
      }

      if (!orgApiKeyRecord.isActive) {
        return { error: "API key is inactive", success: false };
      }

      return {
        allowedDomains: orgApiKeyRecord.allowedDomains,
        isSecretKey: false,
        organizationApiKeyId: orgApiKeyRecord._id,
        organizationId: orgApiKeyRecord.organizationId,
        secretKeyHash: orgApiKeyRecord.secretKeyHash,
        success: true,
      };
    }

    // For secret keys, hash and look up by index
    const hashedKey = await hashSecretKey(apiKey);

    const orgApiKeyRecord = await ctx.db
      .query("organizationApiKeys")
      .withIndex("by_secret_key_hash", (q) => q.eq("secretKeyHash", hashedKey))
      .unique();

    if (!orgApiKeyRecord?.isActive) {
      return { error: "Invalid API key", success: false };
    }

    return {
      isSecretKey: true,
      organizationApiKeyId: orgApiKeyRecord._id,
      organizationId: orgApiKeyRecord.organizationId,
      secretKeyHash: orgApiKeyRecord.secretKeyHash,
      success: true,
    };
  },
  returns: apiKeyValidation,
});

type ExternalUserProfile = Pick<
  Doc<"externalUsers">,
  "avatar" | "email" | "metadata" | "name"
>;

/** A signed token rewrites the profile; fields it omits keep only what an earlier signed token set. */
function signedProfile(
  existingUser: Doc<"externalUsers">,
  profile: ExternalUserProfile
): ExternalUserProfile {
  const trusted: ExternalUserProfile = existingUser.verified
    ? existingUser
    : {};
  return {
    avatar: profile.avatar ?? trusted.avatar,
    email: profile.email ?? trusted.email,
    metadata: profile.metadata ?? trusted.metadata,
    name: profile.name ?? trusted.name,
  };
}

/**
 * Unsigned tokens never edit a user and never resolve to one a signed token marked `verified`.
 * Avatar and metadata come from signed tokens only.
 */
export const getOrCreateExternalUser = internalMutation({
  args: {
    avatar: v.optional(v.string()),
    email: v.optional(v.string()),
    externalId: v.string(),
    metadata: v.optional(v.record(v.string(), v.any())),
    name: v.optional(v.string()),
    organizationId: v.id("organizations"),
    verified: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { organizationId, externalId, verified, ...profile } = args;
    const now = Date.now();

    const existingUser = await ctx.db
      .query("externalUsers")
      .withIndex("by_organization_external", (q) =>
        q.eq("organizationId", organizationId).eq("externalId", externalId)
      )
      .unique();

    if (existingUser && !verified) {
      return existingUser.verified ? null : existingUser._id;
    }

    if (existingUser) {
      await ctx.db.patch(existingUser._id, {
        ...signedProfile(existingUser, profile),
        lastSeenAt: now,
        verified: true,
      });
      return existingUser._id;
    }

    if (verified) {
      return await ctx.db.insert("externalUsers", {
        ...profile,
        createdAt: now,
        externalId,
        lastSeenAt: now,
        organizationId,
        verified,
      });
    }

    const { ok } = await rateLimiter.limit(ctx, "unsignedExternalUserPerOrg", {
      key: organizationId,
    });
    if (!ok) {
      return null;
    }
    return await ctx.db.insert("externalUsers", {
      createdAt: now,
      email: profile.email,
      externalId,
      lastSeenAt: now,
      name: profile.name,
      organizationId,
      verified,
    });
  },
  returns: v.union(v.id("externalUsers"), v.null()),
});

const API_REQUEST_LOG_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const PRUNE_BATCH_SIZE = 500;

export const pruneApiRequestLogs = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - API_REQUEST_LOG_RETENTION_MS;
    const stale = await ctx.db
      .query("apiRequestLogs")
      .withIndex("by_timestamp", (q) => q.lt("timestamp", cutoff))
      .take(PRUNE_BATCH_SIZE);
    for (const log of stale) {
      await ctx.db.delete(log._id);
    }
    return { deleted: stale.length };
  },
  returns: v.object({ deleted: v.number() }),
});

export const logApiRequest = internalMutation({
  args: {
    devtoolsTokenId: v.optional(v.id("devtoolsTokens")),
    endpoint: v.string(),
    method: v.string(),
    organizationApiKeyId: v.optional(v.id("organizationApiKeys")),
    organizationId: v.id("organizations"),
    statusCode: v.number(),
    teamTokenId: v.optional(v.id("teamAccessTokens")),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("apiRequestLogs", { ...args, timestamp: Date.now() });
    return null;
  },
  returns: v.null(),
});
