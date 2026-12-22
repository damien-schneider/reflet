"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Collapsible, CollapsibleContent } from "@ctrl-ui/react/ui/collapsible";
import { useId } from "react";

interface DisclosureRowProps {
  /** RowCells after the title. */
  children?: React.ReactNode;
  /** Shown under the row while it is open. Mounted only then. */
  detail: React.ReactNode;
  /** The columns, shared with the head of the RowCard. */
  gridClass: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** A RowTitle. Its text names the button. */
  title: React.ReactNode;
}

/** A row that opens to its settings. The whole row is the button. */
export function DisclosureRow({
  children,
  detail,
  gridClass,
  isOpen,
  onOpenChange,
  title,
}: DisclosureRowProps) {
  const detailId = useId();
  return (
    <li
      className={cn(
        "ease-standard transition-colors duration-(--duration-base) motion-reduce:transition-none",
        isOpen ? "bg-selected" : "hover:bg-hover"
      )}
    >
      <Collapsible open={isOpen}>
        <div
          className={cn(
            "has-[button[aria-expanded]:focus-visible]:outline-ring relative isolate items-center gap-x-4 gap-y-2 rounded-lg px-4 py-3.5 -outline-offset-2 has-[button[aria-expanded]:focus-visible]:outline-2",
            gridClass
          )}
        >
          <button
            aria-controls={detailId}
            aria-expanded={isOpen}
            className="flex min-w-0 cursor-pointer text-start outline-none after:absolute after:inset-0"
            onClick={() => onOpenChange(!isOpen)}
            type="button"
          >
            {title}
          </button>
          {children}
        </div>
        <CollapsibleContent id={detailId}>{detail}</CollapsibleContent>
      </Collapsible>
    </li>
  );
}
