import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { ComponentType } from "react";
import { useId } from "react";
import type { Consequence } from "@/features/changelog/lib/editor/announcement";

interface ConsequenceRowProps {
  /** Next to the sub line, e.g. a menu that names the stage. */
  after?: React.ReactNode;
  billingHref: string;
  consequence: Consequence;
  icon: ComponentType<{ className?: string }>;
  isOn: boolean;
  onToggle: (isOn: boolean) => void;
}

/** One thing that happens on publish, with its exact reach and a switch. */
export function ConsequenceRow({
  after,
  billingHref,
  consequence: { blockedBy, sub, title },
  icon: RowIcon,
  isOn,
  onToggle,
}: ConsequenceRowProps) {
  const id = useId();
  return (
    <li className="flex items-start gap-2.5">
      <RowIcon
        aria-hidden="true"
        className="text-muted-foreground mt-px size-4 shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <label htmlFor={id}>
          <Text
            as="span"
            size="label"
            tone={blockedBy ? "muted" : undefined}
            weight="medium"
          >
            {title}
          </Text>
        </label>
        <Text as="p" id={`${id}-sub`} size="caption" tone="muted">
          {sub}{" "}
          {blockedBy === "plan" ? (
            <TextLink render={<Link href={billingHref} />}>See plans</TextLink>
          ) : null}
        </Text>
        {after}
      </div>
      <Switch
        aria-describedby={`${id}-sub`}
        checked={isOn && !blockedBy}
        disabled={blockedBy !== undefined}
        id={id}
        onCheckedChange={onToggle}
      />
    </li>
  );
}
