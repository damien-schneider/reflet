import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircleIcon } from "@phosphor-icons/react";
import type { ReplyCounts } from "@/components/request/replies-text";
import { repliesText } from "@/components/request/replies-text";
import { countText } from "@/lib/count-words";

const SIZES = {
  body: { icon: "size-4", text: "body" },
  label: { icon: "size-3.75", text: "label" },
} as const;

/** How much people wrote back. The notes of the team are named, not counted in. */
export function ReplyCount({
  className,
  counts,
  size = "body",
}: {
  className?: string;
  counts: ReplyCounts;
  size?: keyof typeof SIZES;
}) {
  const { icon, text } = SIZES[size];
  return (
    <Text
      as="span"
      className={cn("flex shrink-0 items-center gap-1.5", className)}
      size={text}
      tone="muted"
    >
      <ChatCircleIcon
        aria-hidden="true"
        className={cn("text-faint shrink-0", icon)}
      />
      <span aria-hidden="true" className="tabular-nums">
        {countText(counts.commentCount)}
      </span>
      <span className="sr-only">{repliesText(counts)}</span>
    </Text>
  );
}
