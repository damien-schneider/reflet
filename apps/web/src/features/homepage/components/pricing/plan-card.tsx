"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import NumberFlow from "@number-flow/react";
import { Check } from "@phosphor-icons/react";
import Link from "next/link";
import { startPlanHref } from "@/components/marketing/site-links";
import type { PricingPlan } from "@/features/homepage/components/pricing/pricing-plans";
import {
  formatPrice,
  planPrice,
  priceFormat,
} from "@/features/homepage/components/pricing/pricing-plans";

interface PlanCardProps {
  isYearly: boolean;
  plan: PricingPlan;
}

export function PlanCard({ isYearly, plan }: PlanCardProps) {
  const { action, description, features, lead, name, tier } = plan;
  const { amount, note } = planPrice(tier, isYearly);
  const isPro = tier === "pro";
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col gap-7 rounded-2xl p-6 sm:p-9",
        isPro
          ? // On a dark page it stands one step above the other card.
            "dark bg-background text-foreground dark:bg-card"
          : "bg-card shadow-raised"
      )}
      data-scale="marketing"
      data-skin="refined"
      data-surface={isPro ? "ink" : undefined}
    >
      <div className="flex flex-col gap-1.5">
        <Heading level={3} size="heading-4">
          {name}
        </Heading>
        <Text size="label" tone="muted">
          {description}
        </Text>
      </div>
      <div className="text-title flex flex-col gap-2">
        <span
          className="flex flex-wrap items-baseline gap-x-2"
          data-testid={`${tier}-price`}
        >
          <span className="sr-only">{formatPrice(amount)}</span>
          <Text
            aria-hidden="true"
            as="span"
            className="-my-[0.08em] -ml-[0.03em] [--number-flow-mask-height:0.1em] [--text-display--letter-spacing:-0.045em] [--text-display--line-height:1] [--text-display:clamp(4rem,3rem+3.6vw,6rem)] md:max-lg:[--text-display:3.75rem]"
            size="display"
            weight="semibold"
          >
            <NumberFlow
              format={priceFormat(amount)}
              locales="en"
              value={amount}
            />
          </Text>
          {isPro ? <Text tone="muted">a month</Text> : null}
        </span>
        <Text size="label" tone="muted">
          {note}
        </Text>
      </div>
      <ButtonLink
        className="w-full"
        render={<Link href={startPlanHref(tier, isYearly)} />}
        size="lg"
        tone={isPro ? "primary" : undefined}
        variant={isPro ? "solid" : "surface"}
      >
        {action}
      </ButtonLink>
      <div className="flex flex-col gap-3">
        {lead ? (
          <Text size="label" tone="muted">
            {lead}
          </Text>
        ) : null}
        <ul className="flex flex-col gap-2.5">
          {features.map((feature) => (
            <li className="flex items-start gap-2.5" key={feature}>
              <Check
                aria-hidden
                className="text-muted-foreground mt-1 shrink-0"
                size={14}
              />
              <Text>{feature}</Text>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
