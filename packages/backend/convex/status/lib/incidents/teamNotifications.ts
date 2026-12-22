import { internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { isOrgAdmin } from "../../../shared/membership";

export type TeamNotificationType = "incident_detected" | "incident_resolved";

const TEAM_NOTIFICATION_TITLES: Record<TeamNotificationType, string> = {
  incident_detected: "Incident detected",
  incident_resolved: "Incident resolved",
};

export const notifyOrgAdmins = async (
  ctx: MutationCtx,
  {
    incident,
    organization,
    type,
  }: {
    incident: Doc<"statusIncidents">;
    organization: Doc<"organizations">;
    type: TeamNotificationType;
  }
): Promise<void> => {
  const members = await ctx.db
    .query("organizationMembers")
    .withIndex("by_org_user", (q) =>
      q.eq("organizationId", incident.organizationId)
    )
    .collect();
  const title = TEAM_NOTIFICATION_TITLES[type];
  const now = Date.now();

  for (const admin of members.filter((member) => isOrgAdmin(member.role))) {
    await ctx.db.insert("notifications", {
      createdAt: now,
      incidentId: incident._id,
      isRead: false,
      message: incident.title,
      organizationId: incident.organizationId,
      title,
      type,
      userId: admin.userId,
    });
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.push.sendPushNotification,
      {
        message: incident.title,
        title,
        type,
        url: `/dashboard/${organization.slug}/status`,
        userId: admin.userId,
      }
    );
  }
};
