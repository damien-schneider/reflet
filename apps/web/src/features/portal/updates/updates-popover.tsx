"use client";

import type { ButtonVariant } from "@ctrl-ui/react/ui/button";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";

interface UpdatesPopoverProps {
  children: React.ReactNode;
  /** What arrives, and when. */
  description: string;
  icon: React.ReactNode;
  label: string;
  title: string;
  variant?: ButtonVariant;
}

/** The button that keeps somebody posted, and the small form behind it. */
export function UpdatesPopover({
  children,
  description,
  icon,
  label,
  title,
  variant = "surface",
}: UpdatesPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            className="pointer-coarse:min-h-11"
            size="md"
            variant={variant}
          />
        }
      >
        {icon}
        {label}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
        <PopoverHeader>
          <PopoverTitle>{title}</PopoverTitle>
          <PopoverDescription>{description}</PopoverDescription>
        </PopoverHeader>
        {children}
      </PopoverContent>
    </Popover>
  );
}
