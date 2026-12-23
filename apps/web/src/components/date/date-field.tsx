"use client";

import { FieldControl } from "@ctrl-ui/react/ui/field";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import type { DayPopoverProps } from "@/components/date/day-popover";
import { DayPopover } from "@/components/date/day-popover";
import { nearDayLabel } from "@/lib/moment-label";

interface DateFieldProps extends Pick<DayPopoverProps, "from" | "value"> {
  disabled?: boolean;
  /** What no date means here: "No date", "Right away", "Pick a day". */
  emptyLabel: string;
  /** A date that has to be there can be changed, not taken away. */
  isRequired?: boolean;
  onChange: (day: Date | null) => void;
}

/** A day in a form: "Jan 8", with a calendar behind it. Use it in a FormField. */
export function DateField({
  disabled = false,
  emptyLabel,
  from,
  isRequired = false,
  onChange,
  value,
}: DateFieldProps) {
  return (
    <DayPopover
      emptyLabel={isRequired ? undefined : emptyLabel}
      from={from}
      onPick={onChange}
      value={value}
    >
      <FieldControl
        disabled={disabled}
        render={
          <InputGroup render={<button type="button" />} role="combobox" />
        }
        value={value?.getTime() ?? ""}
      >
        <Text
          as="span"
          className="min-w-0 flex-1 truncate text-start"
          tone={value === null ? "muted" : "foreground"}
        >
          {value === null ? emptyLabel : nearDayLabel(value.getTime())}
        </Text>
        <InputGroupAddon>
          <CalendarBlankIcon
            aria-hidden="true"
            className="text-muted-foreground size-4"
          />
        </InputGroupAddon>
      </FieldControl>
    </DayPopover>
  );
}
