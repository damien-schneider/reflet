import { v } from "convex/values";
import { internalQuery, query } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import { surveyTables } from "../surveys/tableFields";
import { webhookDeliveryValidator } from "./deliveries";
import { CONSECUTIVE_FAILURES_BEFORE_DISABLE } from "./mutations";
import { webhookTables } from "./tableFields";

const MAX_DELIVERIES_LISTED = 50;

const webhookValidator = webhookTables.organizationWebhooks.validator.extend({
  _creationTime: v.number(),
  _id: v.id("organizationWebhooks"),
});

export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "view webhooks");
    const webhooks = await ctx.db
      .query("organizationWebhooks")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();
    return await Promise.all(
      webhooks.map(async ({ secret: _secret, ...webhook }) => ({
        ...webhook,
        lastDelivery: await ctx.db
          .query("webhookDeliveries")
          .withIndex("by_webhook", (q) => q.eq("webhookId", webhook._id))
          .order("desc")
          .first(),
        pausedAutomatically:
          !webhook.isActive &&
          webhook.consecutiveFailures >= CONSECUTIVE_FAILURES_BEFORE_DISABLE,
      }))
    );
  },
  returns: v.array(
    webhookValidator.omit("secret").extend({
      lastDelivery: v.union(webhookDeliveryValidator, v.null()),
      pausedAutomatically: v.boolean(),
    })
  ),
});

export const listDeliveries = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "view webhooks");
    return await ctx.db
      .query("webhookDeliveries")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .order("desc")
      .take(MAX_DELIVERIES_LISTED);
  },
  returns: v.array(webhookDeliveryValidator),
});

export const getDeliveryTarget = internalQuery({
  args: { deliveryId: v.id("webhookDeliveries") },
  handler: async (ctx, args) => {
    const delivery = await ctx.db.get(args.deliveryId);
    if (!delivery) {
      return null;
    }
    const webhook = await ctx.db.get(delivery.webhookId);
    if (!webhook) {
      return null;
    }
    return { delivery, webhook };
  },
  returns: v.union(
    v.null(),
    v.object({ delivery: webhookDeliveryValidator, webhook: webhookValidator })
  ),
});

export const getSurveyResponsePayload = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    surveyResponseId: v.id("surveyResponses"),
  },
  handler: async (ctx, args) => {
    const response = await ctx.db.get(args.surveyResponseId);
    if (
      response?.organizationId !== args.organizationId ||
      response.status !== "completed"
    ) {
      return null;
    }
    const survey = await ctx.db.get(response.surveyId);
    if (!survey) {
      return null;
    }
    const storedAnswers = await ctx.db
      .query("surveyAnswers")
      .withIndex("by_response", (q) => q.eq("responseId", response._id))
      .collect();
    const questions = await Promise.all(
      storedAnswers.map((answer) => ctx.db.get(answer.questionId))
    );
    const answers = storedAnswers.flatMap((answer, index) => {
      const question = questions[index];
      return question
        ? [
            {
              questionId: question._id,
              questionTitle: question.title,
              questionType: question.type,
              value: answer.value,
            },
          ]
        : [];
    });
    return {
      response: {
        _id: response._id,
        answers,
        channel: response.channel ?? "in_app",
        completedAt: response.completedAt,
        endingId: response.endingId,
        externalUserId: response.externalUserId,
        pageUrl: response.metadata?.pageUrl,
        respondentId: response.respondentId,
        startedAt: response.startedAt,
      },
      survey: { _id: survey._id, title: survey.title },
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      response: v.object({
        _id: v.id("surveyResponses"),
        answers: v.array(
          v.object({
            questionId: v.id("surveyQuestions"),
            questionTitle: v.string(),
            questionType: surveyTables.surveyQuestions.validator.fields.type,
            value: surveyTables.surveyAnswers.validator.fields.value,
          })
        ),
        channel: v.string(),
        completedAt: v.optional(v.number()),
        endingId: v.optional(v.string()),
        externalUserId: v.optional(v.id("externalUsers")),
        pageUrl: v.optional(v.string()),
        respondentId: v.optional(v.string()),
        startedAt: v.number(),
      }),
      survey: v.object({ _id: v.id("surveys"), title: v.string() }),
    })
  ),
});
