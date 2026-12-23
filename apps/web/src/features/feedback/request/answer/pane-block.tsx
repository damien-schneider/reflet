import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { useId } from "react";

interface PaneBlockProps {
  /** One small quiet button at the end of the head. Its words end where the pane does. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
  label: string;
}

/** One small caption and what it names. The pane is made of these. */
export function PaneBlock({
  action,
  children,
  className,
  icon,
  label,
}: PaneBlockProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn("flex w-full flex-col gap-2.5", className)}
    >
      <div className="flex min-h-5 items-center gap-1.5">
        {icon}
        <Heading id={id} level={3} size="caption" tone="muted" weight="medium">
          {label}
        </Heading>
        {action ? <div className="-my-1 -me-2 ml-auto">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}
