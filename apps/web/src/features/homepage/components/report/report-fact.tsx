import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";

interface ReportFactProps {
  children: ReactNode;
  className?: string;
  label: string;
}

/** One thing Reflet added to the report by itself. */
export function ReportFact({ children, className, label }: ReportFactProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <Text as="dt" size="caption" tone="muted">
        {label}
      </Text>
      <dd className="flex min-w-0 flex-col gap-0.5">{children}</dd>
    </div>
  );
}
