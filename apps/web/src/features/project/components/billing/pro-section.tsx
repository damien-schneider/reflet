"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  formatPrice,
  planPrice,
} from "@/features/homepage/components/pricing/pricing-plans";
import { YearlySwitch } from "@/features/homepage/components/pricing/yearly-switch";
import type { CompareCell } from "@/features/marketing/pricing/compare/compare-data";
import { COMPARE_DIFFERENCES } from "@/features/marketing/pricing/compare/compare-data";
import { SettingsSection } from "@/features/project/components/settings-page";
import { useStripeLinks } from "@/features/project/hooks/use-stripe-links";

/** The period picked on the pricing page: `?period=monthly`, else yearly. */
export const PERIOD_PARAM = "period";

const DIFFERENCES = COMPARE_DIFFERENCES.flatMap(({ rows }) => rows);

function ProValue({ free, pro }: { free: CompareCell; pro: CompareCell }) {
  if (typeof pro !== "string") {
    return (
      <Check
        aria-label="Included"
        className="text-success-text size-4"
        role="img"
        weight="bold"
      />
    );
  }
  return (
    <Text className="text-end">
      {pro} <Text tone="muted">instead of {free}</Text>
    </Text>
  );
}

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
  const { opening, upgrade } = useStripeLinks();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button
        disabled={opening !== null}
        focusableWhenDisabled
        onClick={() => upgrade(isYearly)}
        variant="solid"
      >
        {opening ? <Spinner aria-hidden="true" size="xs" /> : null}
        Upgrade to Pro
      </Button>
      <Text size="label" tone="muted">
        You pay on Stripe and come back here.
      </Text>
    </div>
  );
}

interface ProSectionProps {
  /** Only the owner can pay. Everybody else reads what Pro adds. */
  canUpgrade: boolean;
}

/** What Pro changes compared to what the workspace has now, and its price. */
export function ProSection({ canUpgrade }: ProSectionProps) {
  const searchParams = useSearchParams();
  const [isYearly, setIsYearly] = useState(
    searchParams.get(PERIOD_PARAM) !== "monthly"
  );
  return (
    <SettingsSection
      description="For teams that ship often, under their own brand."
      layout="beside"
      title="What Pro adds"
    >
      <div className="flex flex-col gap-8">
        <dl className="divide-line -mt-2 flex flex-col divide-y">
          {DIFFERENCES.map(({ label, plans }) => (
            <div
              className="flex min-h-10 items-center justify-between gap-6 py-2"
              key={label}
            >
              <dt>
                <Text>{label}</Text>
              </dt>
              <dd className="flex justify-end">
                <ProValue free={plans.free} pro={plans.pro} />
              </dd>
            </div>
          ))}
        </dl>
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
