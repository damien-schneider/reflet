"use client";

import { Sidebar, useSidebar } from "@ctrl-ui/react/ui/sidebar";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { PhoneMenu } from "@/features/dashboard/components/phone/phone-menu";
import { Rail } from "@/features/dashboard/components/rail/rail";
import { RailSkeleton } from "@/features/dashboard/components/rail/rail-skeleton";
import type { Section } from "@/features/dashboard/lib/navigation/sections";

interface NavigationProps {
  isLoading?: boolean;
  org: MemberOrganization | undefined;
  pathname: string;
  sections: readonly Section[];
}

/** The rail of a wide screen. On a phone the same places, in a bottom sheet. */
export function Navigation({
  isLoading = false,
  org,
  pathname,
  sections,
}: NavigationProps) {
  const { isMobile } = useSidebar();
  const places = { org, pathname, sections };

  return (
    <Sidebar
      closeLabel="Close"
      collapsible="icon"
      label="Navigation"
      mobileVariant="drawer"
    >
      {isMobile ? <PhoneMenu {...places} /> : null}
      {!isMobile && isLoading ? <RailSkeleton /> : null}
      {isMobile || isLoading ? null : <Rail {...places} />}
    </Sidebar>
  );
}
