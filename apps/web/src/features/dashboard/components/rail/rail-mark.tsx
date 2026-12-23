"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { SidebarMenuButton } from "@ctrl-ui/react/ui/sidebar";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { RefletMark } from "@/components/brand/reflet-mark";
import { WorkspaceMenu } from "@/features/dashboard/components/menus/workspace-menu";
import { RailTip } from "@/features/dashboard/components/rail/tile/rail-tip";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";

const MARK_CLASS =
  "transition-transform duration-200 group-active/menu-item:scale-95 motion-reduce:transition-none";

/** The mark of the workspace, or ours outside of one. Opens the menu of them. */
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
          {org ? (
            <OrgAvatar className={MARK_CLASS} org={org} size="md" />
          ) : (
            <RefletMark className={cn("size-8", MARK_CLASS)} />
          )}
        </SidebarMenuButton>
      }
    />
  );
}
