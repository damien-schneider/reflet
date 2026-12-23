"use client";

import { FrameContent } from "@/features/dashboard/components/frame/frame-content";
import { PageBoundary } from "@/features/dashboard/components/frame/frame-errors";
import { PageLoading } from "@/features/dashboard/components/frame/frame-loading";
import { FrameOverlays } from "@/features/dashboard/components/frame/frame-overlays";
import { FrameTitle } from "@/features/dashboard/components/frame/frame-title";
import { Navigation } from "@/features/dashboard/components/frame/navigation";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { PhoneBar } from "@/features/dashboard/components/phone/phone-bar";
import { useDashboardNavigation } from "@/features/dashboard/hooks/use-dashboard-navigation";
import { useFocusFollowsPage } from "@/features/dashboard/hooks/use-focus-follows-page";
import { WorkspacesHome } from "@/features/organizations/components/home/workspaces-home";
import { pageTitle } from "@/lib/page-title";

type FrameNavigation = ReturnType<typeof useDashboardNavigation>;

/** /dashboard itself: on the way to a workspace, or the place to choose one. */
function DashboardHome({ navigation }: { navigation: FrameNavigation }) {
  const { isLoading, redirectTo } = navigation;
  return isLoading || redirectTo ? <PageLoading /> : <WorkspacesHome />;
}

/** What this person gets to see at this address, and what the tab calls it. */
function FramePage({
  children,
  navigation,
}: {
  children: React.ReactNode;
  navigation: FrameNavigation;
}) {
  const { activeOrganization, isPersonal, orgNotAccessible, orgSlug } =
    navigation;
  if (orgNotAccessible) {
    return (
      <>
        <title>{pageTitle("Workspace not found")}</title>
        <OrgNotFound />
      </>
    );
  }
  return (
    <>
      <FrameTitle
        hasPage
        pathname={navigation.pathname}
        workspace={orgSlug ? activeOrganization?.name : undefined}
      />
      {isPersonal || orgSlug ? (
        children
      ) : (
        <DashboardHome navigation={navigation} />
      )}
    </>
  );
}

/** The rail, the page, and on a phone the bar at the bottom. */
export function DashboardFrame({ children }: { children: React.ReactNode }) {
  const navigation = useDashboardNavigation();
  const { activeOrganization: org, isLoading, pathname, sections } = navigation;
  const pageRef = useFocusFollowsPage(pathname);
  const places = { org, pathname, sections };

  return (
    <>
      <Navigation isLoading={isLoading} {...places} />
      <FrameContent ref={pageRef}>
        <PageBoundary>
          <FramePage navigation={navigation}>{children}</FramePage>
        </PageBoundary>
      </FrameContent>
      <PhoneBar {...places} />
      <FrameOverlays org={org} sections={sections} />
    </>
  );
}
