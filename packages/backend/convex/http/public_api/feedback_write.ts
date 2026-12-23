import type { FunctionReference, HttpRouter } from "convex/server";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { WidgetConfig } from "../../organizations/widget_config";
import type { ApiEndpoint } from "../endpoint";
import { registerEndpoints } from "../endpoint";
import { optionalStorageId, parseStorageId } from "../fields";
import { bodyId, optionalBodyId } from "../record_ids";
import { errorResponse, jsonResponse } from "../responses";
import type { ApiAuthContext } from "./auth";
import { publicApiRoute, readJsonBody } from "./route";
import {
  commentBodySchema,
  createFeedbackSchema,
  feedbackIdBodySchema,
  saveScreenshotSchema,
  voteFeedbackSchema,
} from "./schemas";
import { checkWriteQuota } from "./write_quota";

const SCREENSHOTS_OFF = "Screenshots are turned off for this widget.";

/** A user the customer's server vouched for, or the team's own secret key. */
const isIdentified = (auth: ApiAuthContext): boolean =>
  auth.hasPrivateAccess || auth.externalUserId !== undefined;

/** The script widget names itself, the React one stamps its version. */
const isSentByWidget = (
  auth: ApiAuthContext,
  body: { context?: { sdkVersion?: string }; source?: string }
): boolean =>
  !auth.hasPrivateAccess &&
  (body.source === "widget" || body.context?.sdkVersion !== undefined);

const acceptsScreenshots = (
  auth: ApiAuthContext,
  widget: WidgetConfig
): boolean => auth.hasPrivateAccess || widget.allowScreenshots;

const userRequired = (): Response =>
  errorResponse(
    "User identification required. Provide X-User-Token header.",
    401
  );

type FollowMutation = FunctionReference<
  "mutation",
  "internal",
  {
    externalUserId: Id<"externalUsers">;
    feedbackId: Id<"feedback">;
    hasPrivateAccess?: boolean;
    organizationId: Id<"organizations">;
  }
>;

const followRoute = (change: FollowMutation) =>
  publicApiRoute(async ({ auth, ctx, request }) => {
    if (!auth.externalUserId) {
      return userRequired();
    }
    const body = await readJsonBody(request, feedbackIdBodySchema);
    if (!body.success) {
      return body.response;
    }
    if (!body.data.feedbackId) {
      return errorResponse("Feedback ID is required", 400);
    }
    const quota = await checkWriteQuota(ctx, auth);
    if (!quota.allowed) {
      return quota.response;
    }
    const result = await ctx.runMutation(change, {
      externalUserId: auth.externalUserId,
      feedbackId: await bodyId(ctx, body.data, "feedbackId"),
      hasPrivateAccess: auth.hasPrivateAccess,
      organizationId: auth.organizationId,
    });
    return jsonResponse(result);
  });

const FEEDBACK_WRITE_ENDPOINTS: ApiEndpoint[] = [
  // POST /api/v1/feedback/create - Create new feedback
  {
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      const body = await readJsonBody(request, createFeedbackSchema);
      if (!body.success) {
        return body.response;
      }

      const { contactEmail, title, description, context } = body.data;
      const isInternal =
        "devtoolsTokenId" in auth.credential || body.data.internal === true;
      if (isInternal && !auth.hasPrivateAccess) {
        return errorResponse("Internal feedback requires a secret key", 403);
      }
      if (!(title && description)) {
        return errorResponse("Title and description are required", 400);
      }

      const quota = await checkWriteQuota(ctx, auth);
      if (!quota.allowed) {
        return quota.response;
      }
      if (quota.widget.whoCanPost === "signed" && !isIdentified(auth)) {
        return errorResponse(
          "Sign in to send feedback. This team only accepts it from signed in users, so the request needs a signed X-User-Token header.",
          401
        );
      }

      const result = await ctx.runMutation(
        internal.feedback.api_public_write.createFeedbackByOrganization,
        {
          authorId: auth.memberUserId,
          contactEmail,
          context,
          description,
          externalUserId: auth.externalUserId ?? auth.unverifiedExternalUserId,
          hasPrivateAccess: auth.hasPrivateAccess,
          isInternal,
          organizationId: auth.organizationId,
          signedUserId: auth.externalUserId,
          source: isSentByWidget(auth, body.data) ? "widget" : "api",
          tagId: await optionalBodyId(ctx, body.data, "tagId"),
          title,
        }
      );

      return jsonResponse(result, 201);
    }),
    method: "POST",
    path: "/api/v1/feedback/create",
  },
  // POST /api/v1/feedback/vote - Vote on feedback
  {
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      if (!auth.externalUserId) {
        return userRequired();
      }

      const body = await readJsonBody(request, voteFeedbackSchema);
      if (!body.success) {
        return body.response;
      }

      const { feedbackId, voteType } = body.data;
      if (!feedbackId) {
        return errorResponse("Feedback ID is required", 400);
      }

      const quota = await checkWriteQuota(ctx, auth);
      if (!quota.allowed) {
        return quota.response;
      }

      const result = await ctx.runMutation(
        internal.feedback.api_public_write.voteFeedbackByOrganization,
        {
          externalUserId: auth.externalUserId,
          feedbackId: await bodyId(ctx, body.data, "feedbackId"),
          hasPrivateAccess: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
          voteType,
        }
      );

      return jsonResponse(result);
    }),
    method: "POST",
    path: "/api/v1/feedback/vote",
  },
  // POST /api/v1/feedback/comment - Add comment to feedback
  {
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      if (!auth.externalUserId) {
        return userRequired();
      }

      const body = await readJsonBody(request, commentBodySchema);
      if (!body.success) {
        return body.response;
      }

      if (!(body.data.feedbackId && body.data.body)) {
        return errorResponse("Feedback ID and comment body are required", 400);
      }

      const quota = await checkWriteQuota(ctx, auth);
      if (!quota.allowed) {
        return quota.response;
      }

      const result = await ctx.runMutation(
        internal.feedback.api_public_write.addCommentByOrganization,
        {
          body: body.data.body,
          externalUserId: auth.externalUserId,
          feedbackId: await bodyId(ctx, body.data, "feedbackId"),
          hasPrivateAccess: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
          parentId: await optionalBodyId(ctx, body.data, "parentId"),
        }
      );

      return jsonResponse(result, 201);
    }),
    method: "POST",
    path: "/api/v1/feedback/comment",
  },
  // POST /api/v1/feedback/subscribe - Subscribe to feedback updates
  {
    handler: followRoute(
      internal.feedback.api_public_write.subscribeFeedbackByOrganization
    ),
    method: "POST",
    path: "/api/v1/feedback/subscribe",
  },
  // POST /api/v1/feedback/unsubscribe - Unsubscribe from feedback updates
  {
    handler: followRoute(
      internal.feedback.api_public_write.unsubscribeFeedbackByOrganization
    ),
    method: "POST",
    path: "/api/v1/feedback/unsubscribe",
  },
  // POST /api/v1/feedback/screenshot/upload-url - Generate upload URL for screenshot
  {
    handler: publicApiRoute(async ({ auth, ctx }) => {
      const quota = await checkWriteQuota(ctx, auth, "screenshot");
      if (!quota.allowed) {
        return quota.response;
      }
      if (!acceptsScreenshots(auth, quota.widget)) {
        return errorResponse(SCREENSHOTS_OFF, 403);
      }

      const uploadUrl = await ctx.runMutation(
        internal.feedback.screenshots.generatePublicUploadUrl,
        {}
      );

      return jsonResponse({ uploadUrl });
    }),
    method: "POST",
    path: "/api/v1/feedback/screenshot/upload-url",
  },
  // POST /api/v1/feedback/screenshot/save - Save screenshot metadata after upload
  {
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      const body = await readJsonBody(request, saveScreenshotSchema);
      if (!body.success) {
        return errorResponse("feedbackId and storageId are required", 400);
      }
      const org = await ctx.runQuery(
        internal.organizations.widget_settings.getForPublicKey,
        { organizationId: auth.organizationId }
      );
      if (!(org && acceptsScreenshots(auth, org.widget))) {
        return errorResponse(SCREENSHOTS_OFF, 403);
      }

      const screenshotId = await ctx.runMutation(
        internal.feedback.screenshots.saveScreenshotPublic,
        {
          annotatedStorageId: optionalStorageId(body.data.annotatedStorageId),
          annotations: body.data.annotations,
          captureSource: body.data.captureSource ?? "widget",
          externalUserId: auth.externalUserId ?? auth.unverifiedExternalUserId,
          feedbackId: await bodyId(ctx, body.data, "feedbackId"),
          filename: body.data.filename ?? "screenshot.png",
          height: body.data.height,
          organizationId: auth.organizationId,
          pageUrl: body.data.pageUrl,
          requireReporter: !auth.hasPrivateAccess,
          storageId: parseStorageId(body.data.storageId, "storageId"),
          width: body.data.width,
        }
      );

      return jsonResponse({ screenshotId });
    }),
    method: "POST",
    path: "/api/v1/feedback/screenshot/save",
  },
];

export function registerFeedbackWriteRoutes(http: HttpRouter): void {
  registerEndpoints(http, FEEDBACK_WRITE_ENDPOINTS);
}
