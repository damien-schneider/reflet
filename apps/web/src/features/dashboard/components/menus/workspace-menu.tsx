"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { useSidebar } from "@ctrl-ui/react/ui/sidebar";
import { Plus, SquaresFour } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { useSetAtom } from "jotai";
import { MenuLink } from "@/features/dashboard/components/menus/menu-link";
import { WorkspaceActions } from "@/features/dashboard/components/menus/workspace-actions";
import { WorkspaceList } from "@/features/dashboard/components/menus/workspace-list";
import { createWorkspaceOpenAtom } from "@/store/dashboard-atoms";

interface WorkspaceMenuProps {
  org: MemberOrganization | undefined;
  side: "right" | "top";
  /** The button that opens it. */
  trigger: React.ReactElement;
}

/** Where you are, what you do with it, and the other workspaces. */
export function WorkspaceMenu({ org, side, trigger }: WorkspaceMenuProps) {
  const workspaces = useQuery(api.organizations.queries.list);
  const setCreateOpen = useSetAtom(createWorkspaceOpenAtom);
  const { setOpenMobile } = useSidebar();

  const startCreating = () => {
    setOpenMobile(false);
    setCreateOpen(true);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent
        align="start"
        className="w-64 max-w-[calc(100vw-2rem)]"
        side={side}
        sideOffset={8}
      >
        {org ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">
                {org.name}
              </DropdownMenuLabel>
              <WorkspaceActions org={org} />
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        ) : null}
        {workspaces && workspaces.length > 0 ? (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            <WorkspaceList currentSlug={org?.slug} workspaces={workspaces} />
            <MenuLink
              href="/dashboard/workspaces"
              icon={<SquaresFour aria-hidden="true" />}
            >
              All workspaces
            </MenuLink>
          </DropdownMenuGroup>
        ) : null}
        <DropdownMenuItem onClick={startCreating}>
          <Plus aria-hidden="true" />
          Create a workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
