"use client";

import { SidebarMenu } from "@ctrl-ui/react/ui/sidebar";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { RailAccount } from "@/features/dashboard/components/rail/rail-account";
import { RailMark } from "@/features/dashboard/components/rail/rail-mark";
import { RailNotifications } from "@/features/dashboard/components/rail/rail-notifications";
import { RailSearch } from "@/features/dashboard/components/rail/rail-search";
import { RailSections } from "@/features/dashboard/components/rail/rail-sections";
import { RailSetup } from "@/features/dashboard/components/rail/rail-setup";
import { useSectionSignals } from "@/features/dashboard/hooks/use-section-signals";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { findActiveSection } from "@/features/dashboard/lib/navigation/sections";

interface RailProps {
  org: MemberOrganization | undefined;
  pathname: string;
  sections: readonly Section[];
}

/** 56px of icons: who you are looking at, what you hear, decide and tell. */
export function Rail({ org, pathname, sections }: RailProps) {
  const signals = useSectionSignals(org?._id);
  const activeId = findActiveSection(sections, pathname)?.id;
  const shared = { activeId, sections, signals };

  return (
    <div className="flex h-full w-full flex-col items-center gap-1.5 pt-3 pb-2">
      <div className="pb-2">
        <RailMark org={org} />
      </div>
      <nav
        aria-label="Sections"
        className="flex min-h-0 w-full flex-1 [scrollbar-width:none] flex-col items-center gap-7.5 overflow-y-auto overscroll-contain py-0.5"
      >
        <SidebarMenu>
          <RailSearch />
        </SidebarMenu>
        <RailSections group="hear" {...shared} />
        <RailSections group="decide" {...shared} />
        <RailSections group="tell" {...shared} />
      </nav>
      <nav
        aria-label="Workspace"
        className="flex flex-col items-center gap-1.5"
      >
        <SidebarMenu>
          <RailSetup org={org} pathname={pathname} />
          <RailNotifications />
        </SidebarMenu>
        <RailSections group="manage" {...shared} />
      </nav>
      <div className="-mt-1">
        <RailAccount />
      </div>
    </div>
  );
}
