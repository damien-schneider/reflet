"use client";

import { FieldLegend, FieldSet } from "@ctrl-ui/react/ui/field";
import { Toggle } from "@ctrl-ui/react/ui/toggle";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, EyeSlash, Plus } from "@phosphor-icons/react";
import { useId } from "react";
import type { ServiceOption } from "@/features/status/lib/health/audience-words";
import {
  existingServices,
  isTeamOnly,
} from "@/features/status/lib/health/audience-words";
import type { MonitorId } from "@/features/status/lib/health/health-types";

interface ServicesFieldProps {
  /** Nothing is picked only because what was picked is deleted. */
  isPickGone: boolean;
  onChange: (selected: MonitorId[]) => void;
  selected: readonly MonitorId[];
  services: readonly ServiceOption[];
}

const hintOf = ({
  isPickGone,
  selected,
  services,
}: Omit<ServicesFieldProps, "onChange">): string => {
  if (isPickGone) {
    return "What you picked was deleted. Pick again, or it counts for all of them.";
  }
  return isTeamOnly(services, selected)
    ? "None of these are on the public page, so only your team will see this."
    : "If you pick none, it counts for all of them.";
};

export function ServicesField({
  isPickGone,
  onChange,
  selected,
  services,
}: ServicesFieldProps) {
  const hintId = useId();
  const picked = new Set(selected);
  const toggle = (id: MonitorId) =>
    onChange(
      picked.has(id)
        ? selected.filter((other) => other !== id)
        : existingServices(services, [...selected, id])
    );
  return (
    <FieldSet aria-describedby={hintId}>
      <FieldLegend>Affected services</FieldLegend>
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {services.map((service) => {
          const isPicked = picked.has(service._id);
          return (
            <Toggle
              key={service._id}
              onPressedChange={() => toggle(service._id)}
              pressed={isPicked}
              value={service._id}
              variant="surface"
            >
              {isPicked ? (
                <Check aria-hidden="true" />
              ) : (
                <Plus aria-hidden="true" />
              )}
              <span className="max-w-48 truncate">{service.name}</span>
              {service.isPublic ? null : (
                <>
                  <EyeSlash aria-hidden="true" />
                  <span className="sr-only">(team only)</span>
                </>
              )}
            </Toggle>
          );
        })}
      </div>
      <Text as="p" id={hintId} size="caption" tone="muted">
        {hintOf({ isPickGone, selected, services })}
      </Text>
    </FieldSet>
  );
}
