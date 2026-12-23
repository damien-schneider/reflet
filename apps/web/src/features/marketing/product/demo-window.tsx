import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

interface DemoWindowProps {
  children: ReactNode;
  /** Layout only. */
  className?: string;
  /** What people hear: "Example: a board and the form to post on it". */
  label: string;
  /** The terminal is the only dark window. */
  surface?: "ground" | "ink";
}

/** The frame around a part of the product you can try on this page. */
export function DemoWindow({
  children,
  className,
  label,
  surface = "ground",
}: DemoWindowProps) {
  const isInk = surface === "ink";
  return (
    <figure
      aria-label={label}
      className={cn(
        "bg-background text-foreground shadow-floating m-0 min-w-0 rounded-2xl p-4 sm:p-7 lg:min-h-140",
        isInk && "dark",
        className
      )}
      data-skin={isInk ? "refined" : undefined}
      data-surface={isInk ? "ink" : undefined}
    >
      {children}
    </figure>
  );
}
