"use client";

import type { ReactNode } from "react";
import type { SoloShellProps } from "@/features/portal/shell/solo-shell";
import { SoloShell } from "@/features/portal/shell/solo-shell";
import { useLinkedOrg } from "@/features/support/hooks/use-linked-org";

interface LinkedTeam {
  name: string;
  slug: string;
}

/** The sign of the team that wrote an email, for the page it leads to. */
export function useLinkShell(
  team: LinkedTeam | undefined
): Omit<SoloShellProps, "children"> {
  const org = useLinkedOrg(team?.slug);
  return {
    href: org ? `/${org.slug}` : undefined,
    look: org,
    org: org ?? team,
  };
}

/** Around a page that opens from an email. */
export function LinkShell({
  children,
  team,
}: {
  children: ReactNode;
  team?: LinkedTeam;
}) {
  return <SoloShell {...useLinkShell(team)}>{children}</SoloShell>;
}
