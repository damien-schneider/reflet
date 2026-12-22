"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";

interface SurfaceRowProps {
  icon: Icon;
  isOn: boolean;
  isReadOnly: boolean;
  isSelected: boolean;
  label: string;
  onSelect: () => void;
  /** Missing while there is nothing to switch yet. */
  onToggle?: (isOn: boolean) => void;
}

/** One thing your app can show: press it for its settings, or switch it. */
export function SurfaceRow({
  icon: RowIcon,
  isOn,
  isReadOnly,
  isSelected,
  label,
  onSelect,
  onToggle,
}: SurfaceRowProps) {
  return (
    <li
      className={cn(
        "relative flex h-10 items-center gap-2.5 rounded-lg px-3",
        isSelected ? "bg-pill" : "hover:bg-hover"
      )}
    >
      <RowIcon
        aria-hidden="true"
        className={cn(
          "size-5 shrink-0",
          isSelected ? "text-foreground" : "text-muted-foreground"
        )}
        weight={isSelected ? "fill" : "regular"}
      />
      <button
        aria-pressed={isSelected}
        className="focus-visible:outline-ring flex-1 cursor-pointer rounded-lg text-start outline-none before:absolute before:inset-0 before:rounded-lg focus-visible:before:outline-2"
        onClick={onSelect}
        type="button"
      >
        <Text as="span" weight="medium">
          {label}
        </Text>
      </button>
      {onToggle ? (
        <Switch
          aria-label={`Show ${label.toLowerCase()}`}
          checked={isOn}
          className="relative z-1"
          disabled={isReadOnly}
          onCheckedChange={onToggle}
        />
      ) : null}
    </li>
  );
}
