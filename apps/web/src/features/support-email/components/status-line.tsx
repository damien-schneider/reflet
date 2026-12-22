import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CheckCircleIcon,
  HourglassIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import type { StatusTone } from "@/features/support-email/lib/domain-facts";

const TONES = {
  done: { className: "text-success-text", icon: CheckCircleIcon },
  problem: { className: "text-destructive-text", icon: WarningCircleIcon },
  waiting: { className: "text-warning-text", icon: HourglassIcon },
} as const satisfies Record<
  StatusTone,
  { className: string; icon: typeof CheckCircleIcon }
>;

interface StatusLineProps {
  children: React.ReactNode;
  /** Read out when it changes, for the one status of a step. */
  isLive?: boolean;
  tone: StatusTone;
}

export function StatusLine({
  children,
  isLive = false,
  tone,
}: StatusLineProps) {
  const { className, icon: StatusIcon } = TONES[tone];
  return (
    <div
      className="flex min-w-0 items-start gap-2"
      role={isLive ? "status" : undefined}
    >
      <StatusIcon
        aria-hidden="true"
        className={cn("mt-0.5 size-4 shrink-0", className)}
      />
      <Text as="span" className="min-w-0 wrap-anywhere" size="label">
        {children}
      </Text>
    </div>
  );
}
