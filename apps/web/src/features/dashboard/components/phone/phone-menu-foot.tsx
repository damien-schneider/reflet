"use client";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@ctrl-ui/react/ui/sidebar";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretUpDown } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { ProductIcon } from "@/components/brand/product-icon";
import { RefletMark } from "@/components/brand/reflet-mark";
import { PersonAvatar } from "@/components/person/person-avatar";
import { AccountMenu } from "@/features/dashboard/components/menus/account-menu";
import { WorkspaceMenu } from "@/features/dashboard/components/menus/workspace-menu";
import { SignalDot } from "@/features/dashboard/components/signal/signal-dot";
import { useSignedInPerson } from "@/features/dashboard/hooks/use-signed-in-person";
import { cappedCount } from "@/features/dashboard/lib/navigation/waiting";
import { NotificationsPopover } from "@/features/notifications/notifications-popover";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";

const ROW_CLASS = "h-11 gap-3";

function NotificationsRow() {
  const unread = useQuery(api.notifications.queries.getUnreadCount) ?? 0;
  const { setOpenMobile } = useSidebar();
  return (
    <NotificationsPopover
      onLeave={() => setOpenMobile(false)}
      side="top"
      trigger={
        <SidebarMenuButton className={ROW_CLASS}>
          <ProductIcon className="size-5" name="notifications" />
          <span className="flex-1">Notifications</span>
          {unread > 0 ? (
            <Text
              as="span"
              className="flex items-center gap-1.5"
              size="label"
              tone="muted"
            >
              <SignalDot tone="waiting" />
              {cappedCount(unread)} unread
            </Text>
          ) : null}
        </SidebarMenuButton>
      }
    />
  );
}

/** You and the workspace: what the rail keeps at its two ends. */
export function PhoneMenuFoot({
  org,
}: {
  org: MemberOrganization | undefined;
}) {
  const person = useSignedInPerson();
  const name = person.name || person.email || "Your account";

  return (
    <SidebarGroup>
      <SidebarGroupLabel>You</SidebarGroupLabel>
      <SidebarMenu aria-label="You">
        <SidebarMenuItem>
          <NotificationsRow />
        </SidebarMenuItem>
        <SidebarMenuItem>
          <WorkspaceMenu
            org={org}
            side="top"
            trigger={
              <SidebarMenuButton
                aria-label={`Workspace: ${org?.name ?? "choose one"}`}
                className={ROW_CLASS}
              >
                {org ? (
                  <OrgAvatar org={org} size="sm" />
                ) : (
                  <RefletMark className="size-5" />
                )}
                <span className="flex-1">{org?.name ?? "Workspaces"}</span>
                <CaretUpDown aria-hidden="true" />
              </SidebarMenuButton>
            }
          />
        </SidebarMenuItem>
        <SidebarMenuItem>
          <AccountMenu
            person={person}
            side="top"
            trigger={
              <SidebarMenuButton
                aria-label={`Account: ${name}`}
                className={ROW_CLASS}
              >
                <PersonAvatar person={person} size={20} />
                <span className="flex-1">{name}</span>
                <CaretUpDown aria-hidden="true" />
              </SidebarMenuButton>
            }
          />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}
