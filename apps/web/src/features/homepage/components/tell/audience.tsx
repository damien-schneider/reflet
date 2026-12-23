import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, Clock } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PersonMark } from "@/components/brand/person-mark";

interface AudienceProps {
  children: ReactNode;
  className?: string;
  copy: string;
  isTold: boolean;
  name: string;
  /** Only on some plans, e.g. "Pro". */
  plan?: string;
  /** Said once they know, e.g. "Told at 11:20". */
  told: string;
  /** One class per person: where they look until there is news. */
  turns: readonly string[];
}

/** People, and the message they get. Everybody turns to it when it arrives. */
export function Audience({
  children,
  className,
  copy,
  isTold,
  name,
  plan,
  told,
  turns,
}: AudienceProps) {
  return (
    <li className={cn("flex w-full flex-col gap-3", className)}>
      <div className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <Text weight="medium">{name}</Text>
            {plan ? (
              <span className="bg-ochre/12 text-warning-text rounded-full px-2 py-0.5">
                <Text size="micro" weight="medium">
                  {plan}
                </Text>
              </span>
            ) : null}
          </span>
          <Text size="label" tone="muted">
            {copy}
          </Text>
        </div>
        <span
          aria-hidden="true"
          className="flex max-w-27 shrink-0 flex-wrap justify-end gap-0.5"
        >
          {turns.map((turn) => (
            <span
              className={cn(
                "ease-emphasized transition-[rotate] duration-500 motion-reduce:transition-none",
                isTold ? "rotate-180" : turn
              )}
              key={turn}
            >
              <PersonMark className="size-4" tone={isTold ? "told" : "mid"} />
            </span>
          ))}
        </span>
      </div>
      <div
        className={cn(
          "bg-card border-line rounded-xl border transition-[box-shadow,translate] duration-(--duration-slow) motion-reduce:transition-none",
          isTold ? "shadow-floating -translate-y-0.5" : "shadow-raised"
        )}
      >
        {children}
      </div>
      <span
        className={cn(
          "flex items-center gap-1.5",
          isTold ? "text-brand-text" : "text-muted-foreground"
        )}
      >
        {isTold ? (
          <Check aria-hidden size={14} weight="bold" />
        ) : (
          <Clock aria-hidden size={14} />
        )}
        <Text size="caption" weight="medium">
          {isTold ? told : "Waits until you publish"}
        </Text>
      </span>
    </li>
  );
}
