import type { WithoutSystemFields } from "convex/server";
import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation, query } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import { goneError } from "../shared/gone";
import { WEBHOOK_TEST_EVENT, webhookTables } from "./tableFields";

const PURGE_BATCH = 200;

export const webhookDeliveryValidator =
  webhookTables.webhookDeliveries.validator.extend({
    _creationTime: v.number(),
    _id: v.id("webhookDeliveries"),
  });

type NewDelivery = Pick<
  WithoutSystemFields<Doc<"webhookDeliveries">>,
  "event" | "feedbackId" | "organizationId" | "surveyResponseId" | "webhookId"
>;

/** Records a delivery and sends it right away. */
export const queueDelivery = async (
  ctx: MutationCtx,
  delivery: NewDelivery
): Promise<Id<"webhookDeliveries">> => {
  const deliveryId = await ctx.db.insert("webhookDeliveries", {
    ...delivery,
    attempts: 0,
    createdAt: Date.now(),
    status: "pending",
  });
  await ctx.scheduler.runAfter(0, internal.webhooks.deliver.deliver, {
    deliveryId,
  });
  return deliveryId;
};

/** One endpoint's deliveries, newest first, so a noisy endpoint can't hide the others. */
export const list = query({
  args: {
    paginationOpts: paginationOptsValidator,
    webhookId: v.id("organizationWebhooks"),
  },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.webhookId);
    if (!webhook) {
      return { continueCursor: "", isDone: true, page: [] };
    }
    await requireOrgAdmin(ctx, webhook.organizationId, "view webhooks");
    return await ctx.db
      .query("webhookDeliveries")
      .withIndex("by_webhook", (q) => q.eq("webhookId", args.webhookId))
      .order("desc")
      .paginate(args.paginationOpts);
  },
  returns: paginationResultValidator(webhookDeliveryValidator),
});

/**
 * Sends the event again as a new delivery, so the history keeps the first one.
 * The payload is built from how the request looks now.
 */
export const redeliver = mutation({
  args: { deliveryId: v.id("webhookDeliveries") },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    const webhook = delivery && (await ctx.db.get(delivery.webhookId));
    if (!webhook) {
      throw goneError("delivery");
    }
    await requireOrgAdmin(ctx, webhook.organizationId, "manage webhooks");
    if (delivery.status === "pending") {
      throw new ConvexError("This delivery is still being sent");
    }
    if (!webhook.isActive && delivery.event !== WEBHOOK_TEST_EVENT) {
      throw new ConvexError("Turn the webhook on to send this again");
    }
    const { event, feedbackId, organizationId, surveyResponseId, webhookId } =
      delivery;
    return await queueDelivery(ctx, {
      event,
      feedbackId,
      organizationId,
      surveyResponseId,
      webhookId,
    });
  },
  returns: v.id("webhookDeliveries"),
});

/** Clears the history of a deleted webhook, a batch at a time. */
export const purge = internalMutation({
  args: { webhookId: v.id("organizationWebhooks") },
  handler: async (ctx, args) => {
    const deliveries = await ctx.db
      .query("webhookDeliveries")
      .withIndex("by_webhook", (q) => q.eq("webhookId", args.webhookId))
      .take(PURGE_BATCH);
    for (const { _id } of deliveries) {
      await ctx.db.delete(_id);
    }
    if (deliveries.length === PURGE_BATCH) {
      await ctx.scheduler.runAfter(0, internal.webhooks.deliveries.purge, args);
    }
    return null;
  },
  returns: v.null(),
});
