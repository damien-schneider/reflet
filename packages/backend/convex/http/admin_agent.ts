import type { httpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { apiError } from "../shared/api_errors";
import type { FeedbackStatusValue } from "../shared/validators";
import { isFeedbackStatusValue } from "../shared/validators";
import {
  adminGet,
  adminPost,
  corsOptionsHandler,
  optionalId,
  requireStr,
  strArr,
} from "./helpers";

type Router = ReturnType<typeof httpRouter>;

const ADMIN_AGENT_PATHS = [
  "/api/v1/admin/feedback/next",
  "/api/v1/admin/feedback/claim-next",
  "/api/v1/admin/feedback/claim",
  "/api/v1/admin/feedback/create-github-issue",
] as const;

function parseStatuses(
  values: string[] | undefined
): FeedbackStatusValue[] | undefined {
  if (!values) {
    return;
  }
  return values.map((value) => {
    if (!isFeedbackStatusValue(value)) {
      throw new ConvexError(`Invalid status: ${value}`);
    }
    return value;
  });
}

/** Same rule for the query string and the JSON body: absent, or a positive integer (numeric strings allowed). */
function parseLimit(value: unknown): number | undefined {
  if (value === undefined || value === null) {
    return;
  }
  const limit =
    typeof value === "number" || typeof value === "string"
      ? Number(value)
      : Number.NaN;
  if (!Number.isInteger(limit) || limit < 1) {
    throw new ConvexError("limit must be a positive integer");
  }
  return limit;
}

function parseTagIds(values: string[] | undefined): Id<"tags">[] | undefined {
  return values
    ?.map((value) => optionalId<"tags">(value))
    .filter((id) => id !== undefined);
}

function commaList(value: string | null): string[] | undefined {
  return value ? value.split(",").filter(Boolean) : undefined;
}

function queueFilterFromUrl(url: URL) {
  return {
    limit: parseLimit(url.searchParams.get("limit")),
    statuses: parseStatuses(commaList(url.searchParams.get("statuses"))),
    tagIds: parseTagIds(commaList(url.searchParams.get("tagIds"))),
  };
}

function queueFilterFromBody(body: Record<string, unknown>) {
  return {
    limit: parseLimit(body.limit),
    statuses: parseStatuses(strArr(body.statuses)),
    tagIds: parseTagIds(strArr(body.tagIds)),
  };
}

/** 400 for a missing or malformed ID, 404 for one this organization can't see. */
async function requireFeedbackId(
  ctx: ActionCtx,
  organizationId: Id<"organizations">,
  value: unknown
): Promise<Id<"feedback">> {
  const result = await ctx.runQuery(
    internal.feedback.agent_feedback_ids.resolveFeedbackId,
    { feedbackId: requireStr(value, "feedbackId"), organizationId }
  );
  if (result === "invalid") {
    throw new ConvexError("Invalid feedbackId");
  }
  if (result === "not_found") {
    throw apiError("not_found", "Feedback not found");
  }
  return result;
}

export function registerAdminAgentRoutes(http: Router): void {
  http.route({
    handler: adminGet(async (ctx, { organizationId }, url) =>
      ctx.runQuery(internal.feedback.agent_queue.nextFeedback, {
        organizationId,
        ...queueFilterFromUrl(url),
      })
    ),
    method: "GET",
    path: "/api/v1/admin/feedback/next",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.feedback.agent_queue.claimNext, {
        claimedBy: requireStr(body.claimedBy, "claimedBy"),
        organizationId,
        ...queueFilterFromBody(body),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/claim-next",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.feedback.agent_queue.claimFeedback, {
        claimedBy: requireStr(body.claimedBy, "claimedBy"),
        feedbackId: await requireFeedbackId(
          ctx,
          organizationId,
          body.feedbackId
        ),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/claim",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runAction(
        internal.integrations.github.issue_promote.promoteFeedback,
        {
          feedbackId: await requireFeedbackId(
            ctx,
            organizationId,
            body.feedbackId
          ),
          organizationId,
        }
      )
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/create-github-issue",
  });

  for (const path of ADMIN_AGENT_PATHS) {
    http.route({ handler: corsOptionsHandler(), method: "OPTIONS", path });
  }
}
