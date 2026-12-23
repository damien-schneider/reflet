import type { HttpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import { RELEASE_LIST_STATUSES } from "../admin_api/releases";
import { FEEDBACK_STATUS_VALUES } from "../shared/validators";
import { adminGet, adminPost } from "./api_route";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import {
  bool,
  num,
  optionalBool,
  optionalChoice,
  optionalInt,
  optionalTagColor,
  requireChoice,
  requireStr,
  requireTagColor,
  str,
} from "./fields";
import { bodyId, optionalBodyId, requireId } from "./record_ids";

const LINK_ACTIONS = ["link", "unlink"] as const;
const DUPLICATE_ACTIONS = ["confirm", "reject"] as const;

function requireEpochMs(value: unknown, fieldName: string): number {
  const ms = num(value);
  if (ms === undefined || !Number.isInteger(ms) || ms < 0) {
    throw new ConvexError(
      `${fieldName} is required, as a time in epoch milliseconds`
    );
  }
  return ms;
}

const TAG_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.tags.listTags, { organizationId })
    ),
    method: "GET",
    path: "/api/v1/admin/tags",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.tags.createTag, {
        color: requireTagColor(body.color),
        description: str(body.description),
        icon: str(body.icon),
        isPublic: bool(body.isPublic),
        name: requireStr(body.name, "name"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/tag/create",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.tags.updateTag, {
        color: optionalTagColor(body.color),
        description: str(body.description),
        icon: str(body.icon),
        isPublic: bool(body.isPublic),
        name: str(body.name),
        organizationId,
        tagId: await bodyId(ctx, body, "tagId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/tag/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.tags.deleteTag, {
        organizationId,
        tagId: await bodyId(ctx, body, "tagId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/tag/delete",
  },
];

const RELEASE_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }, url) => {
      const { searchParams } = url;
      return await ctx.runQuery(internal.admin_api.releases.listReleases, {
        limit: optionalInt(searchParams.get("limit"), "limit", 1),
        offset: optionalInt(searchParams.get("offset"), "offset", 0),
        organizationId,
        status: optionalChoice(
          searchParams.get("status"),
          "status",
          RELEASE_LIST_STATUSES
        ),
      });
    }),
    method: "GET",
    path: "/api/v1/admin/releases",
  },
  {
    handler: adminGet(
      async (ctx, { organizationId }, url) =>
        await ctx.runQuery(internal.admin_api.releases.getRelease, {
          organizationId,
          releaseId: await requireId(ctx, "releases", {
            name: "id",
            value: url.searchParams.get("id"),
          }),
        })
    ),
    method: "GET",
    path: "/api/v1/admin/release",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.createRelease, {
        description: str(body.description),
        organizationId,
        title: requireStr(body.title, "title"),
        version: str(body.version),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/create",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.updateRelease, {
        description: str(body.description),
        organizationId,
        releaseId: await bodyId(ctx, body, "releaseId"),
        title: str(body.title),
        version: str(body.version),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.publishRelease, {
        organizationId,
        releaseId: await bodyId(ctx, body, "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/publish",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.unpublishRelease, {
        organizationId,
        releaseId: await bodyId(ctx, body, "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/unpublish",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.deleteRelease, {
        organizationId,
        releaseId: await bodyId(ctx, body, "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.linkReleaseFeedback, {
        action: requireChoice(body.action, "action", LINK_ACTIONS),
        feedbackId: await bodyId(ctx, body, "feedbackId"),
        organizationId,
        releaseId: await bodyId(ctx, body, "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/link-feedback",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.release_schedule.scheduleRelease, {
        emailSubscribers: optionalBool(
          body.emailSubscribers,
          "emailSubscribers"
        ),
        feedbackStatus: optionalChoice(
          body.feedbackStatus,
          "feedbackStatus",
          FEEDBACK_STATUS_VALUES
        ),
        notifyVoters: optionalBool(body.notifyVoters, "notifyVoters"),
        organizationId,
        pushToGithub: optionalBool(body.pushToGithub, "pushToGithub"),
        releaseId: await bodyId(ctx, body, "releaseId"),
        scheduledPublishAt: requireEpochMs(
          body.scheduledPublishAt,
          "scheduledPublishAt"
        ),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/schedule",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(
        internal.admin_api.release_schedule.cancelScheduledRelease,
        {
          organizationId,
          releaseId: await bodyId(ctx, body, "releaseId"),
        }
      )
    ),
    method: "POST",
    path: "/api/v1/admin/release/cancel-schedule",
  },
];

const STATUS_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.statuses.listStatuses, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/statuses",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.statuses.createStatus, {
        color: requireTagColor(body.color),
        icon: str(body.icon),
        name: requireStr(body.name, "name"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/status/create",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.statuses.updateStatus, {
        color: optionalTagColor(body.color),
        icon: str(body.icon),
        name: str(body.name),
        organizationId,
        statusId: await bodyId(ctx, body, "statusId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/status/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.statuses.deleteStatus, {
        organizationId,
        statusId: await bodyId(ctx, body, "statusId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/status/delete",
  },
];

const DUPLICATE_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.duplicates.listPendingDuplicates, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/duplicates",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.duplicates.resolveDuplicate, {
        action: requireChoice(body.action, "action", DUPLICATE_ACTIONS),
        organizationId,
        pairId: await bodyId(ctx, body, "pairId"),
        resolvedBy: "api-admin",
      })
    ),
    method: "POST",
    path: "/api/v1/admin/duplicate/resolve",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.duplicates.mergeFeedback, {
        mergedBy: "api-admin",
        organizationId,
        pairId: await optionalBodyId(ctx, body, "pairId"),
        sourceFeedbackId: await bodyId(ctx, body, "sourceFeedbackId"),
        targetFeedbackId: await bodyId(ctx, body, "targetFeedbackId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/duplicate/merge",
  },
];

const SCREENSHOT_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }, url) => {
      const feedbackId = await requireId(ctx, "feedback", {
        name: "feedbackId",
        value: url.searchParams.get("feedbackId"),
      });
      return await ctx.runQuery(
        internal.admin_api.screenshots.listScreenshots,
        {
          feedbackId,
          organizationId,
        }
      );
    }),
    method: "GET",
    path: "/api/v1/admin/screenshots",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.screenshots.deleteScreenshot, {
        organizationId,
        screenshotId: await bodyId(ctx, body, "screenshotId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/screenshot/delete",
  },
];

export function registerAdminContentRoutes(http: HttpRouter): void {
  registerEndpoints(http, [
    ...TAG_ENDPOINTS,
    ...RELEASE_ENDPOINTS,
    ...STATUS_ENDPOINTS,
    ...DUPLICATE_ENDPOINTS,
    ...SCREENSHOT_ENDPOINTS,
  ]);
}
