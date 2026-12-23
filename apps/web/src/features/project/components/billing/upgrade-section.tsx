"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  formatPrice,
  planPrice,
} from "@/features/homepage/components/pricing/pricing-plans";
import { YearlySwitch } from "@/features/homepage/components/pricing/yearly-switch";
import { StripeButton } from "@/features/project/components/billing/stripe-button";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";
import { useCheckoutOnArrival } from "@/features/project/hooks/use-checkout-on-arrival";
import { useStripeLinks } from "@/features/project/hooks/use-stripe-links";
import { readBillingAddress } from "@/features/project/lib/billing-address";

function Price({ isYearly }: { isYearly: boolean }) {
  const { amount, note } = planPrice("pro", isYearly);
  return (
    <div>
      <p className="flex items-baseline gap-2">
        <Text size="heading-1">{formatPrice(amount)}</Text>
        <Text tone="muted">a month for the workspace</Text>
      </p>
      <Text as="p" size="label" tone="muted">
        {note}
      </Text>
    </div>
  );
}

function Upgrade({ isYearly }: { isYearly: boolean }) {
  const { orgSlug } = useProjectContext();
  const { isOpening, upgrade } = useStripeLinks();
  useCheckoutOnArrival(orgSlug, upgrade);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <StripeButton
        isOpening={isOpening}
        onClick={() => upgrade(isYearly)}
        variant="solid"
      >
        Upgrade to Pro
      </StripeButton>
      <Text size="label" tone="muted">
        You pay on Stripe and come back here.
      </Text>
    </div>
  );
}

interface UpgradeSectionProps {
  /** Only the owner can pay. Everybody else reads the price. */
  canUpgrade: boolean;
}

/** The price of Pro and the way to pay it, on the period picked on the site. */
export function UpgradeSection({ canUpgrade }: UpgradeSectionProps) {
  const address = useSearchParams();
  const [isYearly, setIsYearly] = useState(
    () => readBillingAddress(address).isYearly
  );
  return (
    <SettingsSection
      description="For teams that ship often, under their own brand."
      layout="beside"
      title="Reflet Pro"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <Price isYearly={isYearly} />
          <YearlySwitch isYearly={isYearly} onChange={setIsYearly} />
        </div>
        {canUpgrade ? (
          <Upgrade isYearly={isYearly} />
        ) : (
          <Text as="p" tone="muted">
            Only the owner can change the plan.
          </Text>
        )}
      </div>
    </SettingsSection>
  );
}
