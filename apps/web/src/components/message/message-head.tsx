import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { LockSimpleIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

export type MessageDensity = "comfortable" | "compact";

export type MessageTone = "customer" | "note" | "team";

const SIZES = {
  comfortable: { meta: "body", name: "heading-4" },
  compact: { meta: "label", name: "label" },
} as const;

interface MessageHeadProps {
  affiliation?: string;
  /** Keeps the line clear of the buttons that stay visible on touch. */
  className?: string;
  density: MessageDensity;
  /** Wraps the name, for one that opens the person card. */
  frameName: (name: ReactNode) => ReactNode;
  hiddenFrom?: string | null;
  name: string;
  time?: ReactNode;
  tone: MessageTone;
}

export function MessageHead({
  affiliation,
  className,
  density,
  frameName,
  hiddenFrom,
  name,
  time,
  tone,
}: MessageHeadProps) {
  const isNote = tone === "note";
  const context = isNote
    ? `Team note, hidden from ${hiddenFrom ?? "customers"}`
    : affiliation;
  return (
    <div
      className={cn("flex min-w-0 flex-wrap items-baseline gap-x-2", className)}
    >
      {frameName(
        <Text
          as="span"
          className="min-w-0 text-left break-words"
          size={SIZES[density].name}
          weight="semibold"
        >
          {name}
        </Text>
      )}
      {isNote ? (
        <LockSimpleIcon
          aria-hidden="true"
          className="text-muted-foreground -mr-1 size-3.5 shrink-0 self-center"
        />
      ) : null}
      <Text
        as="span"
        className="min-w-0"
        size={SIZES[density].meta}
        tone={tone === "team" ? "success" : "muted"}
      >
        {context}
        {context && time ? ", " : null}
        {time}
      </Text>
    </div>
  );
}
