"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import { formatCount, votesText } from "@/components/request/vote/format-count";

const BAR_GAP = 2;
const BAR_HEIGHT = 4;
const MIN_SHARE = 4;

const BAR = {
  row: { className: "w-10", width: 40 },
  wide: { className: "w-24", width: 96 },
} as const;

function DemandBar({
  layout,
  votesAgainst,
  votesFor,
}: Required<Omit<DemandProps, "className">>) {
  const { className, width } = BAR[layout];
  const room = width - BAR_GAP;
  const share = (votesFor / (votesFor + votesAgainst)) * room;
  const forWidth = Math.min(Math.max(share, MIN_SHARE), room - MIN_SHARE);
  return (
    <svg
      aria-hidden="true"
      className={cn("h-1 shrink-0", className)}
      viewBox={`0 0 ${width} ${BAR_HEIGHT}`}
    >
      <rect className="fill-olive" height="4" rx="2" width={forWidth} />
      <rect
        className="fill-free"
        height="4"
        rx="2"
        width={room - forWidth}
        x={forWidth + BAR_GAP}
      />
    </svg>
  );
}

interface DemandProps {
  className?: string;
  /** `row` is a narrow column for lists, `wide` spells both numbers out. */
  layout?: "row" | "wide";
  votesAgainst: number;
  votesFor: number;
}

export function Demand({
  className,
  layout = "row",
  votesAgainst,
  votesFor,
}: DemandProps) {
  const total = votesFor - votesAgainst;
  const hasOpposition = votesAgainst > 0;
  if (layout === "wide") {
    return (
      <span className={cn("inline-flex items-center gap-2.5", className)}>
        <Text as="span" numeric size="label" weight="semibold">
          {formatCount(votesFor)} for
        </Text>
        {hasOpposition ? (
          <>
            <DemandBar
              layout="wide"
              votesAgainst={votesAgainst}
              votesFor={votesFor}
            />
            <Text as="span" numeric size="label" tone="muted">
              {formatCount(votesAgainst)} against
            </Text>
          </>
        ) : null}
      </span>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn("inline-flex w-10 flex-col gap-1.5", className)}
          />
        }
      >
        <Text
          aria-hidden="true"
          as="span"
          numeric
          size="body-lg"
          weight="semibold"
        >
          {formatCount(total)}
        </Text>
        {hasOpposition ? (
          <DemandBar
            layout="row"
            votesAgainst={votesAgainst}
            votesFor={votesFor}
          />
        ) : null}
        <span className="sr-only">
          {votesText(total)}
          {hasOpposition ? `, ${votesFor} for, ${votesAgainst} against` : null}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <span className="flex flex-col">
          <Text as="span" size="caption" weight="semibold">
            {votesText(total)}
          </Text>
          <Text as="span" size="caption">
            {hasOpposition
              ? `${votesFor} for, ${votesAgainst} against.`
              : "Nobody voted against."}
          </Text>
        </span>
      </TooltipContent>
    </Tooltip>
  );
}
