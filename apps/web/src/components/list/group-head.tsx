"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CaretRight } from "@phosphor-icons/react";

interface GroupHeadProps {
  /** Layout only: groups sit flush or 16px in, with their rows. */
  className?: string;
  /** Makes the head a button that shows and hides the rows it names. */
  collapse?: { contentId: string; isOpen: boolean; onToggle: () => void };
  count?: number;
  id?: string;
  label: string;
  /** What the order of the rows means, where the reader would guess wrong. */
  note?: string;
}

/** Also beside a title that names the only group there is. */
export function GroupCount({ count }: Pick<GroupHeadProps, "count">) {
  return count === undefined ? null : (
    <Text as="span" size="label" tone="muted" weight="normal">
      {count}
    </Text>
  );
}

/** "Waiting for a first answer  3": what the rows below have in common. */
export function GroupHead({
  className,
  collapse,
  count,
  id,
  label,
  note,
}: GroupHeadProps) {
  return (
    <div className={cn("flex min-h-7.5 items-center gap-2", className)}>
      <Heading id={id} level={2} size="label" weight="semibold">
        {collapse ? (
          <Button
            aria-controls={collapse.contentId}
            aria-expanded={collapse.isOpen}
            className="-ms-2.75 [--cui-button-font-weight:600]"
            onClick={collapse.onToggle}
            variant="ghost"
          >
            {label}
            <GroupCount count={count} />
            <CaretRight
              aria-hidden="true"
              className={cn(
                "ease-emphasized transition-transform duration-(--duration-base) motion-reduce:transition-none",
                collapse.isOpen && "rotate-90"
              )}
            />
          </Button>
        ) : (
          label
        )}
      </Heading>
      {collapse ? null : <GroupCount count={count} />}
      {note ? (
        <Text className="ms-auto" size="label" tone="muted">
          {note}
        </Text>
      ) : null}
    </div>
  );
}
