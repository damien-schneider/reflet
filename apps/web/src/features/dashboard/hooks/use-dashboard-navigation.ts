import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  RedirectType,
  redirect,
  useParams,
  usePathname,
} from "next/navigation";
import {
  isPersonalPage,
  workspaceSections,
} from "@/features/dashboard/lib/navigation/sections";
import type { DashboardNavigationState } from "@/features/dashboard/lib/routing/dashboard-navigation";
import {
  computeDashboardNavigation,
  renamedOrgPath,
} from "@/features/dashboard/lib/routing/dashboard-navigation";
import { useActiveOrganization } from "@/features/organizations/hooks/use-active-organization";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { chosenAddress } from "@/lib/departure";

interface Move
  extends Pick<DashboardNavigationState, "org" | "orgSlug" | "pathname"> {
  redirectTo: string;
}

/**
 * An old link keeps its search. Somebody who chose another page a moment ago
 * still gets that one. Only the browser gets here: the server knows no workspace.
 */
const moveOn = ({ pathname, redirectTo, ...workspace }: Move): void => {
  const next = chosenAddress();
  const isHere = next.pathname === pathname;
  const place = isHere
    ? redirectTo
    : renamedOrgPath({ ...workspace, pathname: next.pathname });
  if (place) {
    redirect(
      `${place}${next.search}`,
      isHere ? RedirectType.replace : RedirectType.push
    );
  }
};

/** Where the dashboard is, and what this person may open from there. */
export const useDashboardNavigation = () => {
  const { orgSlug } = useParams<{ orgSlug?: string }>();
  const pathname = usePathname() ?? "";
  const { activeOrganization, organizations } = useActiveOrganization(orgSlug);
  const org = useQuery(
    api.organizations.queries.getBySlug,
    orgSlug ? { slug: orgSlug } : "skip"
  );
  const isPersonal = isPersonalPage(pathname);
  const { hasOrganizations, orgNotAccessible, redirectTo } =
    computeDashboardNavigation({
      activeOrg: activeOrganization,
      org,
      organizations,
      orgSlug,
      pathname,
    });

  if (redirectTo && !isPersonal) {
    moveOn({ org, orgSlug, pathname, redirectTo });
  }

  return {
    activeOrganization,
    hasOrganizations,
    isLoading: organizations === undefined,
    isPersonal,
    orgNotAccessible,
    orgSlug,
    pathname,
    redirectTo,
    sections: activeOrganization
      ? workspaceSections({
          isAdmin: isWorkspaceAdmin(activeOrganization.role),
          slug: activeOrganization.slug,
        })
      : [],
  };
};
