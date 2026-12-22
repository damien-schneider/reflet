"use client";

import { Heading, Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { GithubMark } from "@/components/brand/github-mark";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { GITHUB_URL } from "@/components/marketing/site-links";
import { PlanCard } from "@/features/homepage/components/pricing/plan-card";
import { PRICING_PLANS } from "@/features/homepage/components/pricing/pricing-plans";
import { YearlySwitch } from "@/features/homepage/components/pricing/yearly-switch";
import { SectionHeading } from "@/features/homepage/components/section-heading";

const TITLE_ID = "pricing-title";

export function HostItYourself() {
  return (
    <div className="flex flex-col gap-3 md:max-xl:col-span-2 xl:pt-9">
      <span className="flex items-center gap-2.5">
        <GithubMark className="size-5" />
        <Heading level={3} size="heading-4">
          Host it yourself
        </Heading>
      </span>
      <Text as="p" className="max-w-md" tone="muted">
        The source is on GitHub, under a source-available license. Read the
        code, send a fix, or run it on your own servers with your own keys.
      </Text>
      <Text weight="medium">
        <TextLink href={GITHUB_URL} rel="noopener" target="_blank">
          View on GitHub
        </TextLink>
      </Text>
    </div>
  );
}

export function PricingSection() {
  const [isYearly, setIsYearly] = useState(true);
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="scroll-mt-16 py-24 lg:py-32"
      data-testid="marketing-pricing"
      id="pricing"
    >
      <MarketingContainer className="flex flex-col gap-14 lg:gap-18">
        <SectionHeading
          className="xl:grid-cols-[minmax(max-content,1fr)_minmax(0,30rem)]"
          id={TITLE_ID}
          lede="Start for free. Upgrade when your team needs more room or your own branding."
          title={["Great products.", "Down-to-earth pricing."]}
        >
          <YearlySwitch isYearly={isYearly} onChange={setIsYearly} />
        </SectionHeading>
        <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-[27.5rem_27.5rem_minmax(0,1fr)] xl:gap-x-6">
          {PRICING_PLANS.map((plan) => (
            <PlanCard isYearly={isYearly} key={plan.tier} plan={plan} />
          ))}
          <HostItYourself />
        </div>
      </MarketingContainer>
    </section>
  );
}
