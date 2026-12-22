"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { RedirectType, redirect } from "next/navigation";
import { use } from "react";
import { canonicalOrgHref } from "@/features/organizations/lib/canonical-org-href";
import { usePreviewedOrg } from "@/features/portal-settings/hooks/use-previewed-org";
import { PublicOrgShell } from "@/features/public-org/components/public-org-shell";
import {
  PublicOrgNotFound,
  PublicOrgShellSkeleton,
} from "@/features/public-org/components/public-org-states";
import { useAuthGuard } from "@/hooks/use-auth-guard";

/**
 * A private organization is "not found" for anyone outside it, so a signed-out
 * member gets a way to sign in instead of a dead end.
 */
function OrgNotFound() {
  const { isAuthenticated, guard } = useAuthGuard({
    message: "Sign in to see this organization’s board",
  });

  return (
    <PublicOrgNotFound
      description={
        isAuthenticated
          ? "Check the link, or ask the team that shared it for the right address."
          : "Check the link. If the board is private, sign in with an account that belongs to it."
      }
      homeHref="/"
      homeLabel="Go to homepage"
      title="Organization not found"
    >
      {!isAuthenticated && (
        <Button
          onClick={() => guard(() => undefined)}
          tone="primary"
          variant="solid"
        >
          Sign in
        </Button>
      )}
    </PublicOrgNotFound>
  );
}

/**
 * Links made before a rename land on the same page under the new slug. Only
 * the browser reaches this: the organization loads after hydration.
 */
function redirectToCurrentSlug(requested: string, current: string) {
  const href = canonicalOrgHref(window.location, { current, requested });
  if (href) {
    redirect(href, RedirectType.replace);
  }
}

export default function PublicOrgLayoutClient({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = usePreviewedOrg(
    useQuery(api.organizations.queries.getBySlug, { slug: orgSlug })
  );

  if (org === null) {
    return <OrgNotFound />;
  }
  if (org === undefined) {
    return <PublicOrgShellSkeleton />;
  }
  // An old slug renders nothing of the board while it redirects.
  if (org.slug !== orgSlug) {
    redirectToCurrentSlug(orgSlug, org.slug);
    return <PublicOrgShellSkeleton />;
  }

  return (
    <PublicOrgShell basePath={`/${orgSlug}`} org={org} orgSlug={orgSlug}>
      {children}
    </PublicOrgShell>
  );
}
