"use client";

import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { SearchDialog } from "@/features/command-palette/components/search-dialog";
import { RefletFeedback } from "@/features/dashboard/components/reflet-help/reflet-feedback";
import { RefletSupport } from "@/features/dashboard/components/reflet-help/reflet-support";
import { ShortcutSheet } from "@/features/dashboard/components/shortcuts/shortcut-sheet";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { CreateWorkspaceDialog } from "@/features/organizations/components/create/create-workspace-dialog";

interface FrameOverlaysProps {
  org: MemberOrganization | undefined;
  sections: readonly Section[];
}

/** What opens over any page, and stays mounted while you move between them. */
export function FrameOverlays({ org, sections }: FrameOverlaysProps) {
  return (
    <>
      <SearchDialog org={org} sections={sections} />
      <ShortcutSheet sections={sections} />
      <CreateWorkspaceDialog />
      <RefletSupport />
      <RefletFeedback />
    </>
  );
}
