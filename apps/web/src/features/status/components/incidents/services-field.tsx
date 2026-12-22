"use client";

import { FieldLegend, FieldSet } from "@ctrl-ui/react/ui/field";
import { Toggle } from "@ctrl-ui/react/ui/toggle";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EyeSlash } from "@phosphor-icons/react";
import { useId } from "react";
import type { ServiceOption } from "@/features/status/lib/health/audience-words";
import { isTeamOnly } from "@/features/status/lib/health/audience-words";
import type { MonitorId } from "@/features/status/lib/health/health-types";

interface ServicesFieldProps {
  onChange: (selected: Set<MonitorId>) => void;
  selected: ReadonlySet<MonitorId>;
  services: readonly ServiceOption[];
}

export function ServicesField({
  onChange,
  selected,
  services,
}: ServicesFieldProps) {
  const hintId = useId();
  const toggle = (id: MonitorId) => {
    const next = new Set(selected);
    if (!next.delete(id)) {
      next.add(id);
    }
    onChange(next);
  };
  return (
    <FieldSet aria-describedby={hintId}>
      <FieldLegend>Affected services</FieldLegend>
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {services.map((service) => (
          <Toggle
            key={service._id}
            onPressedChange={() => toggle(service._id)}
            pressed={selected.has(service._id)}
            showCheck
            value={service._id}
            variant="surface"
          >
            <span className="max-w-48 truncate">{service.name}</span>
            {service.isPublic ? null : (
              <>
                <EyeSlash aria-hidden="true" />
                <span className="sr-only">(team only)</span>
              </>
            )}
          </Toggle>
        ))}
      </div>
      <Text as="p" id={hintId} size="caption" tone="muted">
        {isTeamOnly(services, selected)
          ? "None of these are on the public page, so only your team will see this."
          : "Pick none when everything is affected."}
      </Text>
    </FieldSet>
  );
}
