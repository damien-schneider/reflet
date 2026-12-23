"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import type { ReactNode } from "react";
import {
  DetailRow,
  ValueButton,
} from "@/features/feedback/request/details/detail-row";

interface Choice<Value extends string> {
  label: ReactNode;
  value: Value;
}

interface ChoiceRowProps<Value extends string> {
  choices: readonly Choice<Value>[];
  isAdmin: boolean;
  /** Reads as "nothing chosen": shown in the quiet tone. */
  isEmpty?: boolean;
  label: string;
  onChange: (value: Value) => void;
  text: string;
  value: Value;
}

/** One value out of a few. A menu for admins, text for everybody else. */
export function ChoiceRow<Value extends string>({
  choices,
  isAdmin,
  isEmpty,
  label,
  onChange,
  text,
  value,
}: ChoiceRowProps<Value>) {
  if (!isAdmin) {
    return <DetailRow label={label}>{text}</DetailRow>;
  }
  return (
    <DetailRow label={label}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <ValueButton isEmpty={isEmpty} name={label} valueText={text} />
          }
        />
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup
            onValueChange={(next: unknown) => {
              const choice = choices.find((other) => other.value === next);
              if (choice) {
                onChange(choice.value);
              }
            }}
            value={value}
          >
            {choices.map((choice) => (
              <DropdownMenuRadioItem
                closeOnClick
                key={choice.value}
                value={choice.value}
              >
                {choice.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </DetailRow>
  );
}
