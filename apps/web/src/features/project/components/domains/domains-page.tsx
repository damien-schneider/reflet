"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { Notice } from "@/components/state/notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { CustomDomain } from "@/features/project/components/domains/custom-domain";
import { PortalAddress } from "@/features/project/components/domains/portal-address";
import { useProjectContext } from "@/features/project/components/project-context";
import {
  SettingsPage,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { portalAddress } from "@/features/project/lib/root-domain";

function PrivateNotice() {
  const { orgSlug } = useProjectContext();
  return (
    <Notice
      action={
        <ButtonLink
          render={<Link href={`/dashboard/${orgSlug}/project/general`} />}
          variant="surface"
        >
          Change visibility
        </ButtonLink>
      }
      tone="limit"
    >
      This workspace is private, so visitors can’t open any of these addresses.
    </Notice>
  );
}

export function DomainsPage() {
  const { organizationId, orgSlug } = useProjectContext();
  const settings = useQuery(api.domains.queries.getDomainStatus, {
    organizationId,
  });
  const billing = useQuery(api.billing.queries.getStatus, { organizationId });
  const address = portalAddress(orgSlug);
  const isPublic = settings?.isPublic ?? false;
  // The DNS records are long: they take the whole width while they matter.
  const isSettingUp =
    settings?.customDomain !== undefined &&
    settings.customDomainStatus !== "active";

  return (
    <SettingsPage
      description="Where people open your board, roadmap and changelog."
      title={PAGE_NAMES["/project/domains"]}
    >
      {settings && !isPublic ? <PrivateNotice /> : null}
      <SettingsSection
        description="Always works. Change its last part in General."
        layout="beside"
        title="Reflet address"
      >
        <PortalAddress address={address} isLive={isPublic} />
      </SettingsSection>
      <SettingsSection
        description="Once it is live, the links in release and status emails use it too."
        layout={isSettingUp ? "stacked" : "beside"}
        title="Your own domain"
      >
        {settings && billing ? (
          <CustomDomain
            isPro={billing.tier === "pro"}
            portalAddress={address}
            settings={settings}
          />
        ) : (
          <Skeleton aria-busy="true" className="h-16 w-full" />
        )}
      </SettingsSection>
    </SettingsPage>
  );
}
