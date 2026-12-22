import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { internalAction } from "../_generated/server";
import { hmacSha256Hex } from "../shared/hmac";
import {
  describeFetchFailure,
  fetchPublicUrl,
} from "../shared/outbound/public_fetch";
import { WEBHOOK_TEST_EVENT } from "./tableFields";

const DELIVERY_TIMEOUT_MS = 10_000;

const loadPayloadData = async (
  ctx: ActionCtx,
  delivery: Doc<"webhookDeliveries">
): Promise<Record<string, unknown> | null> => {
  if (delivery.event === WEBHOOK_TEST_EVENT) {
    return { message: "Test event from Reflet", webhookId: delivery.webhookId };
  }
  if (delivery.surveyResponseId) {
    return await ctx.runQuery(
      internal.webhooks.queries.getSurveyResponsePayload,
      {
        organizationId: delivery.organizationId,
        surveyResponseId: delivery.surveyResponseId,
      }
    );
  }
  if (!delivery.feedbackId) {
    return null;
  }
  const feedback = await ctx.runQuery(
    internal.feedback.api_public_list.getFeedbackByOrganization,
    {
      feedbackId: delivery.feedbackId,
      includePrivateContext: true,
      organizationId: delivery.organizationId,
    }
  );
  return feedback?.publication === "approved" ? { feedback } : null;
};

interface DeliveryResult {
  error?: string;
  outcome: "failed" | "skipped" | "success";
  responseStatus?: number;
}

/** One signed request. Never throws: a dead endpoint is a result too. */
const post = async (
  webhook: Pick<Doc<"organizationWebhooks">, "secret" | "url">,
  delivery: Doc<"webhookDeliveries">,
  data: Record<string, unknown>
): Promise<DeliveryResult> => {
  const body = JSON.stringify({
    createdAt: delivery.createdAt,
    data,
    event: delivery.event,
    id: delivery._id,
    organizationId: delivery.organizationId,
  });
  const signature = await hmacSha256Hex(webhook.secret, body);
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), DELIVERY_TIMEOUT_MS);
  try {
    const { response } = await fetchPublicUrl(
      webhook.url,
      {
        body,
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Reflet-Webhooks/1.0",
          "X-Reflet-Delivery": delivery._id,
          "X-Reflet-Event": delivery.event,
          "X-Reflet-Signature": `sha256=${signature}`,
        },
        method: "POST",
        signal: abort.signal,
      },
      { followRedirects: false }
    );
    await response.body?.cancel();
    return {
      error: response.ok ? undefined : `HTTP ${response.status}`,
      outcome: response.ok ? "success" : "failed",
      responseStatus: response.status,
    };
  } catch (error) {
    return { error: describeFetchFailure(error), outcome: "failed" };
  } finally {
    clearTimeout(timeout);
  }
};

export const deliver = internalAction({
  args: { deliveryId: v.id("webhookDeliveries") },
  handler: async (ctx, args) => {
    const target = await ctx.runQuery(
      internal.webhooks.queries.getDeliveryTarget,
      { deliveryId: args.deliveryId }
    );
    if (target?.delivery.status !== "pending") {
      return null;
    }
    const { delivery, webhook } = target;
    const record = (result: DeliveryResult) =>
      ctx.runMutation(internal.webhooks.mutations.recordResult, {
        ...result,
        deliveryId: delivery._id,
      });

    if (!(webhook.isActive || delivery.event === WEBHOOK_TEST_EVENT)) {
      await record({ error: "Webhook paused", outcome: "skipped" });
      return null;
    }
    const data = await loadPayloadData(ctx, delivery);
    await record(
      data
        ? await post(webhook, delivery, data)
        : { error: "No longer public", outcome: "skipped" }
    );
    return null;
  },
  returns: v.null(),
});
