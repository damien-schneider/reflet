"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { Notice } from "@/components/state/notice";
import { ProSection } from "@/features/project/components/billing/pro-section";
import { UsageSection } from "@/features/project/components/billing/usage-section";
import { useProjectContext } from "@/features/project/components/project-context";
import {
  SettingsPage,
  SettingsSection,
} from "@/features/project/components/settings-page";
import {
  CHECKOUT_PARAM,
  useStripeLinks,
} from "@/features/project/hooks/use-stripe-links";
import type { BillingStatus } from "@/features/project/lib/billing-facts";
import {
  isPaymentFailing,
  planSummary,
} from "@/features/project/lib/billing-facts";

const TITLE = "Billing";

function ManageButton({ label }: { label: string }) {
  const { manage, opening } = useStripeLinks();
  return (
    <Button
      disabled={opening !== null}
      focusableWhenDisabled
      onClick={manage}
      variant="surface"
    >
      {opening ? <Spinner aria-hidden="true" size="xs" /> : null}
      {label}
    </Button>
  );
}

/** What stands between the payment and the plan, if anything does. */
function PaymentNotice({ status }: { status: BillingStatus }) {
  const searchParams = useSearchParams();
  const hasPaid = searchParams.get(CHECKOUT_PARAM) === "success";

  if (status.tier === "free" && hasPaid) {
    return (
      <Notice>
        Payment received. This page changes to Pro when Stripe confirms it,
        usually within a minute.
      </Notice>
    );
  }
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
  return null;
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
      <PaymentNotice status={status} />
      <UsageSection status={status} />
      {status.tier === "pro" ? (
        <SubscriptionSection status={status} />
      ) : (
        <ProSection canUpgrade={status.canManageBilling} />
      )}
    </SettingsPage>
  );
}
