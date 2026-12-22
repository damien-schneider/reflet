import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowsClockwise,
  CheckCircle,
  Hourglass,
  MinusCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import type { DeliveryState } from "@/features/webhooks/lib/webhook-facts";

const STATES = {
  delivered: {
    className: "text-success-text",
    icon: CheckCircle,
    label: "Delivered",
  },
  failed: {
    className: "text-destructive-text",
    icon: WarningCircle,
    label: "Failed",
  },
  retrying: {
    className: "text-warning-text",
    icon: ArrowsClockwise,
    label: "Trying again",
  },
  sending: {
    className: "text-muted-foreground",
    icon: Hourglass,
    label: "Sending",
  },
  skipped: {
    className: "text-muted-foreground",
    icon: MinusCircle,
    label: "Skipped",
  },
} as const;

export function DeliveryStatus({ state }: { state: DeliveryState }) {
  const { className, icon: StateIcon, label } = STATES[state];
  return (
    <span className="flex items-center gap-1.5">
      <StateIcon aria-hidden="true" className={cn("size-4", className)} />
      <Text>{label}</Text>
    </span>
  );
}
