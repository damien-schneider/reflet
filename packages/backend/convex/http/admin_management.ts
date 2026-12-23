import type { HttpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import {
  MILESTONE_LIST_STATUSES,
  TIME_HORIZONS,
} from "../admin_api/milestones";
import { adminGet, adminPost } from "./api_route";
import type { ApiEndpoint } from "./endpoint";
import { registerEndpoints } from "./endpoint";
import {
  bool,
  num,
  optionalChoice,
  optionalTagColor,
  requireChoice,
  requireStr,
  requireTagColor,
  str,
} from "./fields";
import { bodyId, requireId } from "./record_ids";

const LINK_ACTIONS = ["link", "unlink"] as const;

const MILESTONE_ENDPOINTS: ApiEndpoint[] = [
  {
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
  },
  {
    handler: adminGet(
      async (ctx, { organizationId }, url) =>
        await ctx.runQuery(internal.admin_api.milestones.getMilestone, {
          milestoneId: await requireId(ctx, "milestones", {
            name: "id",
            value: url.searchParams.get("id"),
          }),
          organizationId,
        })
    ),
    method: "GET",
    path: "/api/v1/admin/milestone",
  },
  {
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
  },
  {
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
          milestoneId: await bodyId(ctx, body, "milestoneId"),
          name: str(body.name),
          organizationId,
          targetDate: num(body.targetDate),
          timeHorizon,
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/milestone/update",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.milestones.completeMilestone, {
        milestoneId: await bodyId(ctx, body, "milestoneId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/milestone/complete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.milestones.deleteMilestone, {
        milestoneId: await bodyId(ctx, body, "milestoneId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/milestone/delete",
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) => {
      const action = requireChoice(body.action, "action", LINK_ACTIONS);
      return await ctx.runMutation(
        internal.admin_api.milestones.linkMilestoneFeedback,
        {
          action,
          feedbackId: await bodyId(ctx, body, "feedbackId"),
          milestoneId: await bodyId(ctx, body, "milestoneId"),
          organizationId,
        }
      );
    }),
    method: "POST",
    path: "/api/v1/admin/milestone/link-feedback",
  },
];

const PEOPLE_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.members.listMembers, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/members",
  },
  {
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.members.listInvitations, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/invitations",
  },
  {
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
  },
  {
    handler: adminPost(async (ctx, { organizationId }, body) =>
      ctx.runMutation(internal.admin_api.members.cancelInvitation, {
        invitationId: await bodyId(ctx, body, "invitationId"),
        organizationId,
      })
    ),
    method: "POST",
    path: "/api/v1/admin/invitation/cancel",
  },
];

const ORGANIZATION_ENDPOINTS: ApiEndpoint[] = [
  {
    handler: adminGet(async (ctx, { organizationId }) =>
      ctx.runQuery(internal.admin_api.organization.getOrganization, {
        organizationId,
      })
    ),
    method: "GET",
    path: "/api/v1/admin/organization",
  },
  {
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
  },
];

export function registerAdminManagementRoutes(http: HttpRouter): void {
  registerEndpoints(http, [
    ...MILESTONE_ENDPOINTS,
    ...PEOPLE_ENDPOINTS,
    ...ORGANIZATION_ENDPOINTS,
  ]);
}
