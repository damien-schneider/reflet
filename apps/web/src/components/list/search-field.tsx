"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useSingleKey } from "@/hooks/use-single-key";
import { useTypedValue } from "@/hooks/use-typed-value";

interface SearchFieldProps {
  /** Layout only. The field is 280px wide, or fills a phone. */
  className?: string;
  /** For a field that opens on demand: typing can start at once. */
  focusOnOpen?: boolean;
  /** What is searched, e.g. "Search requests". Also the placeholder. */
  label: string;
  /** Escape in an empty field, or leaving it empty. */
  onDismiss?: () => void;
  onValueChange: (value: string) => void;
  /** Set for the one search a page has: "/" moves focus into it. */
  slashToFocus?: boolean;
  value: string;
}

/** What the end of the field is for: emptying it, or how to get there. */
function SearchEnd({
  isEmpty,
  onClear,
  shortcut,
}: {
  isEmpty: boolean;
  onClear: () => void;
  shortcut: string | undefined;
}) {
  if (!isEmpty) {
    return (
      <InputGroupAddon>
        <Button
          aria-label="Clear search"
          iconOnly
          onClick={onClear}
          size="xs"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </InputGroupAddon>
    );
  }
  return shortcut ? (
    <InputGroupAddon aria-hidden="true">
      <span className="group-focus-within/search:hidden max-md:hidden">
        <Kbd>{shortcut}</Kbd>
      </span>
    </InputGroupAddon>
  ) : null;
}

export function SearchField({
  className,
  focusOnOpen = false,
  label,
  onDismiss,
  onValueChange,
  slashToFocus = false,
  value,
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { settle, text, type } = useTypedValue(value, onValueChange);
  const slash = useSingleKey("/");
  const shortcut = slashToFocus ? slash : undefined;

  useKeyboardShortcuts(
    { "/": () => inputRef.current?.focus() },
    { enabled: slashToFocus }
  );

  useEffect(() => {
    if (focusOnOpen) {
      inputRef.current?.focus();
    }
  }, [focusOnOpen]);

  const clear = () => {
    type("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape") {
      return;
    }
    if (text) {
      event.preventDefault();
      event.stopPropagation();
      type("");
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
        aria-keyshortcuts={shortcut}
        aria-label={label}
        autoComplete="off"
        enterKeyHint="search"
        onBlur={() => {
          settle();
          if (text === "") {
            onDismiss?.();
          }
        }}
        onChange={(event) => type(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={label}
        ref={inputRef}
        spellCheck={false}
        type="search"
        value={text}
      />
      <SearchEnd isEmpty={text === ""} onClear={clear} shortcut={shortcut} />
    </InputGroup>
  );
}
