"use client";

import { DropdownMenuItem } from "@ctrl-ui/react/ui/dropdown-menu";
import { Crown, Eye, Globe, UserPlus } from "@phosphor-icons/react";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { MenuLink } from "@/features/dashboard/components/menus/menu-link";
import { usePublishPortal } from "@/features/dashboard/hooks/use-public-page";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";

function PublicPageItem({ org }: { org: MemberOrganization }) {
  const { isPending, publish } = usePublishPortal();
  if (org.isPublic) {
    return (
      <MenuLink
        href={`/${org.slug}`}
        icon={<Globe aria-hidden="true" />}
        isNewTab
      >
        Open public page
      </MenuLink>
    );
  }
  return isWorkspaceAdmin(org.role) ? (
    <DropdownMenuItem disabled={isPending} onClick={() => publish(org)}>
      <Eye aria-hidden="true" />
      Make the page public
    </DropdownMenuItem>
  ) : null;
}

/** What you do with the workspace you are in. */
export function WorkspaceActions({ org }: { org: MemberOrganization }) {
  const isAdmin = isWorkspaceAdmin(org.role);
  const base = `/dashboard/${org.slug}/project`;

  return (
    <>
      <PublicPageItem org={org} />
      {isAdmin ? (
        <MenuLink
          href={`${base}/members`}
          icon={<UserPlus aria-hidden="true" />}
        >
          Invite a teammate
        </MenuLink>
      ) : null}
      {isAdmin && org.subscriptionTier === "free" ? (
        <MenuLink href={`${base}/billing`} icon={<Crown aria-hidden="true" />}>
          Upgrade to Pro
        </MenuLink>
      ) : null}
    </>
  );
}
