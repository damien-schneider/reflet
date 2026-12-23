"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import type { ReactElement } from "react";
import type { RequestFinderProps } from "@/components/request/find/request-finder";
import { RequestFinder } from "@/components/request/find/request-finder";

interface RequestPickerProps
  extends Pick<RequestFinderProps, "onPick" | "organizationId"> {
  /** The button that opens the list. */
  children: ReactElement;
  linkTo: NonNullable<RequestFinderProps["linkTo"]>;
}

/**
 * Finds requests to link to a release or a milestone. It stays open, to link
 * several in a row, and offers only what can still be linked.
 */
export function RequestPicker({ children, ...finder }: RequestPickerProps) {
  return (
    <Popover>
      <PopoverTrigger render={children} />
      <PopoverContent
        align="start"
        aria-label="Link a request"
        className="w-90 max-w-(--available-width)"
        padding="none"
      >
        <RequestFinder
          {...finder}
          suggested={{
            heading: "Newest requests",
            nothing: "There is no other request to link.",
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
