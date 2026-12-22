import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, Minus } from "@phosphor-icons/react";
import Link from "next/link";
import { startPlanHref } from "@/components/marketing/site-links";
import {
  formatPrice,
  PRICING_PLANS,
  planPrice,
} from "@/features/homepage/components/pricing/pricing-plans";
import type {
  CompareCell,
  CompareGroup,
  CompareRow,
} from "@/features/marketing/pricing/compare/compare-data";

/** Every row leaves the same gutter, so the card reads as one sheet. */
const EDGE = "first:ps-5 last:pe-5 sm:first:ps-8 sm:last:pe-8";

function PlanHead({ isYearly }: { isYearly: boolean }) {
  return (
    <thead>
      <tr>
        <td className="bg-background sticky top-16 z-10 w-[46%] lg:top-19" />
        {PRICING_PLANS.map(({ action, name, tier }) => (
          <th
            className="bg-background sticky top-16 z-10 py-3 pe-3 text-start align-bottom lg:top-19"
            key={tier}
            scope="col"
          >
            <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:pe-5">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <Text size="heading-4" weight="semibold">
                  {name}
                </Text>
                <Text numeric size="label" tone="muted" weight="normal">
                  {formatPrice(planPrice(tier, isYearly).amount)}
                  {tier === "free" ? null : (
                    <span className="max-sm:sr-only"> a month</span>
                  )}
                </Text>
              </span>
              <span className="max-md:hidden">
                <ButtonLink
                  render={<Link href={startPlanHref(tier, isYearly)} />}
                  size="sm"
                  tone={tier === "pro" ? "primary" : undefined}
                  variant={tier === "pro" ? "solid" : "surface"}
                >
                  {action}
                </ButtonLink>
              </span>
            </span>
          </th>
        ))}
      </tr>
    </thead>
  );
}

function CellValue({ isPro, value }: { isPro: boolean; value: CompareCell }) {
  if (typeof value === "string") {
    return (
      <Text numeric weight={isPro ? "medium" : undefined}>
        {value}
      </Text>
    );
  }
  const Mark = value ? Check : Minus;
  return (
    <span className="flex h-6 items-center">
      <Mark
        aria-hidden
        className={cn(
          "size-4",
          value && isPro ? "text-brand-text" : "text-muted-foreground"
        )}
        weight={value ? "bold" : "regular"}
      />
      <span className="sr-only">{value ? "Included" : "Not included"}</span>
    </span>
  );
}

function PlanRow({ row }: { row: CompareRow }) {
  const cell = "py-3 pe-3 text-start align-top";
  return (
    <tr className="hover:bg-hover transition-colors duration-(--duration-fast) motion-reduce:transition-none">
      <th className={cn(cell, EDGE)} scope="row">
        <span className="flex max-w-md flex-col gap-0.5">
          <Text weight="medium">{row.label}</Text>
          {row.hint ? (
            <Text
              className="text-pretty"
              size="caption"
              tone="muted"
              weight="normal"
            >
              {row.hint}
            </Text>
          ) : null}
        </span>
      </th>
      {PRICING_PLANS.map(({ tier }) => (
        <td className={cn(cell, EDGE)} key={tier}>
          <CellValue isPro={tier === "pro"} value={row.plans[tier]} />
        </td>
      ))}
    </tr>
  );
}

function PlanGroup({ group }: { group: CompareGroup }) {
  return (
    <tbody>
      <tr>
        <th
          className={cn("pt-7 pb-1.5 text-start", EDGE)}
          colSpan={PRICING_PLANS.length + 1}
          scope="rowgroup"
        >
          <Text size="label" tone="success" weight="medium">
            {group.label}
          </Text>
        </th>
      </tr>
      {group.rows.map((row) => (
        <PlanRow key={row.label} row={row} />
      ))}
    </tbody>
  );
}

interface CompareTableProps {
  groups: readonly CompareGroup[];
  isYearly: boolean;
  labelledBy: string;
}

/** The plan names stay in view while the rows scroll under them. */
export function CompareTable({
  groups,
  isYearly,
  labelledBy,
}: CompareTableProps) {
  return (
    <div className="before:bg-card before:shadow-raised relative isolate before:absolute before:inset-x-0 before:top-16 before:bottom-0 before:-z-1 before:rounded-2xl">
      <table
        aria-labelledby={labelledBy}
        className="w-full table-fixed border-separate border-spacing-0 pb-6"
      >
        <PlanHead isYearly={isYearly} />
        {groups.map((group) => (
          <PlanGroup group={group} key={group.label} />
        ))}
      </table>
    </div>
  );
}
