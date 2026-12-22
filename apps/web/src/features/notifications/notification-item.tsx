"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Chat,
  ChatsCircle,
  Envelope,
  Lightbulb,
  Package,
  ShieldWarning,
  TrendUp,
  UserPlus,
} from "@phosphor-icons/react";
import type { NotificationListItem } from "@reflet/backend/convex/notifications/queries";
import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";

type NotificationType = NotificationListItem["type"];

const notificationIcons: Record<
  NotificationType,
  React.ComponentType<{ className?: string }>
> = {
  feedback_shipped: Package,
  incident_detected: ShieldWarning,
  incident_resolved: ShieldWarning,
  invitation: UserPlus,
  new_comment: Chat,
  new_feedback: Lightbulb,
  new_support_message: Envelope,
  status_change: TrendUp,
  support_inbox_message: ChatsCircle,
  vote_milestone: TrendUp,
};

const notificationColors: Record<NotificationType, string> = {
  feedback_shipped: "text-success-text",
  incident_detected: "text-destructive-text",
  incident_resolved: "text-success-text",
  invitation: "text-brand-text",
  new_comment: "text-chart-1-text",
  new_feedback: "text-chart-2-text",
  new_support_message: "text-chart-4-text",
  status_change: "text-brand-text",
  support_inbox_message: "text-chart-4-text",
  vote_milestone: "text-warning-text",
};

interface NotificationItemProps {
  notification: NotificationListItem;
  /** Runs when the person opens the notification's link. */
  onOpen: (notification: NotificationListItem) => void;
}

export function NotificationItem({
  notification,
  onOpen,
}: NotificationItemProps) {
  const rowClassName = cn(
    "flex gap-3 rounded-(--radius-popup-item) p-3",
    !notification.isRead && "bg-accent/50"
  );

  if (notification.href) {
    return (
      <li>
        <Link
          className={cn(rowClassName, "hover:bg-accent")}
          href={notification.href}
          onNavigate={() => onOpen(notification)}
        >
          <NotificationContent notification={notification} />
        </Link>
      </li>
    );
  }

  return (
    <li className={rowClassName}>
      <NotificationContent notification={notification} />
    </li>
  );
}

function NotificationContent({
  notification,
}: {
  notification: NotificationListItem;
}) {
  const Icon = notificationIcons[notification.type];
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "bg-muted flex size-8 shrink-0 items-center justify-center rounded-full",
          notificationColors[notification.type]
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-tight font-medium text-pretty">
          {notification.isRead ? null : (
            <span className="sr-only">Unread: </span>
          )}
          {notification.title}
        </span>
        <span className="text-muted-foreground mt-0.5 line-clamp-2 text-xs text-pretty">
          {notification.message}
        </span>
        <time
          className="text-caption text-muted-foreground mt-1 block"
          dateTime={new Date(notification.createdAt).toISOString()}
          title={format(notification.createdAt, "PPp")}
        >
          {formatDistanceToNow(notification.createdAt, { addSuffix: true })}
        </time>
      </span>
      {notification.isRead ? null : (
        <span
          aria-hidden="true"
          className="bg-brand mt-1.5 size-2 shrink-0 rounded-full"
        />
      )}
    </>
  );
}
