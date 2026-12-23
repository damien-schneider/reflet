"use client";

import {
  DropdownMenuItem,
  DropdownMenuShortcut,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { useSidebar } from "@ctrl-ui/react/ui/sidebar";
import {
  BookOpen,
  ChatTeardropText,
  Keyboard,
  Lifebuoy,
} from "@phosphor-icons/react";
import { useAtomValue, useSetAtom } from "jotai";
import { MenuLink } from "@/features/dashboard/components/menus/menu-link";
import { SignalDot } from "@/features/dashboard/components/signal/signal-dot";
import { useLeaveMenu } from "@/features/dashboard/hooks/use-leave-menu";
import { useRefletDesk } from "@/features/dashboard/hooks/use-reflet-desk";
import { cappedCount } from "@/features/dashboard/lib/navigation/waiting";
import { feedbackTriggerAtom } from "@/features/dashboard/store/feedback-trigger";
import { useSingleKey } from "@/hooks/use-single-key";
import {
  refletSupportOpenAtom,
  shortcutSheetOpenAtom,
} from "@/store/dashboard-atoms";

/** Help with Reflet itself, wherever you are in it. */
export function HelpItems() {
  const { desk, unread } = useRefletDesk();
  const feedbackTrigger = useAtomValue(feedbackTriggerAtom);
  const setSupportOpen = useSetAtom(refletSupportOpenAtom);
  const setShortcutsOpen = useSetAtom(shortcutSheetOpenAtom);
  const { isMobile } = useSidebar();
  const leaveMenu = useLeaveMenu();
  const sheetKey = useSingleKey("?");

  return (
    <>
      <MenuLink href="/docs" icon={<BookOpen aria-hidden="true" />} isNewTab>
        Docs
      </MenuLink>
      {isMobile ? null : (
        <DropdownMenuItem onClick={() => setShortcutsOpen(true)}>
          <Keyboard aria-hidden="true" />
          <span className="flex-1">Keyboard shortcuts</span>
          <DropdownMenuShortcut>{sheetKey}</DropdownMenuShortcut>
        </DropdownMenuItem>
      )}
      {desk ? (
        <DropdownMenuItem onClick={() => leaveMenu(() => setSupportOpen(true))}>
          <Lifebuoy aria-hidden="true" />
          <span className="flex-1">Contact {desk.name} support</span>
          {unread > 0 ? (
            <DropdownMenuShortcut className="flex items-center gap-1.5">
              <SignalDot tone="waiting" />
              {cappedCount(unread)}
              <span className="sr-only">unread</span>
            </DropdownMenuShortcut>
          ) : null}
        </DropdownMenuItem>
      ) : null}
      {feedbackTrigger ? (
        <DropdownMenuItem onClick={() => leaveMenu(feedbackTrigger.onClick)}>
          <ChatTeardropText aria-hidden="true" />
          Give feedback to Reflet
        </DropdownMenuItem>
      ) : null}
    </>
  );
}
