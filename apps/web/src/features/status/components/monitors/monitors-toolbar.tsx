"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Plus } from "@phosphor-icons/react";
import { TextMenu } from "@/components/list/text-menu";
import type { UptimeWindow } from "@/components/status/uptime/uptime-days";
import { UPTIME_WINDOWS } from "@/components/status/uptime/uptime-days";

interface MonitorsToolbarProps {
  days: UptimeWindow;
  /** The longest window this screen has room for. */
  longest: UptimeWindow;
  onAdd?: () => void;
  onDaysChange: (days: UptimeWindow) => void;
}

/** How far back the strips go, and the way to add one more. */
export function MonitorsToolbar({
  days,
  longest,
  onAdd,
  onDaysChange,
}: MonitorsToolbarProps) {
  const options = UPTIME_WINDOWS.filter((option) => option <= longest);
  return (
    <>
      <TextMenu
        className="max-sm:-ms-2"
        label="Show"
        onValueChange={(value) => {
          const next = options.find((option) => String(option) === value);
          if (next) {
            onDaysChange(next);
          }
        }}
        options={options.map((option) => ({
          label: `Last ${option} days`,
          value: String(option),
        }))}
        value={String(days)}
      />
      {onAdd ? (
        <Button onClick={onAdd} size="xs" variant="surface">
          <Plus aria-hidden="true" />
          Add monitor
        </Button>
      ) : null}
    </>
  );
}
