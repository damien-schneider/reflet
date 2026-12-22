"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { RedirectType, redirect } from "next/navigation";
import { PageLoading } from "@/features/dashboard/components/frame/frame-loading";
import { WorkspacesWelcome } from "@/features/organizations/components/home/workspaces-welcome";
import { useActiveOrganization } from "@/features/organizations/hooks/use-active-organization";
import { PERIOD_PARAM } from "@/features/project/components/billing/pro-section";

const LEDE =
  "Name your product first. Pro is on the next page, and it covers everybody you invite.";

/** Brings somebody who picked Pro on the site to where it is paid. */
export function StartPro({ isYearly }: { isYearly: boolean }) {
  const { activeOrganization, organizations } =
    useActiveOrganization(undefined);
  const invitations =
    useQuery(api.organizations.invitations.listMyPendingInvitations) ?? [];
  const billingPage = `project/billing?${PERIOD_PARAM}=${isYearly ? "yearly" : "monthly"}`;

  if (!organizations) {
    return <PageLoading />;
  }

  const workspace =
    activeOrganization ??
    organizations.find(({ role }) => role === "owner") ??
    organizations[0];
  if (workspace) {
    redirect(
      `/dashboard/${workspace.slug}/${billingPage}`,
      RedirectType.replace
    );
  }

  return (
    <WorkspacesWelcome
      invitations={invitations}
      lede={LEDE}
      nextPage={billingPage}
    />
  );
}
