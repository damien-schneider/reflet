"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretDown } from "@phosphor-icons/react";

export interface TextMenuOption<Value extends string> {
  count?: number;
  label: string;
  value: Value;
}

interface TextMenuProps<Value extends string> {
  align?: "end" | "start";
  /** Layout only. */
  className?: string;
  /** The choice stays readable, but it cannot be opened. */
  disabled?: boolean;
  /** DropdownMenuItems under the choices, e.g. "Manage milestones". */
  footer?: React.ReactNode;
  /** What the choice is about, e.g. "Sort by". Heads the menu and names it. */
  label: string;
  onValueChange: (value: Value) => void;
  options: readonly TextMenuOption<Value>[];
  value: Value;
}

/** One choice out of a few, worn as plain text: "Most votes ⌄". */
export function TextMenu<Value extends string>({
  align = "end",
  className,
  disabled = false,
  footer,
  label,
  onValueChange,
  options,
  value,
}: TextMenuProps<Value>) {
  const selected = options.find((option) => option.value === value);
  const selectedLabel = selected?.label ?? label;

  const handleValueChange = (nextValue: unknown) => {
    const next = options.find((option) => option.value === nextValue);
    if (next && next.value !== value) {
      onValueChange(next.value);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        render={
          <Button
            aria-label={`${label}: ${selectedLabel}`}
            className={cn(
              "max-w-full [--cui-button-gap:0.25rem] [--cui-button-padding-inline:0.5rem]",
              className
            )}
            variant="ghost"
          >
            <span className="truncate">{selectedLabel}</span>
            <CaretDown aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align={align}>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onValueChange={handleValueChange}
            value={value}
          >
            {options.map((option) => (
              <DropdownMenuRadioItem
                closeOnClick
                key={option.value}
                value={option.value}
              >
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.count === undefined ? null : (
                  <Text as="span" size="label" tone="muted">
                    {option.count}
                  </Text>
                )}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        {footer ? (
          <>
            <DropdownMenuSeparator />
            {footer}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
