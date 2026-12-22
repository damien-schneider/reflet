import type { HttpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import { RELEASE_LIST_STATUSES } from "../admin_api/releases";
import { FEEDBACK_STATUS_VALUES } from "../shared/validators";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import {
  adminGet,
  adminPost,
  bool,
  num,
  optionalChoice,
  optionalTagColor,
  parseId,
  requireChoice,
  requireStr,
  requireTagColor,
  str,
} from "./helpers";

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
        tagId: parseId<"tags">(str(body.tagId), "tagId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/tag/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.tags.deleteTag, {
        organizationId,
        tagId: parseId<"tags">(str(body.tagId), "tagId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/tag/delete",
  },
];

const RELEASE_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }, url) => {
      const statusParam = url.searchParams.get("status");
      const limitParam = url.searchParams.get("limit");
      const offsetParam = url.searchParams.get("offset");
      return await ctx.runQuery(internal.admin_api.releases.listReleases, {
        limit: limitParam ? Number.parseInt(limitParam, 10) : undefined,
        offset: offsetParam ? Number.parseInt(offsetParam, 10) : undefined,
        organizationId,
        status: optionalChoice(statusParam, "status", RELEASE_LIST_STATUSES),
      });
    }),
    method: "GET",
    path: "/api/v1/admin/releases",
  },
  {
    handler: adminGet(async (ctx, { organizationId }, url) => {
      const id = url.searchParams.get("id");
      return await ctx.runQuery(internal.admin_api.releases.getRelease, {
        organizationId,
        releaseId: parseId<"releases">(id, "id"),
      });
    }),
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
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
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
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/publish",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.unpublishRelease, {
        organizationId,
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/unpublish",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.deleteRelease, {
        organizationId,
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.linkReleaseFeedback, {
        action: requireChoice(body.action, "action", LINK_ACTIONS),
        feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
        organizationId,
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/release/link-feedback",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.releases.scheduleRelease, {
        feedbackStatus: optionalChoice(
          body.feedbackStatus,
          "feedbackStatus",
          FEEDBACK_STATUS_VALUES
        ),
        organizationId,
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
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
      ctx.runMutation(internal.admin_api.releases.cancelScheduledRelease, {
        organizationId,
        releaseId: parseId<"releases">(str(body.releaseId), "releaseId"),
      })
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
        statusId: parseId<"organizationStatuses">(
          str(body.statusId),
          "statusId"
        ),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/status/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.statuses.deleteStatus, {
        organizationId,
        statusId: parseId<"organizationStatuses">(
          str(body.statusId),
          "statusId"
        ),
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
        pairId: parseId<"duplicatePairs">(str(body.pairId), "pairId"),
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
        pairId: body.pairId
          ? parseId<"duplicatePairs">(str(body.pairId), "pairId")
          : undefined,
        sourceFeedbackId: parseId<"feedback">(
          str(body.sourceFeedbackId),
          "sourceFeedbackId"
        ),
        targetFeedbackId: parseId<"feedback">(
          str(body.targetFeedbackId),
          "targetFeedbackId"
        ),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/duplicate/merge",
  },
];

const SCREENSHOT_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet((ctx, { organizationId }, url) => {
      const feedbackId = parseId<"feedback">(
        requireStr(url.searchParams.get("feedbackId"), "feedbackId"),
        "feedbackId"
      );
      return ctx.runQuery(internal.admin_api.screenshots.listScreenshots, {
        feedbackId,
        organizationId,
      });
    }),
    method: "GET",
    path: "/api/v1/admin/screenshots",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.screenshots.deleteScreenshot, {
        organizationId,
        screenshotId: parseId<"feedbackScreenshots">(
          requireStr(body.screenshotId, "screenshotId"),
          "screenshotId"
        ),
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
