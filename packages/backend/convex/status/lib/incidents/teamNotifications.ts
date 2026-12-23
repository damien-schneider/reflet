import { internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { orgAdminIdsExcept } from "../../../shared/membership";

export type TeamNotificationType = "incident_detected" | "incident_resolved";

const TEAM_NOTIFICATION_TITLES: Record<TeamNotificationType, string> = {
  incident_detected: "Incident detected",
  incident_resolved: "Incident resolved",
};

export const notifyOrgAdmins = async (
  ctx: MutationCtx,
  {
    actorId,
    incident,
    organization,
    type,
  }: {
    /** Whoever did it knows already. Nobody did what a check noticed. */
    actorId: string | undefined;
    incident: Doc<"statusIncidents">;
    organization: Doc<"organizations">;
    type: TeamNotificationType;
  }
): Promise<void> => {
  const adminIds = await orgAdminIdsExcept(
    ctx,
    incident.organizationId,
    actorId
  );
  const title = TEAM_NOTIFICATION_TITLES[type];
  const now = Date.now();

  for (const userId of adminIds) {
    await ctx.db.insert("notifications", {
      createdAt: now,
      incidentId: incident._id,
      isRead: false,
      message: incident.title,
      organizationId: incident.organizationId,
      title,
      type,
      userId,
    });
    await ctx.scheduler.runAfter(
      0,
      internal.notifications.push.sendPushNotification,
      {
        message: incident.title,
        title,
        type,
        url: `/dashboard/${organization.slug}/status`,
        userId,
      }
    );
  }
};
