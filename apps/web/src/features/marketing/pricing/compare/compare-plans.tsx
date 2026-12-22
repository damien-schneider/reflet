"use client";

import { Switch } from "@ctrl-ui/react/ui/switch";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { useId, useState } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import {
  COMPARE_DIFFERENCES,
  COMPARE_GROUPS,
} from "@/features/marketing/pricing/compare/compare-data";
import { CompareTable } from "@/features/marketing/pricing/compare/compare-table";

const TITLE_ID = "compare-title";

export function ComparePlans({ isYearly }: { isYearly: boolean }) {
  const [isShort, setIsShort] = useState(false);
  const switchId = useId();
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="scroll-mt-20 pt-20 pb-20 lg:pt-28 lg:pb-28"
      id="compare"
    >
      <MarketingContainer className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 sm:px-8">
          <Heading id={TITLE_ID} level={2} size="heading-2">
            Compare plans
          </Heading>
          <label
            className="flex min-h-11 items-center gap-3"
            htmlFor={switchId}
          >
            <Switch
              checked={isShort}
              id={switchId}
              onCheckedChange={setIsShort}
            />
            <Text size="label" weight="medium">
              Only what Pro adds
            </Text>
          </label>
        </div>
        <CompareTable
          groups={isShort ? COMPARE_DIFFERENCES : COMPARE_GROUPS}
          isYearly={isYearly}
          labelledBy={TITLE_ID}
        />
      </MarketingContainer>
    </section>
  );
}
