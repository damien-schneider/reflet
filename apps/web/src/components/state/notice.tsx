import { cn } from "@ctrl-ui/react/lib/cn";
import { Alert, AlertAction, AlertTitle } from "@ctrl-ui/react/ui/alert";
import { Info, WarningCircle } from "@phosphor-icons/react";

const TONE = {
  /** Something failed. Read out at once. */
  error: { alert: "danger", icon: WarningCircle },
  /** A plan limit is near or reached. */
  limit: { alert: "warning", icon: WarningCircle },
  neutral: { alert: "neutral", icon: Info },
} as const;

export type NoticeTone = keyof typeof TONE;

interface NoticeProps {
  /** One Button, `surface` and `sm`. */
  action?: React.ReactNode;
  /** One line: what is true, and what to do about it. */
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
  tone?: NoticeTone;
}

export function Notice({
  action,
  children,
  className,
  tone = "neutral",
}: NoticeProps) {
  const { alert, icon: ToneIcon } = TONE[tone];
  /** The action is taller than a line and spans both rows of the alert. */
  const lineClass = action ? "row-span-2 self-center" : undefined;

  return (
    <Alert className={className} data-notice={tone} tone={alert}>
      <ToneIcon
        aria-hidden="true"
        className={cn(action && "my-0", lineClass)}
      />
      <AlertTitle className={lineClass}>{children}</AlertTitle>
      {action ? (
        <AlertAction className="self-center">{action}</AlertAction>
      ) : null}
    </Alert>
  );
}
