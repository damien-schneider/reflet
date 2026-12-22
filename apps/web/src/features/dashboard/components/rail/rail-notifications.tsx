"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { RailTile } from "@/features/dashboard/components/rail/tile/rail-tile";
import { cappedCount } from "@/features/dashboard/lib/navigation/waiting";
import { NotificationsPopover } from "@/features/notifications/notifications-popover";

export function RailNotifications() {
  const unread = useQuery(api.notifications.queries.getUnreadCount) ?? 0;

  return (
    <NotificationsPopover
      side="right"
      trigger={
        <RailTile
          detail={unread > 0 ? `${cappedCount(unread)} unread` : undefined}
          icon="notifications"
          label="Notifications"
          tone={unread > 0 ? "waiting" : undefined}
        />
      }
    />
  );
}
