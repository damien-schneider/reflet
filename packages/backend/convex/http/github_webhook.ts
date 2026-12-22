import type { httpRouter } from "convex/server";
import { z } from "zod";
import { internal } from "../_generated/api";
import { httpAction } from "../_generated/server";
import {
  githubApiReleaseSchema,
  toGithubReleaseSnapshot,
} from "../integrations/github/github_release_payload";
import { hmacSha256Hex, signaturesMatch } from "../shared/hmac";

type Router = ReturnType<typeof httpRouter>;

const webhookInstallationSchema = z.object({ id: z.number() });

const repositoryEventSchema = z.object({
  installation: webhookInstallationSchema,
  repository: z.object({ full_name: z.string(), id: z.number() }),
});

const releasePayloadSchema = repositoryEventSchema.extend({
  action: z.string(),
  release: githubApiReleaseSchema,
});

const issuePayloadSchema = repositoryEventSchema.extend({
  action: z.string(),
  issue: z.object({
    assignees: z.array(z.object({ login: z.string() })),
    body: z.string().nullable(),
    closed_at: z.string().nullable(),
    created_at: z.string(),
    html_url: z.string(),
    id: z.number(),
    labels: z.array(z.object({ name: z.string() })),
    milestone: z.object({ title: z.string() }).nullable(),
    number: z.number(),
    state: z.enum(["open", "closed"]),
    state_reason: z.string().nullable().optional(),
    title: z.string(),
    updated_at: z.string(),
    user: z.object({ avatar_url: z.string(), login: z.string() }).nullable(),
  }),
});

const pullRequestPayloadSchema = repositoryEventSchema.extend({
  action: z.string(),
  changes: z
    .object({
      body: z.object({ from: z.string() }).optional(),
      title: z.object({ from: z.string() }).optional(),
    })
    .optional(),
  pull_request: z.object({
    base: z.object({ ref: z.string() }),
    body: z.string().nullable(),
    head: z.object({ ref: z.string(), sha: z.string() }),
    html_url: z.string(),
    id: z.number(),
    merged: z.boolean(),
    merged_at: z.string().nullable(),
    number: z.number(),
    state: z.enum(["open", "closed"]),
    title: z.string(),
    user: z.object({ avatar_url: z.string(), login: z.string() }).nullable(),
  }),
});

type WebhookCtx = Parameters<Parameters<typeof httpAction>[0]>[0];
type RepositoryEvent = z.infer<typeof repositoryEventSchema>;
type PullRequestEvent = z.infer<typeof pullRequestPayloadSchema>;
type SignatureSource = "app" | "repository";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function webhookJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    headers: { "Content-Type": "application/json" },
    status,
  });
}

function findRepositoryConnection(ctx: WebhookCtx, event: RepositoryEvent) {
  return ctx.runQuery(
    internal.integrations.github.queries.getConnectionForRepository,
    {
      installationId: String(event.installation.id),
      repositoryId: String(event.repository.id),
    }
  );
}

async function verifyWebhookSignature(
  body: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const expected = `sha256=${await hmacSha256Hex(secret, body)}`;
  return await signaturesMatch(expected, signature);
}

async function handleInstallationWebhook(
  ctx: WebhookCtx,
  payload: Record<string, unknown>
): Promise<Response | null> {
  if (typeof payload.action !== "string" || payload.action !== "deleted") {
    return null;
  }
  const installation = webhookInstallationSchema.parse(payload.installation);
  await ctx.runMutation(
    internal.integrations.github.installation_mutations
      .handleInstallationDeleted,
    {
      installationId: String(installation.id),
    }
  );
  return webhookJson({ action: "installation_deleted", success: true });
}

async function handleReleaseWebhook(
  ctx: WebhookCtx,
  payload: Record<string, unknown>
): Promise<Response> {
  const event = releasePayloadSchema.parse(payload);
  const { release, action } = event;
  const connection = await findRepositoryConnection(ctx, event);

  if (connection) {
    await ctx.runMutation(
      internal.integrations.github.release_webhook.processReleaseWebhook,
      {
        action,
        connectionId: connection._id,
        release: toGithubReleaseSnapshot(release),
      }
    );
  }

  return webhookJson({ action: "release_processed", success: true });
}

async function handleIssueWebhook(
  ctx: WebhookCtx,
  payload: Record<string, unknown>
): Promise<Response> {
  const event = issuePayloadSchema.parse(payload);
  const { issue, action } = event;
  const connection = await findRepositoryConnection(ctx, event);

  if (connection) {
    await ctx.runMutation(
      internal.integrations.github.webhook_events.processIssueWebhook,
      {
        action,
        connectionId: connection._id,
        issue: {
          assignees: issue.assignees.map((a) => a.login),
          author: issue.user?.login,
          authorAvatarUrl: issue.user?.avatar_url,
          body: issue.body ?? undefined,
          closedAt: issue.closed_at
            ? new Date(issue.closed_at).getTime()
            : undefined,
          createdAt: new Date(issue.created_at).getTime(),
          htmlUrl: issue.html_url,
          id: String(issue.id),
          labels: issue.labels.map((l) => l.name),
          milestone: issue.milestone?.title,
          number: issue.number,
          state: issue.state,
          stateReason: issue.state_reason ?? undefined,
          title: issue.title,
          updatedAt: new Date(issue.updated_at).getTime(),
        },
        organizationId: connection.organizationId,
      }
    );
  }

  return webhookJson({ action: "issue_processed", success: true });
}

/** The actions that change whether an open pull request covers a request. */
const PULL_REQUEST_LINK_ACTIONS: ReadonlySet<string> = new Set([
  "opened",
  "reopened",
  "edited",
  "closed",
]);

async function handleUnmergedPullRequest(
  ctx: WebhookCtx,
  event: PullRequestEvent
): Promise<Response> {
  const { action, changes, pull_request } = event;
  if (!PULL_REQUEST_LINK_ACTIONS.has(action)) {
    return webhookJson({ action: "pr_ignored", success: true });
  }
  const connection = await findRepositoryConnection(ctx, event);
  if (connection) {
    await ctx.runMutation(
      internal.integrations.github.pull_request_links.trackPullRequest,
      {
        organizationId: connection.organizationId,
        pullRequest: {
          isOpen: pull_request.state === "open",
          number: pull_request.number,
          previousText: [changes?.title?.from, changes?.body?.from]
            .filter((text) => text !== undefined)
            .join("\n"),
          text: [pull_request.title, pull_request.body ?? ""].join("\n"),
          url: pull_request.html_url,
        },
      }
    );
  }
  return webhookJson({ action: "pr_tracked", success: true });
}

async function handlePullRequestWebhook(
  ctx: WebhookCtx,
  payload: Record<string, unknown>
): Promise<Response> {
  const event = pullRequestPayloadSchema.parse(payload);
  const { pull_request, action } = event;

  if (pull_request.merged && action !== "closed") {
    return webhookJson({ action: "pr_ignored", success: true });
  }
  if (!pull_request.merged) {
    return await handleUnmergedPullRequest(ctx, event);
  }

  const connection = await findRepositoryConnection(ctx, event);

  if (connection) {
    await ctx.runMutation(
      internal.integrations.github.webhook_events.processPullRequestWebhook,
      {
        connectionId: connection._id,
        organizationId: connection.organizationId,
        pullRequest: {
          authorLogin: pull_request.user?.login,
          baseRef: pull_request.base.ref,
          body: pull_request.body ?? undefined,
          headRef: pull_request.head.ref,
          htmlUrl: pull_request.html_url,
          id: String(pull_request.id),
          mergedAt: pull_request.merged_at
            ? new Date(pull_request.merged_at).getTime()
            : undefined,
          number: pull_request.number,
          title: pull_request.title,
        },
      }
    );
  }

  return webhookJson({ action: "pr_processed", success: true });
}

interface SignedDelivery {
  body: string;
  payload: Record<string, unknown>;
  signature: string | null;
}

async function verifySignatureSource(
  ctx: WebhookCtx,
  { body, payload, signature }: SignedDelivery
): Promise<SignatureSource | null> {
  if (!signature) {
    return null;
  }

  const appSecret = process.env.GITHUB_WEBHOOK_SECRET;
  if (appSecret && (await verifyWebhookSignature(body, signature, appSecret))) {
    return "app";
  }

  const event = repositoryEventSchema.safeParse(payload);
  if (!event.success) {
    return null;
  }

  const connection = await findRepositoryConnection(ctx, event.data);
  if (!connection?.webhookSecret) {
    return null;
  }

  const isValid = await verifyWebhookSignature(
    body,
    signature,
    connection.webhookSecret
  );
  return isValid ? "repository" : null;
}

async function routeWebhookEvent(
  ctx: WebhookCtx,
  eventType: string,
  payload: Record<string, unknown>
): Promise<Response> {
  if (eventType === "installation") {
    const result = await handleInstallationWebhook(ctx, payload);
    if (result) {
      return result;
    }
  }

  if (eventType === "release") {
    return await handleReleaseWebhook(ctx, payload);
  }

  if (eventType === "issues") {
    return await handleIssueWebhook(ctx, payload);
  }

  if (eventType === "pull_request") {
    return await handlePullRequestWebhook(ctx, payload);
  }

  return webhookJson({ event: eventType, success: true });
}

export function registerGithubWebhookRoutes(http: Router): void {
  http.route({
    handler: httpAction(async (ctx, request) => {
      const eventType = request.headers.get("X-GitHub-Event");

      if (!eventType) {
        return new Response("Missing X-GitHub-Event header", { status: 400 });
      }

      const signature = request.headers.get("X-Hub-Signature-256");
      const body = await request.text();

      try {
        const parsed: unknown = JSON.parse(body);
        if (!isRecord(parsed)) {
          return webhookJson({ error: "Invalid webhook payload" }, 400);
        }

        const source = await verifySignatureSource(ctx, {
          body,
          payload: parsed,
          signature,
        });
        if (!source) {
          return webhookJson({ error: "Invalid webhook signature" }, 401);
        }
        // A per-repository secret must not unlink every org on the installation.
        if (eventType === "installation" && source !== "app") {
          return webhookJson({ event: eventType, success: true });
        }

        return await routeWebhookEvent(ctx, eventType, parsed);
      } catch (error) {
        return webhookJson(
          {
            error: "Failed to process webhook",
            message: error instanceof Error ? error.message : "Unknown error",
          },
          500
        );
      }
    }),
    method: "POST",
    path: "/github-webhook",
  });
}
