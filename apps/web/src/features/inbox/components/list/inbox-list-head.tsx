"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Heading } from "@ctrl-ui/react/ui/typography";
import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  PencilSimpleLineIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { SearchField } from "@/components/list/search-field";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

interface HeadButtonProps {
  children: ReactNode;
  keyshortcuts?: string;
  label: string;
  onClick: () => void;
}

function HeadButton({
  children,
  keyshortcuts,
  label,
  onClick,
}: HeadButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-keyshortcuts={keyshortcuts}
            aria-label={label}
            iconOnly
            onClick={onClick}
            size="sm"
            variant="ghost"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

interface InboxListHeadProps {
  /** Nobody wrote yet: there is nothing to look through. */
  canSearch: boolean;
  isClosedView: boolean;
  onLeaveClosed: () => void;
  onSearch: (query: string) => void;
  onWriteEmail: () => void;
  ownerMenu: ReactNode;
  search: string;
}

export function InboxListHead({
  canSearch,
  isClosedView,
  onLeaveClosed,
  onSearch,
  onWriteEmail,
  ownerMenu,
  search,
}: InboxListHeadProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const showsSearch = isSearchOpen || search !== "";
  useKeyboardShortcuts(
    { "/": () => setIsSearchOpen(true) },
    { enabled: canSearch && !showsSearch }
  );
  useKeyboardShortcuts({ c: onWriteEmail });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-7.5 items-center gap-1">
        {isClosedView ? (
          <span className="-ms-2 flex">
            <HeadButton
              label="Back to open conversations"
              onClick={onLeaveClosed}
            >
              <ArrowLeftIcon aria-hidden="true" />
            </HeadButton>
          </span>
        ) : null}
        <Heading
          className="me-auto min-w-0 truncate"
          level={2}
          size="heading-3"
        >
          {isClosedView ? "Closed" : "Conversations"}
        </Heading>
        {canSearch ? (
          <HeadButton
            keyshortcuts="/"
            label="Search"
            onClick={() => setIsSearchOpen(true)}
          >
            <MagnifyingGlassIcon aria-hidden="true" />
          </HeadButton>
        ) : null}
        <HeadButton
          keyshortcuts="C"
          label="Write an email"
          onClick={onWriteEmail}
        >
          <PencilSimpleLineIcon aria-hidden="true" />
        </HeadButton>
        <span className="-me-2 flex min-w-0">{ownerMenu}</span>
      </div>
      {showsSearch ? (
        <SearchField
          className="animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none sm:w-full"
          focusOnOpen
          label="Search conversations"
          onDismiss={() => setIsSearchOpen(false)}
          onValueChange={onSearch}
          slashToFocus
          value={search}
        />
      ) : null}
    </div>
  );
}
