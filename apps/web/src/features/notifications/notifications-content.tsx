import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { NotificationListItem } from "@reflet/backend/convex/notifications/queries";
import { useId } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { VIEWPORT_STOP } from "@/components/page/pane/viewport-stop";
import { EmptyState } from "@/components/state/empty-state";
import { NotificationItem } from "@/features/notifications/notification-item";

interface NotificationsContentProps {
  /** Says on each row which workspace it is about. */
  hasWorkspaces: boolean;
  notifications: readonly NotificationListItem[] | undefined;
  onOpen: (notification: NotificationListItem) => void;
}

function NotificationGroup({
  hasWorkspaces,
  label,
  notifications,
  onOpen,
}: Omit<NotificationsContentProps, "notifications"> & {
  label: string;
  notifications: readonly NotificationListItem[];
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
            hasWorkspace={hasWorkspaces}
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
  hasWorkspaces,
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
        description="Requests, comments and messages show up here."
        icon={<ProductIcon name="notifications" />}
        title="No notifications yet"
      />
    );
  }
  return (
    <ScrollArea
      className="max-h-[min(26rem,55vh)] min-h-0"
      contentClassName="flex flex-col gap-1 p-1.5"
      lockAxis="x"
      viewportProps={VIEWPORT_STOP}
    >
      <NotificationGroup
        hasWorkspaces={hasWorkspaces}
        label="New"
        notifications={notifications.filter(({ isRead }) => !isRead)}
        onOpen={onOpen}
      />
      <NotificationGroup
        hasWorkspaces={hasWorkspaces}
        label="Earlier"
        notifications={notifications.filter(({ isRead }) => isRead)}
        onOpen={onOpen}
      />
    </ScrollArea>
  );
}
