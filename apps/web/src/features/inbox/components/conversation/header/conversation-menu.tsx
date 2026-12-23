"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import {
  AtIcon,
  DotsThreeIcon,
  EnvelopeSimpleIcon,
  LinkBreakIcon,
  LinkSimpleIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import { ProductIcon } from "@/components/brand/product-icon";
import { useSingleKey } from "@/hooks/use-single-key";

export interface ConversationMenuActions {
  onChangeEmail?: () => void;
  onCopyLink: () => void;
  onLinkRequest: () => void;
  onMarkUnread: () => void;
  onOpenProfile: () => void;
  onUnlinkRequest?: () => void;
}

interface ConversationMenuProps extends ConversationMenuActions {
  hasEmail: boolean;
}

/** What people need once in a while. Everything else is on the page. */
export function ConversationMenu({
  hasEmail,
  onChangeEmail,
  onCopyLink,
  onLinkRequest,
  onMarkUnread,
  onOpenProfile,
  onUnlinkRequest,
}: ConversationMenuProps) {
  const unreadKey = useSingleKey("U");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="More for this conversation"
            iconOnly
            size="sm"
            variant="ghost"
          />
        }
      >
        <DotsThreeIcon aria-hidden="true" weight="bold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuItem onClick={onLinkRequest}>
          <ProductIcon name="feedback" />
          {onUnlinkRequest ? "Link another request" : "Link a request"}
        </DropdownMenuItem>
        {onUnlinkRequest ? (
          <DropdownMenuItem onClick={onUnlinkRequest}>
            <LinkBreakIcon aria-hidden="true" />
            Unlink the request
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onOpenProfile}>
          <UserCircleIcon aria-hidden="true" />
          Open profile
        </DropdownMenuItem>
        {onChangeEmail ? (
          <DropdownMenuItem onClick={onChangeEmail}>
            <AtIcon aria-hidden="true" />
            {hasEmail ? "Change their email" : "Add their email"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onMarkUnread}>
          <EnvelopeSimpleIcon aria-hidden="true" />
          Mark as unread
          <DropdownMenuShortcut>{unreadKey}</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onCopyLink}>
          <LinkSimpleIcon aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
