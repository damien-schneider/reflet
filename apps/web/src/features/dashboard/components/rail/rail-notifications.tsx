"use client";

import { RailTile } from "@/features/dashboard/components/rail/tile/rail-tile";
import { cappedCount } from "@/features/dashboard/lib/navigation/waiting";
import { NotificationsPopover } from "@/features/notifications/notifications-popover";
import { useUnreadCount } from "@/features/notifications/use-unread-count";

export function RailNotifications() {
  const unread = useUnreadCount();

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
