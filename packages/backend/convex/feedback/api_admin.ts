import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { apiKeySource } from "../admin_api/tableFields";
import { authComponent } from "../auth/auth";
import { requireOrgAdmin } from "../shared/access";
import { MAX_TITLE_LENGTH } from "../shared/constants";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { validateInputLength } from "../shared/validators";
import { insertApiKeys, replaceSecretKey } from "./api_keys";

const MANAGE_KEYS = "manage API keys";
const MAX_KEYS = 200;
/** The name the Agents page has always given the key it creates. */
const CLI_KEY_NAME = "CLI";

const organizationKeys = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizationApiKeys">[]> =>
  ctx.db
    .query("organizationApiKeys")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_KEYS);

async function requireOrganizationKey(
  ctx: QueryCtx,
  args: {
    apiKeyId: Id<"organizationApiKeys">;
    organizationId: Id<"organizations">;
  }
): Promise<Doc<"organizationApiKeys">> {
  const key = await ctx.db.get(args.apiKeyId);
  if (key?.organizationId !== args.organizationId) {
    throw new ConvexError("API key not found");
  }
  return key;
}

/** The organization's keys, for its admins. Secrets are never stored, so never listed. */
export const getApiKeys = query({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const membership = user
      ? await getOrgMembership(ctx, args.organizationId, user._id)
      : null;
    if (!isOrgAdmin(membership?.role)) {
      return [];
    }

    const canDelete = membership?.role === "owner";
    const keys = await organizationKeys(ctx, args.organizationId);
    return keys.map((key) => ({
      allowedDomains: key.allowedDomains,
      apiKeyId: key._id,
      canDelete,
      createdAt: key.createdAt,
      deactivatedAt: key.isActive ? null : (key.deactivatedAt ?? null),
      isActive: key.isActive,
      lastUsedAt: key.lastUsedAt,
      name: key.name,
      publicKey: key.publicKey,
      rateLimit: key.rateLimit,
      secretCreatedAt: key.secretCreatedAt ?? key.createdAt,
      source:
        key.source ??
        (key.name === CLI_KEY_NAME ? ("cli" as const) : ("dashboard" as const)),
      tagId: key.tagId,
    }));
  },
  returns: v.array(
    v.object({
      allowedDomains: v.optional(v.array(v.string())),
      apiKeyId: v.id("organizationApiKeys"),
      canDelete: v.boolean(),
      createdAt: v.number(),
      deactivatedAt: v.union(v.number(), v.null()),
      isActive: v.boolean(),
      lastUsedAt: v.optional(v.number()),
      name: v.string(),
      publicKey: v.string(),
      rateLimit: v.optional(v.object({ requestsPerMinute: v.number() })),
      secretCreatedAt: v.number(),
      source: apiKeySource,
      tagId: v.optional(v.id("tags")),
    })
  ),
});

/** The public key the in-app widgets embed, made on first use. */
export const ensurePublicKey = mutation({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, MANAGE_KEYS);
    const keys = await organizationKeys(ctx, args.organizationId);
    const existing = keys.find((key) => key.isActive) ?? keys[0];
    if (existing) {
      return existing.publicKey;
    }
    const created = await insertApiKeys(ctx, {
      name: "Default",
      organizationId: args.organizationId,
      source: "widget",
    });
    return created.publicKey;
  },
  returns: v.string(),
});

/** Makes a key pair. The secret is in this response and nowhere else. */
export const generateApiKeys = mutation({
  args: {
    allowedDomains: v.optional(v.array(v.string())),
    name: v.string(),
    organizationId: v.id("organizations"),
    source: v.optional(apiKeySource),
    tagId: v.optional(v.id("tags")),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, MANAGE_KEYS);
    validateInputLength(args.name, MAX_TITLE_LENGTH, "Key name");
    return await insertApiKeys(ctx, args);
  },
  returns: v.object({
    apiKeyId: v.id("organizationApiKeys"),
    publicKey: v.string(),
    secretKey: v.string(),
  }),
});

/** Replaces the secret at once: whatever uses the old one stops working. */
export const regenerateSecretKey = mutation({
  args: {
    apiKeyId: v.id("organizationApiKeys"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, MANAGE_KEYS);
    const key = await requireOrganizationKey(ctx, args);
    return { secretKey: await replaceSecretKey(ctx, key._id) };
  },
  returns: v.object({ secretKey: v.string() }),
});

export const updateApiKeySettings = mutation({
  args: {
    allowedDomains: v.optional(v.array(v.string())),
    apiKeyId: v.id("organizationApiKeys"),
    isActive: v.optional(v.boolean()),
    name: v.optional(v.string()),
    organizationId: v.id("organizations"),
    rateLimit: v.optional(
      v.object({
        requestsPerMinute: v.number(),
      })
    ),
    tagId: v.optional(v.id("tags")),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, MANAGE_KEYS);
    const key = await requireOrganizationKey(ctx, args);
    validateInputLength(args.name, MAX_TITLE_LENGTH, "Key name");

    const isActive = args.isActive ?? key.isActive;
    const turnedOffAt = key.isActive ? Date.now() : key.deactivatedAt;
    await ctx.db.patch(key._id, {
      allowedDomains: args.allowedDomains ?? key.allowedDomains,
      deactivatedAt: isActive ? undefined : turnedOffAt,
      isActive,
      name: args.name ?? key.name,
      rateLimit: args.rateLimit ?? key.rateLimit,
      tagId: args.tagId ?? key.tagId,
    });
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

/** Owner only: it can't be undone, and sites that embed the key go quiet. */
export const deleteApiKey = mutation({
  args: {
    apiKeyId: v.id("organizationApiKeys"),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const { membership } = await requireOrgAdmin(
      ctx,
      args.organizationId,
      MANAGE_KEYS
    );
    if (membership.role !== "owner") {
      throw new ConvexError("Only the owner can delete API keys");
    }
    const key = await requireOrganizationKey(ctx, args);
    await ctx.db.delete(key._id);
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
