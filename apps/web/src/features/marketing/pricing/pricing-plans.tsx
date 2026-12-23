"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { PLAN_PRICES } from "@reflet/backend/convex/billing/plan_limits";
import { useState } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { PlanCard } from "@/features/homepage/components/pricing/plan-card";
import {
  formatPrice,
  PRICING_PLANS,
} from "@/features/homepage/components/pricing/pricing-plans";
import { HostItYourself } from "@/features/homepage/components/pricing/pricing-section";
import { YearlySwitch } from "@/features/homepage/components/pricing/yearly-switch";
import { PageHead } from "@/features/marketing/page/page-head";
import { ComparePlans } from "@/features/marketing/pricing/compare/compare-plans";

const TITLE_ID = "plans-title";
const MONTHS_PER_YEAR = 12;
const PAID_MONTHLY = PLAN_PRICES.pro.monthly * MONTHS_PER_YEAR;
const SAVED = formatPrice(PAID_MONTHLY - PLAN_PRICES.pro.yearly);

function savingNote(isYearly: boolean) {
  return isYearly
    ? `Pro costs ${formatPrice(PLAN_PRICES.pro.yearly)} a year. You keep ${SAVED}.`
    : `Pro costs ${formatPrice(PAID_MONTHLY)} a year. Pay yearly and keep ${SAVED}.`;
}

/** The switch in the head changes every price below it. */
export function PricingPlans() {
  const [isYearly, setIsYearly] = useState(true);
  return (
    <>
      <PageHead
        aside={
          <div className="flex flex-col lg:items-end">
            <YearlySwitch isYearly={isYearly} onChange={setIsYearly} />
            <Text aria-live="polite" as="p" numeric size="label" tone="muted">
              {savingNote(isYearly)}
            </Text>
          </div>
        }
        kicker="Pricing"
        lead="Start for free. Upgrade when your team needs more room or your own branding. Every plan gets the widget, the SDK, the CLI and AI triage."
        title={["Great products.", "Down-to-earth pricing."]}
      />
      <section aria-labelledby={TITLE_ID} data-testid="marketing-pricing">
        <Heading className="sr-only" id={TITLE_ID} level={2}>
          Plans
        </Heading>
        <MarketingContainer className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-[27.5rem_27.5rem_minmax(0,1fr)]">
          {PRICING_PLANS.map((plan) => (
            <PlanCard isYearly={isYearly} key={plan.tier} plan={plan} />
          ))}
          <HostItYourself />
        </MarketingContainer>
      </section>
      <ComparePlans isYearly={isYearly} />
    </>
  );
}
