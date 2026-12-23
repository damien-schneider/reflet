"use client";

import { SidebarMenuButton } from "@ctrl-ui/react/ui/sidebar";
import { useAtomValue } from "jotai";
import { PersonAvatar } from "@/components/person/person-avatar";
import { AccountMenu } from "@/features/dashboard/components/menus/account-menu";
import { RailTip } from "@/features/dashboard/components/rail/tile/rail-tip";
import { SignalMark } from "@/features/dashboard/components/signal/signal-mark";
import { useRefletDesk } from "@/features/dashboard/hooks/use-reflet-desk";
import { useSignedInPerson } from "@/features/dashboard/hooks/use-signed-in-person";
import { feedbackTriggerAtom } from "@/features/dashboard/store/feedback-trigger";

export function RailAccount() {
  const person = useSignedInPerson();
  const { desk, unread } = useRefletDesk();
  const feedbackTrigger = useAtomValue(feedbackTriggerAtom);
  const name = person.name || person.email || "Your account";
  const reply = desk && unread > 0 ? `${desk.name} support replied` : undefined;

  return (
    <AccountMenu
      person={person}
      side="right"
      trigger={
        <SidebarMenuButton
          aria-label={reply ? `Account: ${name}. ${reply}` : `Account: ${name}`}
          className="size-9 justify-center overflow-visible [--cui-sidebar-menu-button-padding-block:0px] [--cui-sidebar-menu-button-padding-inline:0px]"
          ref={feedbackTrigger?.ref}
          tooltip={<RailTip detail={reply} label={name} />}
        >
          <SignalMark tone={reply ? "waiting" : undefined}>
            <PersonAvatar person={person} size={28} />
          </SignalMark>
        </SidebarMenuButton>
      }
    />
  );
}
