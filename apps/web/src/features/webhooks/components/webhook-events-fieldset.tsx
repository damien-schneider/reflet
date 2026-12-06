import { Switch } from "@ctrl-ui/react/ui/switch";
import {
  EVENT_OPTIONS,
  type WebhookEvent,
} from "@/features/webhooks/lib/webhook-events";

function toggleEvent(
  events: WebhookEvent[],
  event: WebhookEvent,
  enabled: boolean
): WebhookEvent[] {
  const others = events.filter((item) => item !== event);
  return enabled ? [...others, event] : others;
}

export function WebhookEventsFieldset({
  events,
  idPrefix,
  onChange,
}: {
  events: WebhookEvent[];
  idPrefix: string;
  onChange: (events: WebhookEvent[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium text-label">Events</legend>
      {EVENT_OPTIONS.map((option) => {
        const hintId = `${idPrefix}-event-${option.value}`;
        return (
          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1"
            key={option.value}
          >
            <Switch
              aria-describedby={hintId}
              aria-label={option.value}
              checked={events.includes(option.value)}
              onCheckedChange={(checked) =>
                onChange(toggleEvent(events, option.value, checked))
              }
            />
            <code className="font-mono text-caption">{option.value}</code>
            <span className="text-caption text-muted-foreground" id={hintId}>
              {option.hint}
            </span>
          </div>
        );
      })}
      {events.length === 0 ? (
        <p className="text-caption text-muted-foreground">
          Select at least one event.
        </p>
      ) : null}
    </fieldset>
  );
}
