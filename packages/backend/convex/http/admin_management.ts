import type { httpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import {
  MILESTONE_LIST_STATUSES,
  TIME_HORIZONS,
} from "../admin_api/milestones";
import {
  adminGet,
  adminPost,
  bool,
  corsOptionsHandler,
  num,
  optionalChoice,
  optionalTagColor,
  parseId,
  requireChoice,
  requireStr,
  requireTagColor,
  str,
} from "./helpers";

type Router = ReturnType<typeof httpRouter>;

const LINK_ACTIONS = ["link", "unlink"] as const;

const ADMIN_MANAGEMENT_PATHS = [
  "/api/v1/admin/milestones",
  "/api/v1/admin/milestone",
  "/api/v1/admin/milestone/create",
  "/api/v1/admin/milestone/update",
  "/api/v1/admin/milestone/complete",
  "/api/v1/admin/milestone/delete",
  "/api/v1/admin/milestone/link-feedback",
  "/api/v1/admin/members",
  "/api/v1/admin/invitations",
  "/api/v1/admin/invitation/create",
  "/api/v1/admin/invitation/cancel",
  "/api/v1/admin/organization",
  "/api/v1/admin/organization/update",
] as const;

export function registerAdminManagementRoutes(http: Router): void {
  // ============================================
  // MILESTONES
  // ============================================

  http.route({
    handler: adminGet(async (ctx, { organizationId }, url) => {
      const status = optionalChoice(
        url.searchParams.get("status"),
        "status",
        MILESTONE_LIST_STATUSES
      );
      return await ctx.runQuery(internal.admin_api.milestones.listMilestones, {
        organizationId,
        status,
      });
    }),
    method: "GET",
    path: "/api/v1/admin/milestones",
  });

  http.route({
    handler: adminGet(async (ctx, { organizationId }, url) => {
      const id = url.searchParams.get("id");
      return await ctx.runQuery(internal.admin_api.milestones.getMilestone, {
        milestoneId: parseId<"milestones">(id, "id"),
        organizationId,
      });
    }),
    method: "GET",
    path: "/api/v1/admin/milestone",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const timeHorizon = requireChoice(
        body.timeHorizon,
        "timeHorizon",
        TIME_HORIZONS
      );
      return await ctx.runMutation(
        internal.admin_api.milestones.createMilestone,
        {
          color: requireTagColor(body.color),
          description: str(body.description),
          emoji: str(body.emoji),
          isPublic: bool(body.isPublic),
          name: requireStr(body.name, "name"),
          organizationId,
          targetDate: num(body.targetDate),
          timeHorizon,
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/milestone/create",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const timeHorizon = optionalChoice(
        body.timeHorizon,
        "timeHorizon",
        TIME_HORIZONS
      );
      return await ctx.runMutation(
        internal.admin_api.milestones.updateMilestone,
        {
          color: optionalTagColor(body.color),
          description: str(body.description),
          emoji: str(body.emoji),
          isPublic: bool(body.isPublic),
          milestoneId: parseId<"milestones">(
            str(body.milestoneId),
            "milestoneId"
          ),
          name: str(body.name),
          organizationId,
          targetDate: num(body.targetDate),
          timeHorizon,
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/milestone/update",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.milestones.completeMilestone, {
        milestoneId: parseId<"milestones">(
          str(body.milestoneId),
          "milestoneId"
        ),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/milestone/complete",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.milestones.deleteMilestone, {
        milestoneId: parseId<"milestones">(
          str(body.milestoneId),
          "milestoneId"
        ),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/milestone/delete",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const action = requireChoice(body.action, "action", LINK_ACTIONS);
      return await ctx.runMutation(
        internal.admin_api.milestones.linkMilestoneFeedback,
        {
          action,
          feedbackId: parseId<"feedback">(str(body.feedbackId), "feedbackId"),
          milestoneId: parseId<"milestones">(
            str(body.milestoneId),
            "milestoneId"
          ),
          organizationId,
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/milestone/link-feedback",
  });

  // ============================================
  // MEMBERS & INVITATIONS
  // ============================================

  http.route({
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.members.listMembers, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/members",
  });

  http.route({
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.members.listInvitations, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/invitations",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) => {
      if (body.role !== undefined && body.role !== "member") {
        throw new ConvexError("The API can only invite members");
      }
      return await ctx.runMutation(
        internal.admin_api.members.createInvitation,
        { email: requireStr(body.email, "email"), organizationId }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/invitation/create",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.members.cancelInvitation, {
        invitationId: parseId<"invitations">(
          str(body.invitationId),
          "invitationId"
        ),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/invitation/cancel",
  });

  // ============================================
  // ORGANIZATION
  // ============================================

  http.route({
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.organization.getOrganization, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/organization",
  });

  http.route({
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.organization.updateOrganization, {
        isPublic: bool(body.isPublic),
        name: str(body.name),
        organizationId,
        primaryColor: str(body.primaryColor),
        supportEnabled: bool(body.supportEnabled),
      })
    ),
    method: "POST",
    path: "/api/v1/admin/organization/update",
  });

  // --- CORS preflight for all admin management routes ---
  for (const path of ADMIN_MANAGEMENT_PATHS) {
    http.route({ handler: corsOptionsHandler(), method: "OPTIONS", path });
  }
}
