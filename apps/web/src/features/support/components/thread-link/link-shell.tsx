"use client";

import type { ReactNode } from "react";
import { SoloShell } from "@/features/portal/shell/solo-shell";
import { useLinkedOrg } from "@/features/support/hooks/use-linked-org";

interface LinkShellProps {
  children: ReactNode;
  team?: { name: string; slug: string };
}

/** Around a page that opens from an email, with the sign of who wrote it. */
export function LinkShell({ children, team }: LinkShellProps) {
  const org = useLinkedOrg(team?.slug);
  return (
    <SoloShell
      href={org ? `/${org.slug}` : undefined}
      look={org}
      org={org ?? team}
    >
      {children}
    </SoloShell>
  );
}
