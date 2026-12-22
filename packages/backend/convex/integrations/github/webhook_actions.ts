import { v } from "convex/values";
import { z } from "zod";
import { internal } from "../../_generated/api";
import type { ActionCtx } from "../../_generated/server";
import { internalAction } from "../../_generated/server";
import { GITHUB_API_URL, githubApiHeaders } from "./github_constants";

const HTTP_NOT_FOUND = 404;

const createdWebhookSchema = z.object({ id: z.number() });

interface RepositoryWebhook {
  installationId: string;
  repositoryFullName: string;
  webhookId: string;
}

function cleanupErrorMessage(repositoryFullName: string, reason: string) {
  return `Reflet couldn’t remove its webhook from ${repositoryFullName} (${reason}). Delete it in that repository’s Settings → Webhooks.`;
}

/**
 * Deletes Reflet's webhook from a repository. A hook that is already gone
 * counts as removed. Returns a message the admin can act on when GitHub
 * refuses or cannot be reached.
 */
export async function deleteRepositoryWebhook(
  ctx: ActionCtx,
  hook: RepositoryWebhook
): Promise<string | undefined> {
  try {
    const { token } = await ctx.runAction(
      internal.integrations.github.node_actions.getInstallationTokenInternal,
      { installationId: hook.installationId }
    );
    const response = await fetch(
      `${GITHUB_API_URL}/repos/${hook.repositoryFullName}/hooks/${hook.webhookId}`,
      { headers: githubApiHeaders(token), method: "DELETE" }
    );
    if (response.ok || response.status === HTTP_NOT_FOUND) {
      return;
    }
    const reason = `GitHub answered ${response.status} ${response.statusText}`;
    console.error("GitHub webhook removal failed", hook, reason);
    return cleanupErrorMessage(hook.repositoryFullName, reason);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    console.error("GitHub webhook removal failed", hook, reason);
    return cleanupErrorMessage(hook.repositoryFullName, reason);
  }
}

/** Removes the webhook of a repository the connection switched away from. */
export const removeReplacedWebhook = internalAction({
  args: {
    connectionId: v.id("githubConnections"),
    installationId: v.string(),
    repositoryFullName: v.string(),
    webhookId: v.string(),
  },
  handler: async (ctx, { connectionId, ...hook }) => {
    const error = await deleteRepositoryWebhook(ctx, hook);
    if (error) {
      await ctx.runMutation(
        internal.integrations.github.mutations.setWebhookCleanupError,
        { connectionId, error }
      );
    }
    return null;
  },
  returns: v.null(),
});

export const createWebhook = internalAction({
  args: {
    installationToken: v.string(),
    repositoryFullName: v.string(),
    secret: v.string(),
    webhookUrl: v.string(),
  },
  handler: async (_ctx, args) => {
    const response = await fetch(
      `${GITHUB_API_URL}/repos/${args.repositoryFullName}/hooks`,
      {
        body: JSON.stringify({
          active: true,
          config: {
            content_type: "json",
            insecure_ssl: "0",
            secret: args.secret,
            url: args.webhookUrl,
          },
          events: ["release"],
          name: "web",
        }),
        headers: githubApiHeaders(args.installationToken),
        method: "POST",
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to create webhook: ${response.statusText} - ${errorText}`
      );
    }

    const webhook = createdWebhookSchema.parse(await response.json());
    return { webhookId: String(webhook.id) };
  },
});
