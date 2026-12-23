"use client";

import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@ctrl-ui/react/ui/meter";
import { Text } from "@ctrl-ui/react/ui/typography";
import { SettingsSection } from "@/features/project/components/settings-page";
import type {
  BillingStatus,
  UsageLevel,
} from "@/features/project/lib/billing-facts";
import { usageLevel } from "@/features/project/lib/billing-facts";

const COUNT = new Intl.NumberFormat("en");

const LEVEL_CLASS: Record<UsageLevel, string | undefined> = {
  full: "[--cui-range-indicator-background:var(--destructive)]",
  near: "[--cui-range-indicator-background:var(--warning)]",
  ok: undefined,
};

interface UsageMeterProps {
  label: string;
  limit: number;
  /** What happens at the limit. Said before anybody runs into it. */
  note: string;
  used: number;
}

function UsageMeter({ label, limit, note, used }: UsageMeterProps) {
  if (!Number.isFinite(limit)) {
    return (
      <div className="flex items-baseline justify-between gap-4">
        <Text size="label" weight="medium">
          {label}
        </Text>
        <Text size="label" tone="muted">
          {COUNT.format(used)}, no limit
        </Text>
      </div>
    );
  }
  const value = `${COUNT.format(used)} of ${COUNT.format(limit)}`;
  return (
    <div className="flex flex-col gap-2">
      <Meter
        className="w-full"
        getAriaValueText={() => value}
        max={limit}
        value={Math.min(used, limit)}
      >
        <div className="flex items-baseline justify-between gap-4">
          <MeterLabel>{label}</MeterLabel>
          <MeterValue>{() => value}</MeterValue>
        </div>
        <MeterTrack className="[--cui-range-track-size:0.375rem]">
          <MeterIndicator className={LEVEL_CLASS[usageLevel(used, limit)]} />
        </MeterTrack>
      </Meter>
      <Text as="p" className="text-pretty" size="label" tone="muted">
        {note}
      </Text>
    </div>
  );
}

export function UsageSection({ status }: { status: BillingStatus }) {
  const { limits, usage } = status;
  return (
    <SettingsSection layout="beside" title="What you use">
      <div className="flex flex-col gap-8">
        <UsageMeter
          label="People in the workspace"
          limit={limits.maxMembers}
          note="An open invite takes a seat too."
          used={usage.members}
        />
        <UsageMeter
          label="Requests"
          limit={limits.maxFeedback}
          note="Spam, merged requests, the trash and what waits for your review don’t count. At the limit, no new request comes in, from the portal, your app or your team."
          used={usage.feedback}
        />
      </div>
    </SettingsSection>
  );
}
