"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useSingleKey } from "@/hooks/use-single-key";

export interface PagerSteps {
  goNext?: () => void;
  goPrevious?: () => void;
}

/** J goes on, K goes back, wherever a page is one of several. */
export function usePagerKeys({ goNext, goPrevious }: PagerSteps): void {
  useKeyboardShortcuts({
    j: () => goNext?.(),
    k: () => goPrevious?.(),
  });
}

interface PagerButtonProps {
  children: ReactNode;
  label: string;
  onClick: (() => void) | undefined;
  shortcut: string;
}

function PagerButton({ children, label, onClick, shortcut }: PagerButtonProps) {
  const key = useSingleKey(shortcut);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-keyshortcuts={key?.toLowerCase()}
            aria-label={label}
            disabled={!onClick}
            focusableWhenDisabled
            iconOnly
            onClick={onClick}
            variant="quiet"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{key ? `${label}, ${key}` : label}</TooltipContent>
    </Tooltip>
  );
}

const ICONS = {
  /** For a list you came from: up and down. */
  list: { Next: CaretDownIcon, Previous: CaretUpIcon },
  /** For a queue you walk through: left and right. */
  queue: { Next: CaretRightIcon, Previous: CaretLeftIcon },
} as const;

interface PagerProps extends PagerSteps {
  kind: keyof typeof ICONS;
  /** One of them: "request", "pair". */
  noun: string;
  /** "3 of 11", or "1 of 3 pairs". */
  text: string;
}

export function Pager({ goNext, goPrevious, kind, noun, text }: PagerProps) {
  const { Next, Previous } = ICONS[kind];
  return (
    <div className="flex items-center">
      <Text as="span" className="me-1.5" numeric size="label" tone="muted">
        {text}
      </Text>
      <PagerButton label={`Previous ${noun}`} onClick={goPrevious} shortcut="K">
        <Previous aria-hidden="true" />
      </PagerButton>
      <PagerButton label={`Next ${noun}`} onClick={goNext} shortcut="J">
        <Next aria-hidden="true" />
      </PagerButton>
    </div>
  );
}
