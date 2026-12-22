"use client";

import { FrameContent } from "@/features/dashboard/components/frame/frame-content";
import { PageBoundary } from "@/features/dashboard/components/frame/frame-errors";
import { PageLoading } from "@/features/dashboard/components/frame/frame-loading";
import { FrameOverlays } from "@/features/dashboard/components/frame/frame-overlays";
import { Navigation } from "@/features/dashboard/components/frame/navigation";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { PhoneBar } from "@/features/dashboard/components/phone/phone-bar";
import { useDashboardNavigation } from "@/features/dashboard/hooks/use-dashboard-navigation";
import { WorkspacesHome } from "@/features/organizations/components/home/workspaces-home";

type FrameNavigation = ReturnType<typeof useDashboardNavigation>;

/** What this person gets to see at this address. */
function FramePage({
  children,
  navigation,
}: {
  children: React.ReactNode;
  navigation: FrameNavigation;
}) {
  const { isLoading, isPersonal, orgNotAccessible, orgSlug, redirectTo } =
    navigation;
  if (isPersonal) {
    return children;
  }
  if (orgSlug) {
    return orgNotAccessible ? <OrgNotFound /> : children;
  }
  return isLoading || redirectTo ? <PageLoading /> : <WorkspacesHome />;
}

/** The rail, the page, and on a phone the bar at the bottom. */
export function DashboardFrame({ children }: { children: React.ReactNode }) {
  const navigation = useDashboardNavigation();
  const { activeOrganization: org, isLoading, pathname, sections } = navigation;
  const places = { org, pathname, sections };

  return (
    <>
      <Navigation isLoading={isLoading} {...places} />
      <FrameContent>
        <PageBoundary>
          <FramePage navigation={navigation}>{children}</FramePage>
        </PageBoundary>
      </FrameContent>
      <PhoneBar {...places} />
      <FrameOverlays org={org} sections={sections} />
    </>
  );
}
