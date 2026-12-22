"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { MenuLink } from "@/features/dashboard/components/menus/menu-link";
import { SignalDot } from "@/features/dashboard/components/signal/signal-dot";
import { formatCount } from "@/features/dashboard/lib/navigation/waiting";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";
import { sharedNames } from "@/features/organizations/lib/shared-names";

type Workspace = FunctionReturnType<
  typeof api.organizations.queries.list
>[number];

/** More than this and the page with all of them is quicker. */
const MAX_LISTED = 7;

/** The one you are in stays, whatever its place in a long list. */
export const listedWorkspaces = (
  workspaces: readonly Workspace[],
  currentSlug: string | undefined
): Workspace[] => {
  if (workspaces.length <= MAX_LISTED) {
    return [...workspaces];
  }
  const head = workspaces.slice(0, MAX_LISTED);
  const current = workspaces.find(({ slug }) => slug === currentSlug);
  return current && !head.includes(current)
    ? [...head.slice(0, -1), current]
    : head;
};

function WaitingCount({ waiting }: Pick<Workspace, "waiting">) {
  const count = waiting ? waiting.conversations + waiting.reviews : 0;
  return count > 0 ? (
    <span className="flex items-center gap-1.5">
      <SignalDot tone="waiting" />
      <span className="tabular-nums">{formatCount(count)}</span>
      <span className="sr-only">waiting</span>
    </span>
  ) : null;
}

export function WorkspaceList({
  currentSlug,
  workspaces,
}: {
  currentSlug: string | undefined;
  workspaces: readonly Workspace[];
}) {
  const shared = sharedNames(workspaces);
  return listedWorkspaces(workspaces, currentSlug).map((workspace) => {
    const isCurrent = workspace.slug === currentSlug;
    return (
      <MenuLink
        detail={
          isCurrent ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <WaitingCount waiting={workspace.waiting} />
          )
        }
        href={`/dashboard/${workspace.slug}`}
        icon={<OrgAvatar org={workspace} size="sm" />}
        isCurrent={isCurrent}
        key={workspace._id}
      >
        {workspace.name}
        {shared.has(workspace.name) ? (
          <Text as="span" size="label" tone="muted">
            {" "}
            {workspace.slug}
          </Text>
        ) : null}
      </MenuLink>
    );
  });
}
