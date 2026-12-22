import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import { randomSecretHex } from "../shared/hmac";
import { assertPublicHttpUrl } from "../shared/outbound/public_fetch";
import type { WebhookEvent } from "./tableFields";
import { WEBHOOK_TEST_EVENT, webhookEvent } from "./tableFields";

const RETRY_DELAYS_MS = [60_000, 600_000];
export const CONSECUTIVE_FAILURES_BEFORE_DISABLE = 20;

type WebhookSubject =
  | {
      event: Exclude<WebhookEvent, "survey.response.completed">;
      feedbackId: Id<"feedback">;
    }
  | {
      event: "survey.response.completed";
      surveyResponseId: Id<"surveyResponses">;
    };

export async function emitWebhookEvent(
  ctx: MutationCtx,
  args: WebhookSubject & { organizationId: Id<"organizations"> }
): Promise<void> {
  const webhooks = await ctx.db
    .query("organizationWebhooks")
    .withIndex("by_organization", (q) =>
      q.eq("organizationId", args.organizationId)
    )
    .collect();
  const now = Date.now();

  for (const webhook of webhooks) {
    if (!(webhook.isActive && webhook.events.includes(args.event))) {
      continue;
    }
    const deliveryId = await ctx.db.insert("webhookDeliveries", {
      attempts: 0,
      createdAt: now,
      event: args.event,
      ...("feedbackId" in args
        ? { feedbackId: args.feedbackId }
        : { surveyResponseId: args.surveyResponseId }),
      organizationId: args.organizationId,
      status: "pending",
      webhookId: webhook._id,
    });
    await ctx.scheduler.runAfter(0, internal.webhooks.deliver.deliver, {
      deliveryId,
    });
  }
}

export const create = mutation({
  args: {
    description: v.optional(v.string()),
    events: v.array(webhookEvent),
    organizationId: v.id("organizations"),
    url: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "manage webhooks");
    assertPublicHttpUrl(args.url);
    if (args.events.length === 0) {
      throw new Error("Select at least one event");
    }

    const secret = randomSecretHex();
    const now = Date.now();
    const webhookId = await ctx.db.insert("organizationWebhooks", {
      consecutiveFailures: 0,
      createdAt: now,
      description: args.description,
      events: args.events,
      isActive: true,
      organizationId: args.organizationId,
      secret,
      updatedAt: now,
      url: args.url,
    });

    return { secret, webhookId };
  },
});

export const update = mutation({
  args: {
    description: v.optional(v.string()),
    events: v.optional(v.array(webhookEvent)),
    isActive: v.optional(v.boolean()),
    url: v.optional(v.string()),
    webhookId: v.id("organizationWebhooks"),
  },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.webhookId);
    if (!webhook) {
      throw new Error("Webhook not found");
    }
    await requireOrgAdmin(ctx, webhook.organizationId, "manage webhooks");
    if (args.url !== undefined) {
      assertPublicHttpUrl(args.url);
    }
    if (args.events !== undefined && args.events.length === 0) {
      throw new Error("Select at least one event");
    }

    const { webhookId, ...updates } = args;
    await ctx.db.patch(webhookId, {
      ...updates,
      consecutiveFailures:
        args.isActive === true ? 0 : webhook.consecutiveFailures,
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { webhookId: v.id("organizationWebhooks") },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.webhookId);
    if (!webhook) {
      return;
    }
    await requireOrgAdmin(ctx, webhook.organizationId, "manage webhooks");

    const deliveries = await ctx.db
      .query("webhookDeliveries")
      .withIndex("by_webhook", (q) => q.eq("webhookId", args.webhookId))
      .collect();
    for (const delivery of deliveries) {
      await ctx.db.delete(delivery._id);
    }
    await ctx.db.delete(args.webhookId);
  },
});

/** Queues a signed "ping" to the endpoint, even while it is paused, so admins can check it before relying on it. */
export const sendTest = mutation({
  args: { webhookId: v.id("organizationWebhooks") },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.webhookId);
    if (!webhook) {
      throw new Error("Webhook not found");
    }
    await requireOrgAdmin(ctx, webhook.organizationId, "manage webhooks");
    const deliveryId = await ctx.db.insert("webhookDeliveries", {
      attempts: 0,
      createdAt: Date.now(),
      event: WEBHOOK_TEST_EVENT,
      organizationId: webhook.organizationId,
      status: "pending",
      webhookId: webhook._id,
    });
    await ctx.scheduler.runAfter(0, internal.webhooks.deliver.deliver, {
      deliveryId,
    });
    return deliveryId;
  },
  returns: v.id("webhookDeliveries"),
});

async function recordFailure(
  ctx: MutationCtx,
  delivery: Doc<"webhookDeliveries">,
  failure: { error?: string; responseStatus?: number }
): Promise<void> {
  const now = Date.now();
  const attempts = delivery.attempts + 1;
  const isTest = delivery.event === WEBHOOK_TEST_EVENT;
  const retryDelayMs = isTest ? undefined : RETRY_DELAYS_MS[attempts - 1];
  await ctx.db.patch(delivery._id, {
    attempts,
    lastError: failure.error,
    nextAttemptAt: retryDelayMs === undefined ? undefined : now + retryDelayMs,
    responseStatus: failure.responseStatus,
    status: retryDelayMs === undefined ? "failed" : "pending",
  });
  if (retryDelayMs !== undefined) {
    await ctx.scheduler.runAfter(
      retryDelayMs,
      internal.webhooks.deliver.deliver,
      { deliveryId: delivery._id }
    );
  }

  const webhook = isTest ? null : await ctx.db.get(delivery.webhookId);
  if (!webhook) {
    return;
  }
  const consecutiveFailures = webhook.consecutiveFailures + 1;
  const exhausted = consecutiveFailures >= CONSECUTIVE_FAILURES_BEFORE_DISABLE;
  await ctx.db.patch(webhook._id, {
    consecutiveFailures,
    isActive: exhausted ? false : webhook.isActive,
    updatedAt: now,
  });
}

export const recordResult = internalMutation({
  args: {
    deliveryId: v.id("webhookDeliveries"),
    error: v.optional(v.string()),
    outcome: v.union(
      v.literal("success"),
      v.literal("failed"),
      v.literal("skipped")
    ),
    responseStatus: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery) {
      return;
    }

    if (args.outcome === "skipped") {
      await ctx.db.patch(delivery._id, {
        lastError: args.error,
        nextAttemptAt: undefined,
        status: "skipped",
      });
      return;
    }
    if (args.outcome === "failed") {
      await recordFailure(ctx, delivery, args);
      return;
    }

    await ctx.db.patch(delivery._id, {
      attempts: delivery.attempts + 1,
      lastError: undefined,
      nextAttemptAt: undefined,
      responseStatus: args.responseStatus,
      status: "success",
    });
    const webhook =
      delivery.event === WEBHOOK_TEST_EVENT
        ? null
        : await ctx.db.get(delivery.webhookId);
    if (webhook) {
      await ctx.db.patch(webhook._id, {
        consecutiveFailures: 0,
        updatedAt: Date.now(),
      });
    }
  },
});
