import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { LiftMark } from "@/components/request/vote/lift-mark";
import type { StageStatus } from "@/lib/stage";

const SIZES = {
  lg: {
    row: "min-h-16 gap-3.5 rounded-xl py-2.5 pr-4 pl-2.5",
    title: "heading-3",
  },
  md: {
    row: "min-h-11 gap-3 rounded-lg py-2 pr-2.5 pl-3",
    title: "body",
  },
} as const;

interface RequestLinkRowProps {
  className?: string;
  href: ComponentProps<typeof Link>["href"];
  size?: keyof typeof SIZES;
  /** The team's own name for the stage. Undefined when it is in none. */
  stageName: string | undefined;
  status: StageStatus;
  title: string;
  /** A `LiftVote` where people can vote. It sits beside the link, not in it. */
  vote?: ReactNode;
  voteCount: number;
}

/** A request mentioned from somewhere else: a conversation, a release. */
export function RequestLinkRow({
  className,
  href,
  size = "md",
  stageName,
  status,
  title,
  vote,
  voteCount,
}: RequestLinkRowProps) {
  return (
    <div
      className={cn(
        "group/request bg-card shadow-raised has-[a:focus-visible]:outline-ring @container relative isolate flex w-full items-center transition-shadow duration-(--duration-fast) has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2",
        SIZES[size].row,
        className
      )}
    >
      {vote ? (
        <span className="relative z-1 shrink-0">{vote}</span>
      ) : (
        <LiftMark className="min-w-10 shrink-0" count={voteCount} />
      )}
      <Link
        className="min-w-0 flex-1 outline-none after:absolute after:inset-0 after:rounded-[inherit]"
        href={href}
      >
        <Text
          as="span"
          className="line-clamp-3 break-words"
          size={SIZES[size].title}
          weight={size === "lg" ? "semibold" : "medium"}
        >
          {title}
        </Text>
      </Link>
      <StageIcon
        className="max-w-2/5 shrink-0"
        label={stageName}
        showLabel="wide"
        status={status}
      />
      <CaretRightIcon
        aria-hidden="true"
        className="text-muted-foreground ease-standard size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover/request:translate-x-0.5 motion-reduce:transition-none"
      />
    </div>
  );
}
