import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { NotificationListItem } from "@reflet/backend/convex/notifications/queries";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import { RelativeAge } from "@/components/list/relative-age";

/** The section it comes from, so the picture is the one of the rail. */
const SECTION_ICONS = {
  feedback_shipped: "changelog",
  incident_detected: "status",
  incident_resolved: "status",
  invitation: "customers",
  new_comment: "feedback",
  new_feedback: "feedback",
  new_support_message: "inbox",
  status_change: "roadmap",
  support_inbox_message: "inbox",
  vote_milestone: "feedback",
} as const satisfies Record<NotificationListItem["type"], ProductIconName>;

const ROW_CLASS =
  "flex gap-3 rounded-(--radius-popup-item) px-3 py-2.5 text-start";

interface NotificationItemProps {
  /** For somebody who hears from more than one workspace. */
  hasWorkspace: boolean;
  notification: NotificationListItem;
  /** Runs when the person opens the notification's link. */
  onOpen: (notification: NotificationListItem) => void;
}

export function NotificationItem({
  hasWorkspace,
  notification,
  onOpen,
}: NotificationItemProps) {
  // An invitation has the workspace in its title.
  const workspace =
    hasWorkspace && notification.kind === "notification"
      ? notification.organizationName
      : undefined;
  const content = (
    <NotificationContent notification={notification} workspace={workspace} />
  );
  return (
    <li>
      {notification.href ? (
        <Link
          className={cn(
            ROW_CLASS,
            "hover:bg-hover transition-colors duration-150 motion-reduce:transition-none"
          )}
          href={notification.href}
          onNavigate={() => onOpen(notification)}
        >
          {content}
        </Link>
      ) : (
        <div className={ROW_CLASS}>{content}</div>
      )}
    </li>
  );
}

function NotificationContent({
  notification: { createdAt, isRead, message, title, type },
  workspace,
}: Pick<NotificationItemProps, "notification"> & {
  workspace: string | undefined;
}) {
  return (
    <>
      <span className="text-muted-foreground relative mt-0.5 size-5 shrink-0">
        <ProductIcon name={SECTION_ICONS[type]} />
        {isRead ? null : (
          <span
            aria-hidden="true"
            className="bg-ochre absolute -end-0.5 -top-0.5 size-1.5 rounded-full"
          />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-3">
          <Text
            as="span"
            className="min-w-0 flex-1 text-pretty"
            tone="foreground"
            weight="medium"
          >
            {isRead ? null : <span className="sr-only">Unread: </span>}
            {title}
          </Text>
          <RelativeAge at={createdAt} />
        </span>
        <Text
          as="span"
          className="line-clamp-2 text-pretty"
          size="label"
          tone="muted"
        >
          {message}
        </Text>
        {workspace ? (
          <Text as="span" className="truncate" size="caption" tone="muted">
            {workspace}
          </Text>
        ) : null}
      </span>
    </>
  );
}
