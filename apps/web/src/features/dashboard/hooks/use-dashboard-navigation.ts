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
import { computeDashboardNavigation } from "@/features/dashboard/lib/routing/dashboard-navigation";
import { useActiveOrganization } from "@/features/organizations/hooks/use-active-organization";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";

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
    redirect(redirectTo, RedirectType.replace);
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
