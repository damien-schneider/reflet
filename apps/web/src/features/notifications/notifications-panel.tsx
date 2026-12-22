"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { PopoverDescription, PopoverTitle } from "@ctrl-ui/react/ui/popover";
import { toast } from "@ctrl-ui/react/ui/toast";
import { GearSix } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { NotificationListItem } from "@reflet/backend/convex/notifications/queries";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { NotificationsContent } from "@/features/notifications/notifications-content";

const NOTIFICATION_LIMIT = 20;
const MARK_READ_FAILED = "Couldn’t mark notifications as read. Try again.";

function PanelHead({
  onLeave,
  onMarkAllAsRead,
}: {
  onLeave: () => void;
  onMarkAllAsRead: (() => void) | undefined;
}) {
  return (
    <div className="flex items-center gap-1 py-2 ps-4.5 pe-2">
      <PopoverTitle className="min-w-0 flex-1">Notifications</PopoverTitle>
      <PopoverDescription className="sr-only">
        What happened in your workspaces
      </PopoverDescription>
      {onMarkAllAsRead ? (
        <Button
          className="pointer-coarse:min-h-11"
          onClick={onMarkAllAsRead}
          size="sm"
          variant="ghost"
        >
          Mark all as read
        </Button>
      ) : null}
      <ButtonLink
        aria-label="Notification settings"
        className="pointer-coarse:size-11"
        iconOnly
        render={
          <Link
            href="/dashboard/account?tab=notifications"
            onNavigate={onLeave}
          />
        }
        size="sm"
        variant="ghost"
      >
        <GearSix aria-hidden="true" />
      </ButtonLink>
    </div>
  );
}

const useNotifications = () => {
  const markAsRead = useMutation(api.notifications.queries.markAsRead);
  const markAllAsRead = useMutation(api.notifications.queries.markAllAsRead);

  const reportFailure = async (work: Promise<unknown>) => {
    try {
      await work;
    } catch {
      toast.error(MARK_READ_FAILED);
    }
  };

  return {
    markAll: () => reportFailure(markAllAsRead({})),
    markOne: (notification: NotificationListItem) =>
      notification.kind === "notification" && !notification.isRead
        ? reportFailure(markAsRead({ notificationId: notification._id }))
        : undefined,
    notifications: useQuery(api.notifications.queries.list, {
      limit: NOTIFICATION_LIMIT,
    }),
  };
};

/** An invitation stays until you answer it, so only the rest can be marked. */
const canMark = ({ isRead, kind }: NotificationListItem) =>
  kind === "notification" && !isRead;

export function NotificationsPanel({ onLeave }: { onLeave: () => void }) {
  const { markAll, markOne, notifications } = useNotifications();

  return (
    <>
      <PanelHead
        onLeave={onLeave}
        onMarkAllAsRead={notifications?.some(canMark) ? markAll : undefined}
      />
      <NotificationsContent
        notifications={notifications}
        onOpen={(notification) => {
          onLeave();
          markOne(notification);
        }}
      />
    </>
  );
}
