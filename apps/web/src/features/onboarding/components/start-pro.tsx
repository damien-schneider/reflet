"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { RedirectType, redirect } from "next/navigation";
import { PageLoading } from "@/features/dashboard/components/frame/frame-loading";
import { WorkspacesWelcome } from "@/features/organizations/components/home/workspaces-welcome";
import { useActiveOrganization } from "@/features/organizations/hooks/use-active-organization";
import { billingPage } from "@/features/project/lib/billing-address";

const LEDE =
  "Name your product first. The payment is next, and Pro covers everybody you invite.";

/** Brings somebody who picked Pro on the site to where it is paid. */
export function StartPro({ isYearly }: { isYearly: boolean }) {
  const { activeOrganization, organizations } =
    useActiveOrganization(undefined);
  const invitations =
    useQuery(api.organizations.invitations.listMyPendingInvitations) ?? [];
  const checkoutPage = billingPage({ checkout: "start", isYearly });

  if (!organizations) {
    return <PageLoading />;
  }

  const workspace =
    activeOrganization ??
    organizations.find(({ role }) => role === "owner") ??
    organizations[0];
  if (workspace) {
    // With several, they see first which one they are about to pay for.
    const page =
      organizations.length === 1 ? checkoutPage : billingPage({ isYearly });
    redirect(`/dashboard/${workspace.slug}/${page}`, RedirectType.replace);
  }

  return (
    <WorkspacesWelcome
      invitations={invitations}
      lede={LEDE}
      nextPage={checkoutPage}
    />
  );
}
