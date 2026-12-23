"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { Notice } from "@/components/state/notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { ProSection } from "@/features/project/components/billing/pro-section";
import { StripeButton } from "@/features/project/components/billing/stripe-button";
import { UpgradeSection } from "@/features/project/components/billing/upgrade-section";
import { UsageSection } from "@/features/project/components/billing/usage-section";
import { useProjectContext } from "@/features/project/components/project-context";
import {
  SettingsPage,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { useStripeLinks } from "@/features/project/hooks/use-stripe-links";
import { readBillingAddress } from "@/features/project/lib/billing-address";
import type { BillingStatus } from "@/features/project/lib/billing-facts";
import {
  isPaymentFailing,
  planSummary,
} from "@/features/project/lib/billing-facts";

const TITLE = PAGE_NAMES["/project/billing"];

function ManageButton({ label }: { label: string }) {
  const { isOpening, manage } = useStripeLinks();
  return (
    <StripeButton isOpening={isOpening} onClick={manage} variant="surface">
      {label}
    </StripeButton>
  );
}

/** What stands between the payment and the plan. */
function PaymentNotice({ status }: { status: BillingStatus }) {
  if (isPaymentFailing(status)) {
    return (
      <Notice
        action={
          status.canManageBilling ? (
            <ManageButton label="Fix it on Stripe" />
          ) : null
        }
        tone="error"
      >
        The last payment didn’t go through, so this workspace is on Free for
        now. Nothing was deleted.
      </Notice>
    );
  }
  return (
    <Notice>
      Payment received. This page changes to Pro when Stripe confirms it,
      usually within a minute.
    </Notice>
  );
}

function SubscriptionSection({ status }: { status: BillingStatus }) {
  return (
    <SettingsSection layout="beside" title="Subscription">
      {status.canManageBilling ? (
        <div className="flex flex-col items-start gap-3">
          <Text as="p" tone="muted">
            Change the card, download invoices or cancel on Stripe. After
            canceling you keep Pro until the end of the period you paid for.
          </Text>
          <ManageButton label="Manage on Stripe" />
        </div>
      ) : (
        <Text as="p" tone="muted">
          Only the owner can change the subscription.
        </Text>
      )}
    </SettingsSection>
  );
}

/** The price first, for people who came to pay. Then what they have now. */
function FreePlan({ status }: { status: BillingStatus }) {
  const { checkout } = readBillingAddress(useSearchParams());
  // Selling again here would make them pay twice.
  const hasPaymentUnderWay = checkout === "success" || isPaymentFailing(status);
  return (
    <>
      {hasPaymentUnderWay ? (
        <PaymentNotice status={status} />
      ) : (
        <UpgradeSection canUpgrade={status.canManageBilling} />
      )}
      <UsageSection status={status} />
      <ProSection />
    </>
  );
}

export function BillingPage() {
  const { organizationId } = useProjectContext();
  const status = useQuery(api.billing.queries.getStatus, { organizationId });

  if (!status) {
    return (
      <SettingsPage description={null} title={TITLE}>
        <div aria-busy="true" className="flex flex-col gap-12">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </SettingsPage>
    );
  }

  return (
    <SettingsPage description={planSummary(status)} title={TITLE}>
      {status.tier === "pro" ? (
        <>
          <UsageSection status={status} />
          <SubscriptionSection status={status} />
        </>
      ) : (
        <FreePlan status={status} />
      )}
    </SettingsPage>
  );
}
