import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import type { apiKeySource } from "../admin_api/tableFields";
import { generateApiKey, hashSecretKey } from "./api_auth";
import { recordSeenHost } from "./install_hosts";

interface NewApiKeys {
  allowedDomains?: string[];
  name: string;
  organizationId: Id<"organizations">;
  source?: Infer<typeof apiKeySource>;
  tagId?: Id<"tags">;
}

/** Only the hash of the secret is stored: the returned one can't be read again. */
export async function insertApiKeys(ctx: MutationCtx, key: NewApiKeys) {
  const publicKey = generateApiKey("fb_pub");
  const secretKey = generateApiKey("fb_sec");
  const now = Date.now();
  const apiKeyId = await ctx.db.insert("organizationApiKeys", {
    allowedDomains: key.allowedDomains,
    createdAt: now,
    isActive: true,
    name: key.name,
    organizationId: key.organizationId,
    publicKey,
    secretCreatedAt: now,
    secretKeyHash: await hashSecretKey(secretKey),
    source: key.source,
    tagId: key.tagId,
  });
  return { apiKeyId, publicKey, secretKey };
}

export async function replaceSecretKey(
  ctx: MutationCtx,
  apiKeyId: Id<"organizationApiKeys">
): Promise<string> {
  const secretKey = generateApiKey("fb_sec");
  await ctx.db.patch(apiKeyId, {
    secretCreatedAt: Date.now(),
    secretKeyHash: await hashSecretKey(secretKey),
  });
  return secretKey;
}

export const updateOrganizationApiKeyLastUsed = internalMutation({
  args: {
    apiKeyId: v.id("organizationApiKeys"),
    // The site a public key was used from.
    host: v.optional(v.string()),
    sdkVersion: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { apiKeyId, host, sdkVersion } = args;
    const now = Date.now();
    await ctx.db.patch(apiKeyId, { lastUsedAt: now });
    const key = host ? await ctx.db.get(apiKeyId) : null;
    if (host && key) {
      const { organizationId } = key;
      await recordSeenHost(ctx, { host, organizationId, sdkVersion });
    }
    return null;
  },
  returns: v.null(),
});
