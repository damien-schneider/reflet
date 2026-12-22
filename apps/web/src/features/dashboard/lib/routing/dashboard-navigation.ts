import { setupHref } from "@/features/onboarding/lib/setup-steps";

interface OrgFromList {
  /** "welcome" while the first question of a new workspace is open. */
  setup?: "checklist" | "welcome" | null;
  slug: string;
}

type OrgFromQuery = {
  role: string | null;
  slug: string;
} | null;

export interface DashboardNavigationState {
  activeOrg?: OrgFromList;
  org: OrgFromQuery | undefined;
  organizations: (OrgFromList | null)[] | undefined;
  orgSlug: string | undefined;
  pathname?: string;
}

export interface DashboardNavigationResult {
  hasOrganizations: boolean;
  orgNotAccessible: boolean;
  redirectTo: string | null;
}

/** A dashboard link made before a rename moves to the same page under the new slug. */
const renamedOrgPath = (state: DashboardNavigationState): string | null => {
  const { org, orgSlug, pathname } = state;
  if (!(org && orgSlug) || org.slug === orgSlug) {
    return null;
  }
  const prefix = `/dashboard/${orgSlug}`;
  const rest = pathname?.startsWith(prefix)
    ? pathname.slice(prefix.length)
    : "";
  return `/dashboard/${org.slug}${rest}`;
};

/** A new workspace opens where it is set up, any other on its requests. */
const landingPath = ({ setup, slug }: OrgFromList): string =>
  setup === "welcome" ? setupHref(slug) : `/dashboard/${slug}`;

export function computeDashboardNavigation(
  state: DashboardNavigationState
): DashboardNavigationResult {
  const { activeOrg, orgSlug, org, organizations } = state;

  const hasOrganizations = !!organizations && organizations.length > 0;

  const redirectTo =
    !orgSlug && activeOrg ? landingPath(activeOrg) : renamedOrgPath(state);

  const isOrgInUserList =
    organizations?.some((o) => o?.slug === orgSlug) ?? false;

  const orgNotAccessible = Boolean(
    orgSlug &&
      org !== undefined &&
      organizations !== undefined &&
      organizations.length > 0 &&
      (org === null || !org.role) &&
      !isOrgInUserList
  );

  return {
    hasOrganizations,
    orgNotAccessible,
    redirectTo,
  };
}
