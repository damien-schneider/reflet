import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import {
  CheckboxGroup,
  CheckboxGroupItem,
} from "@ctrl-ui/react/ui/checkbox-group";
import { Field, FieldError, FieldTitle } from "@ctrl-ui/react/ui/field";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import type { WebhookEvent } from "@/features/webhooks/lib/webhook-events";
import { EVENT_OPTIONS } from "@/features/webhooks/lib/webhook-events";

interface EventPickerProps {
  events: readonly WebhookEvent[];
  onChange: (events: WebhookEvent[]) => void;
}

export function EventPicker({ events, onChange }: EventPickerProps) {
  const id = useId();
  return (
    <Field name="events">
      <FieldTitle id={`${id}-label`}>Events</FieldTitle>
      <CheckboxGroup
        aria-labelledby={`${id}-label`}
        className="gap-3"
        onValueChange={(values) => {
          const picked = new Set(values);
          onChange(
            EVENT_OPTIONS.map(({ value }) => value).filter((value) =>
              picked.has(value)
            )
          );
        }}
        value={[...events]}
      >
        {EVENT_OPTIONS.map(({ hint, label, value }) => (
          <CheckboxGroupItem htmlFor={`${id}-${value}`} key={value}>
            <Checkbox
              aria-describedby={`${id}-${value}-hint`}
              aria-label={label}
              id={`${id}-${value}`}
              value={value}
            />
            <span className="flex min-w-0 flex-col">
              <Text weight="medium">{label}</Text>
              <Text
                className="text-pretty"
                id={`${id}-${value}-hint`}
                size="label"
                tone="muted"
              >
                {hint} Sent as{" "}
                <Text className="wrap-anywhere" mono size="caption">
                  {value}
                </Text>
              </Text>
            </span>
          </CheckboxGroupItem>
        ))}
      </CheckboxGroup>
      <FieldError />
    </Field>
  );
}
