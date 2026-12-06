"use client";

import {
  FieldDescription,
  FieldLegend,
  FieldSet,
} from "@ctrl-ui/react/ui/field";
import { Toggle } from "@ctrl-ui/react/ui/toggle";
import { EyeSlash } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { ReactNode } from "react";

export interface MonitorOption {
  _id: Id<"statusMonitors">;
  isPublic: boolean;
  name: string;
}

interface AffectedMonitorsFieldProps {
  /** Shown while no private-only selection needs explaining. */
  description?: ReactNode;
  monitors: MonitorOption[];
  onSelectedChange: (selected: Set<Id<"statusMonitors">>) => void;
  selected: Set<Id<"statusMonitors">>;
}

export function AffectedMonitorsField({
  description,
  monitors,
  onSelectedChange,
  selected,
}: AffectedMonitorsFieldProps) {
  const toggle = (id: Id<"statusMonitors">) => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onSelectedChange(next);
  };
  // The status page only shows notices that touch at least one public monitor.
  const isTeamOnly =
    selected.size > 0 &&
    !monitors.some((monitor) => monitor.isPublic && selected.has(monitor._id));

  return (
    <FieldSet>
      <FieldLegend>Affected services</FieldLegend>
      <div className="flex flex-wrap gap-1.5">
        {monitors.map((monitor) => (
          <Toggle
            key={monitor._id}
            onPressedChange={() => toggle(monitor._id)}
            pressed={selected.has(monitor._id)}
            size="xs"
            value={monitor._id}
          >
            {!monitor.isPublic && (
              <EyeSlash aria-hidden className="size-3.5 shrink-0" />
            )}
            <span className="max-w-48 truncate">{monitor.name}</span>
            {!monitor.isPublic && (
              <span className="sr-only">(not on status page)</span>
            )}
          </Toggle>
        ))}
      </div>
      {isTeamOnly ? (
        <FieldDescription>
          None of these services are on your status page, so only your team will
          see this.
        </FieldDescription>
      ) : (
        description && <FieldDescription>{description}</FieldDescription>
      )}
    </FieldSet>
  );
}
