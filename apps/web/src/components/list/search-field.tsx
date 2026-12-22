"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useRef } from "react";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

interface SearchFieldProps {
  /** Layout only. The field is 280px wide, or fills a phone. */
  className?: string;
  /** What is searched, e.g. "Search requests". Also the placeholder. */
  label: string;
  onValueChange: (value: string) => void;
  /** Set for the one search a page has: "/" moves focus into it. */
  slashToFocus?: boolean;
  value: string;
}

export function SearchField({
  className,
  label,
  onValueChange,
  slashToFocus = false,
  value,
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useKeyboardShortcuts(
    { "/": () => inputRef.current?.focus() },
    { enabled: slashToFocus }
  );

  const clear = () => {
    onValueChange("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape") {
      return;
    }
    if (value) {
      event.preventDefault();
      event.stopPropagation();
      onValueChange("");
      return;
    }
    event.currentTarget.blur();
  };

  return (
    <InputGroup
      className={cn(
        "group/search w-full [--cui-field-background:var(--hover)] sm:w-70",
        className
      )}
      role="search"
    >
      <InputGroupAddon>
        <MagnifyingGlass aria-hidden="true" className="text-faint size-4" />
      </InputGroupAddon>
      <Input
        aria-keyshortcuts={slashToFocus ? "/" : undefined}
        aria-label={label}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={label}
        ref={inputRef}
        spellCheck={false}
        type="search"
        value={value}
      />
      {value ? (
        <InputGroupAddon>
          <Button
            aria-label="Clear search"
            iconOnly
            onClick={clear}
            size="xs"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        </InputGroupAddon>
      ) : null}
      {!value && slashToFocus ? (
        <InputGroupAddon aria-hidden="true">
          <span className="group-focus-within/search:hidden max-md:hidden">
            <Kbd>/</Kbd>
          </span>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}
