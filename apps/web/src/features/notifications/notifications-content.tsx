import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { NotificationListItem } from "@reflet/backend/convex/notifications/queries";
import { useId } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { NotificationItem } from "@/features/notifications/notification-item";

interface NotificationsContentProps {
  notifications: readonly NotificationListItem[] | undefined;
  onOpen: (notification: NotificationListItem) => void;
}

function NotificationGroup({
  label,
  notifications,
  onOpen,
}: {
  label: string;
  notifications: readonly NotificationListItem[];
  onOpen: NotificationsContentProps["onOpen"];
}) {
  const labelId = useId();
  if (notifications.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby={labelId}>
      <div className="px-3 pt-2 pb-1">
        <Text as="p" id={labelId} size="caption" tone="muted" weight="medium">
          {label}
        </Text>
      </div>
      <ul>
        {notifications.map((notification) => (
          <NotificationItem
            key={notification._id}
            notification={notification}
            onOpen={onOpen}
          />
        ))}
      </ul>
    </section>
  );
}

export function NotificationsContent({
  notifications,
  onOpen,
}: NotificationsContentProps) {
  if (notifications === undefined) {
    return (
      <ListSkeleton
        className="p-1.5"
        label="Loading notifications"
        rows={3}
        shape="message"
      />
    );
  }
  if (notifications.length === 0) {
    return (
      <EmptyState
        className="py-10"
        description="Requests, comments and messages show up here."
        icon={<ProductIcon className="size-6" name="notifications" />}
        title="No notifications yet"
      />
    );
  }
  return (
    <ScrollArea
      className="max-h-[min(26rem,55vh)] min-h-0"
      contentClassName="flex flex-col gap-1 p-1.5"
      lockAxis="x"
    >
      <NotificationGroup
        label="New"
        notifications={notifications.filter(({ isRead }) => !isRead)}
        onOpen={onOpen}
      />
      <NotificationGroup
        label="Earlier"
        notifications={notifications.filter(({ isRead }) => isRead)}
        onOpen={onOpen}
      />
    </ScrollArea>
  );
}
