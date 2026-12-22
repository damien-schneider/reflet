import type { httpRouter } from "convex/server";
import { internal } from "../../_generated/api";
import type { WidgetConfig } from "../../organizations/widget_config";
import {
  errorResponse,
  jsonResponse,
  optionalStorageId,
  parseId,
  parseStorageId,
} from "../helpers";
import type { ApiAuthContext } from "./auth";
import { checkWriteQuota, parseOptionalId } from "./auth";
import { publicApiRoute, readJsonBody } from "./route";
import {
  commentBodySchema,
  createFeedbackSchema,
  feedbackIdBodySchema,
  saveScreenshotSchema,
  voteFeedbackSchema,
} from "./schemas";

type Router = ReturnType<typeof httpRouter>;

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

export function registerFeedbackWriteRoutes(http: Router): void {
  // POST /api/v1/feedback/create - Create new feedback
  http.route({
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      const body = await readJsonBody(request, createFeedbackSchema);
      if (!body.success) {
        return body.response;
      }

      const { title, description, tagId, context } = body.data;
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
          context,
          description,
          externalUserId: auth.externalUserId ?? auth.unverifiedExternalUserId,
          isInternal,
          organizationId: auth.organizationId,
          source: isSentByWidget(auth, body.data) ? "widget" : "api",
          tagId: parseOptionalId<"tags">(tagId),
          title,
        }
      );

      return jsonResponse(result, 201);
    }),
    method: "POST",
    path: "/api/v1/feedback/create",
  });

  // POST /api/v1/feedback/vote - Vote on feedback
  http.route({
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      if (!auth.externalUserId) {
        return errorResponse(
          "User identification required. Provide X-User-Token header.",
          401
        );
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
          feedbackId: parseId<"feedback">(feedbackId, "feedbackId"),
          hasPrivateAccess: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
          voteType,
        }
      );

      return jsonResponse(result);
    }),
    method: "POST",
    path: "/api/v1/feedback/vote",
  });

  // POST /api/v1/feedback/comment - Add comment to feedback
  http.route({
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      if (!auth.externalUserId) {
        return errorResponse(
          "User identification required. Provide X-User-Token header.",
          401
        );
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
          feedbackId: parseId<"feedback">(body.data.feedbackId, "feedbackId"),
          hasPrivateAccess: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
          parentId: parseOptionalId<"comments">(body.data.parentId),
        }
      );

      return jsonResponse(result, 201);
    }),
    method: "POST",
    path: "/api/v1/feedback/comment",
  });

  // POST /api/v1/feedback/subscribe - Subscribe to feedback updates
  http.route({
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      if (!auth.externalUserId) {
        return errorResponse(
          "User identification required. Provide X-User-Token header.",
          401
        );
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

      const result = await ctx.runMutation(
        internal.feedback.api_public_write.subscribeFeedbackByOrganization,
        {
          externalUserId: auth.externalUserId,
          feedbackId: parseId<"feedback">(body.data.feedbackId, "feedbackId"),
          hasPrivateAccess: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
        }
      );

      return jsonResponse(result);
    }),
    method: "POST",
    path: "/api/v1/feedback/subscribe",
  });

  // POST /api/v1/feedback/unsubscribe - Unsubscribe from feedback updates
  http.route({
    handler: publicApiRoute(async ({ auth, ctx, request }) => {
      if (!auth.externalUserId) {
        return errorResponse(
          "User identification required. Provide X-User-Token header.",
          401
        );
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

      const result = await ctx.runMutation(
        internal.feedback.api_public_write.unsubscribeFeedbackByOrganization,
        {
          externalUserId: auth.externalUserId,
          feedbackId: parseId<"feedback">(body.data.feedbackId, "feedbackId"),
          hasPrivateAccess: auth.hasPrivateAccess,
          organizationId: auth.organizationId,
        }
      );

      return jsonResponse(result);
    }),
    method: "POST",
    path: "/api/v1/feedback/unsubscribe",
  });

  // POST /api/v1/feedback/screenshot/upload-url - Generate upload URL for screenshot
  http.route({
    handler: publicApiRoute(async ({ auth, ctx }) => {
      const quota = await checkWriteQuota(
        ctx,
        auth,
        "publicApiScreenshotUploadPerPublicKey"
      );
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
  });

  // POST /api/v1/feedback/screenshot/save - Save screenshot metadata after upload
  http.route({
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
          feedbackId: parseId<"feedback">(body.data.feedbackId, "feedbackId"),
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
  });
}
