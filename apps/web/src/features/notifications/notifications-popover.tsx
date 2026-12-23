"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { useState } from "react";
import { PanelBoundary } from "@/components/state/panel-boundary";
import { accountPageHref } from "@/features/account/lib/account-pages";
import { NotificationsPanel } from "@/features/notifications/notifications-panel";
import { PushNotificationPrompt } from "@/features/notifications/push-notification-prompt";

interface NotificationsPopoverProps {
  /** Called when something in the panel takes you to another page. */
  onLeave?: () => void;
  /** Where somebody chooses what to hear about. */
  settingsHref?: string;
  side: "bottom" | "right" | "top";
  /** The button that opens it. */
  trigger: React.ReactElement;
}

export function NotificationsPopover({
  onLeave,
  settingsHref = accountPageHref("notifications"),
  side,
  trigger,
}: NotificationsPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);

  const leave = () => {
    setIsOpen(false);
    onLeave?.();
  };

  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger render={trigger} />
      <PopoverContent
        align="end"
        aria-label="Notifications"
        className="w-96 max-w-[calc(100vw-1.5rem)] overflow-hidden"
        padding="none"
        side={side}
        sideOffset={8}
      >
        <PanelBoundary subject="Your notifications">
          <NotificationsPanel onLeave={leave} settingsHref={settingsHref} />
        </PanelBoundary>
        <PushNotificationPrompt />
      </PopoverContent>
    </Popover>
  );
}
