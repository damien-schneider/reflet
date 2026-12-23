import type { HttpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import type { FeedbackStatusValue } from "../shared/validators";
import { isFeedbackStatusValue } from "../shared/validators";
import { adminGet, adminPost } from "./api_route";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import { optionalInt, requireStr, strArr } from "./fields";
import { bodyId, tagIds } from "./record_ids";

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

function commaList(value: string | null): string[] | undefined {
  return value ? value.split(",").filter(Boolean) : undefined;
}

async function queueFilterFromUrl(ctx: ActionCtx, url: URL) {
  return {
    limit: optionalInt(url.searchParams.get("limit"), "limit", 1),
    statuses: parseStatuses(commaList(url.searchParams.get("statuses"))),
    tagIds: await tagIds(
      ctx,
      { tagIds: commaList(url.searchParams.get("tagIds")) },
      "tagIds"
    ),
  };
}

async function queueFilterFromBody(
  ctx: ActionCtx,
  body: Record<string, unknown>
) {
  return {
    limit: optionalInt(body.limit, "limit", 1),
    statuses: parseStatuses(strArr(body.statuses)),
    tagIds: await tagIds(ctx, body, "tagIds"),
  };
}

const AGENT_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }, url) =>
      ctx.runQuery(internal.feedback.agent_queue.nextFeedback, {
        organizationId,
        ...(await queueFilterFromUrl(ctx, url)),
      })
    ),
    method: "GET",
    path: "/api/v1/admin/feedback/next",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.feedback.agent_queue.claimNext, {
        claimedBy: requireStr(body.claimedBy, "claimedBy"),
        organizationId,
        ...(await queueFilterFromBody(ctx, body)),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/claim-next",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.feedback.agent_queue.claimFeedback, {
        claimedBy: requireStr(body.claimedBy, "claimedBy"),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/claim",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runAction(
        internal.integrations.github.issue_promote.promoteFeedback,
        {
          feedbackId: await bodyId(ctx, body, "feedbackId"),
          organizationId,
        }
      )
    ),
    method: "POST",
    path: "/api/v1/admin/feedback/create-github-issue",
  },
];

export function registerAdminAgentRoutes(http: HttpRouter): void {
  registerEndpoints(http, AGENT_ENDPOINTS);
}
