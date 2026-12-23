import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import type { ReactNode } from "react";

interface CodeScrollProps {
  children: ReactNode;
  /** Layout only. */
  className?: string;
  /** What a screen reader calls it. */
  label?: string;
}

/**
 * Long lines scroll inside the block and fade at its edge, so the page never
 * moves. The keyboard stops here only when there is something to scroll to.
 */
export function CodeScroll({
  children,
  className,
  label = "Code example",
}: CodeScrollProps) {
  return (
    <ScrollArea aria-label={label} className={className} lockAxis="y">
      {children}
    </ScrollArea>
  );
}
