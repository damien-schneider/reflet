"use client";

import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PRO_YEARLY_FREE_MONTHS } from "@reflet/backend/convex/billing/plan_limits";
import { useId } from "react";

interface YearlySwitchProps {
  isYearly: boolean;
  onChange: (isYearly: boolean) => void;
}

export function YearlySwitch({ isYearly, onChange }: YearlySwitchProps) {
  const id = useId();
  return (
    <label className="flex min-h-11 w-fit items-center gap-3" htmlFor={id}>
      <Switch checked={isYearly} id={id} onCheckedChange={onChange} />
      <Text weight="medium">Pay yearly</Text>
      <Text tone="success">{PRO_YEARLY_FREE_MONTHS} months free</Text>
    </label>
  );
}
