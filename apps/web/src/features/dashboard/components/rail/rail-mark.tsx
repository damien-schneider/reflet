"use client";

import { SidebarMenuButton } from "@ctrl-ui/react/ui/sidebar";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { WorkspaceMenu } from "@/features/dashboard/components/menus/workspace-menu";
import { RailTip } from "@/features/dashboard/components/rail/tile/rail-tip";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";

/** The mark of the workspace at the top of the rail. Opens its menu. */
export function RailMark({ org }: { org: MemberOrganization | undefined }) {
  const name = org?.name ?? "Workspaces";
  return (
    <WorkspaceMenu
      org={org}
      side="right"
      trigger={
        <SidebarMenuButton
          aria-label={org ? `Workspace: ${name}` : name}
          className="size-9 justify-center [--cui-sidebar-menu-button-hover-background:transparent] [--cui-sidebar-menu-button-padding-block:0px] [--cui-sidebar-menu-button-padding-inline:0px]"
          tooltip={
            <RailTip detail={org ? "Workspace" : undefined} label={name} />
          }
        >
          <OrgAvatar
            className="transition-transform duration-200 group-active/menu-item:scale-95 motion-reduce:transition-none"
            org={org ?? { name: "R" }}
            size="md"
          />
        </SidebarMenuButton>
      }
    />
  );
}
