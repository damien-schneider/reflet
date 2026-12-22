import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Timeline,
  TimelineContent,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
} from "@ctrl-ui/react/ui/timeline";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import type { IncidentUpdate } from "@/components/status/incident/incident-format";
import {
  STAGE_LABEL,
  updateTime,
} from "@/components/status/incident/incident-format";

interface StageTimelineProps {
  /** The next step, still to be written, e.g. a composer. */
  next?: ReactNode;
  /** Said under the first update, e.g. "Opened by the Public API monitor". */
  openedBy?: string | null;
  startedAt: number;
  updates: readonly IncidentUpdate[];
}

const KNOBS =
  "[--cui-timeline-indicator-size:0.5625rem] [--cui-timeline-item-padding-block:1.25rem] [--cui-timeline-separator-background:var(--line)]";

function StageDot({ tone }: { tone: "done" | "next" | "past" }) {
  return (
    <TimelineIndicator className="mt-1.5">
      <span
        className={cn(
          "size-full rounded-full",
          tone === "done" && "bg-olive",
          tone === "past" && "ring-muted-foreground ring-[1.5px] ring-inset",
          tone === "next" && "ring-olive ring-[1.5px] ring-inset"
        )}
      />
    </TimelineIndicator>
  );
}

/** What was said, newest first, on one line. */
export function StageTimeline({
  next,
  openedBy,
  startedAt,
  updates,
}: StageTimelineProps) {
  const newestFirst = [...updates].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <Timeline className={KNOBS}>
      {next ? (
        <TimelineItem>
          <StageDot tone="next" />
          <TimelineSeparator />
          <TimelineContent>{next}</TimelineContent>
        </TimelineItem>
      ) : null}
      {newestFirst.map((update, index) => {
        const isResolved = update.status === "resolved";
        const isFirstSaid = index === newestFirst.length - 1;
        return (
          <TimelineItem
            key={`${update.createdAt}-${update.status}`}
            state={isResolved ? "success" : "neutral"}
          >
            <StageDot tone={isResolved ? "done" : "past"} />
            {isFirstSaid ? null : <TimelineSeparator />}
            <TimelineContent className="min-w-0">
              <div className="text-prose flex flex-col gap-1">
                <span className="flex items-baseline gap-2">
                  <Text
                    as="span"
                    size="label"
                    tone={isResolved ? "success" : "foreground"}
                    weight="semibold"
                  >
                    {STAGE_LABEL[update.status]}
                  </Text>
                  <Text as="span" numeric size="label" tone="muted">
                    <time dateTime={new Date(update.createdAt).toISOString()}>
                      {updateTime(update.createdAt, startedAt)}
                      {index === 0 ? " UTC" : null}
                    </time>
                  </Text>
                </span>
                <Text
                  as="p"
                  className="max-w-prose text-pretty [overflow-wrap:anywhere] whitespace-pre-wrap"
                  size="body"
                >
                  {update.message}
                </Text>
                {isFirstSaid && openedBy ? (
                  <Text as="p" size="label" tone="muted">
                    Opened by the {openedBy} monitor
                  </Text>
                ) : null}
              </div>
            </TimelineContent>
          </TimelineItem>
        );
      })}
    </Timeline>
  );
}
