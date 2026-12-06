"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { toast } from "@ctrl-ui/react/ui/toast";
import { GearSix } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { NotificationListItem } from "@reflet/backend/convex/notifications/queries";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { NotificationsContent } from "@/features/notifications/notifications-content";
import { PushNotificationPrompt } from "@/features/notifications/push-notification-prompt";

const NOTIFICATION_LIMIT = 10;
const MARK_READ_FAILED = "Couldn’t mark notifications as read. Try again.";

function UnreadSummary({ unreadCount }: { unreadCount: number | undefined }) {
  if (unreadCount === undefined) {
    return <Skeleton aria-hidden="true" className="mt-1 h-3 w-20" />;
  }
  return (
    <PopoverDescription>
      {unreadCount === 0 ? (
        "You’re all caught up"
      ) : (
        <>
          <span className="tabular-nums">{unreadCount}</span> unread
        </>
      )}
    </PopoverDescription>
  );
}

function NotificationsHeader({
  onMarkAllAsRead,
  onSettingsNavigate,
  unreadCount,
}: {
  onMarkAllAsRead: (() => void) | undefined;
  onSettingsNavigate: () => void;
  unreadCount: number | undefined;
}) {
  return (
    <PopoverHeader className="flex flex-row items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <PopoverTitle>Notifications</PopoverTitle>
        <UnreadSummary unreadCount={unreadCount} />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {onMarkAllAsRead ? (
          <Button
            className="min-h-11"
            onClick={onMarkAllAsRead}
            size="sm"
            variant="ghost"
          >
            Mark all as read
          </Button>
        ) : null}
        <ButtonLink
          aria-label="Notification settings"
          className="min-h-11 min-w-11"
          iconOnly
          render={
            <Link
              href="/dashboard/account?tab=notifications"
              onNavigate={onSettingsNavigate}
            />
          }
          variant="ghost"
        >
          <GearSix aria-hidden="true" className="size-4" />
        </ButtonLink>
      </div>
    </PopoverHeader>
  );
}

function NotificationsPanel({ onNavigate }: { onNavigate: () => void }) {
  const notifications = useQuery(api.notifications.queries.list, {
    limit: NOTIFICATION_LIMIT,
  });
  const unreadCount = useQuery(api.notifications.queries.getUnreadCount);
  const markAsRead = useMutation(api.notifications.queries.markAsRead);
  const markAllAsRead = useMutation(api.notifications.queries.markAllAsRead);
  const hasUnreadNotifications =
    notifications?.some(
      (notification) =>
        notification.kind === "notification" && !notification.isRead
    ) === true;

  const openNotification = async (notification: NotificationListItem) => {
    onNavigate();
    if (notification.kind !== "notification" || notification.isRead) {
      return;
    }
    try {
      await markAsRead({ notificationId: notification._id });
    } catch {
      toast.error(MARK_READ_FAILED);
    }
  };

  const markEverythingRead = async () => {
    try {
      await markAllAsRead({});
    } catch {
      toast.error(MARK_READ_FAILED);
    }
  };

  return (
    <>
      <NotificationsHeader
        onMarkAllAsRead={
          hasUnreadNotifications ? markEverythingRead : undefined
        }
        onSettingsNavigate={onNavigate}
        unreadCount={unreadCount}
      />
      <NotificationsContent
        notifications={notifications}
        onOpen={openNotification}
      />
    </>
  );
}

export function NotificationsPopover({
  onSettingsNavigate,
  render,
}: {
  onSettingsNavigate: () => void;
  render: React.ComponentProps<typeof PopoverTrigger>["render"];
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger render={render} />
      <PopoverContent
        align="end"
        className="w-80 max-w-[calc(100vw-2rem)] overflow-hidden"
        padding="none"
        side="right"
      >
        <NotificationsPanel
          onNavigate={() => {
            setIsOpen(false);
            onSettingsNavigate();
          }}
        />
        <PushNotificationPrompt />
      </PopoverContent>
    </Popover>
  );
}
