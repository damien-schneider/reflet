import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import {
  CheckIcon,
  ChecksIcon,
  PaperPlaneTiltIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr";

const DELIVERY: Record<
  MessageDeliveryState,
  { Icon: Icon; text: string; tone: "danger" | "muted" }
> = {
  failed: {
    Icon: WarningCircleIcon,
    text: "Not sent. Your text is still here.",
    tone: "danger",
  },
  seen: { Icon: ChecksIcon, text: "Seen", tone: "muted" },
  sending: { Icon: PaperPlaneTiltIcon, text: "Sending…", tone: "muted" },
  sent: { Icon: CheckIcon, text: "Sent", tone: "muted" },
};

export type MessageDeliveryState = "failed" | "seen" | "sending" | "sent";

interface MessageDeliveryProps {
  /** Say how it went out when you know: "Emailed to Sofia". */
  detail?: string;
  onRetry?: () => void;
  state: MessageDeliveryState;
}

export function MessageDelivery({
  detail,
  onRetry,
  state,
}: MessageDeliveryProps) {
  const { Icon: DeliveryIcon, text, tone } = DELIVERY[state];
  return (
    <span
      className="flex min-h-5 items-center gap-1.5"
      role={state === "failed" ? "alert" : undefined}
    >
      <Text as="span" className="flex shrink-0" size="caption" tone={tone}>
        <DeliveryIcon aria-hidden="true" className="size-3.5" />
      </Text>
      <Text as="span" size="caption" tone={tone}>
        {detail ?? text}
      </Text>
      {state === "failed" && onRetry ? (
        <Button className="ml-1.5" onClick={onRetry} size="xs" variant="link">
          Try again
        </Button>
      ) : null}
    </span>
  );
}
