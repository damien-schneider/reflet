import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Terminal } from "@phosphor-icons/react";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { LiftMark } from "@/components/request/vote/lift-mark";
import type { QueueState } from "@/features/marketing/product/demos/fix/agent-run-steps";
import { QUEUED_REQUEST } from "@/features/marketing/product/demos/fix/agent-run-steps";
import type { StageStatus } from "@/lib/stage";

const STATES: Record<
  QueueState,
  { claim: string; note: string; status: StageStatus }
> = {
  claimed: {
    claim: QUEUED_REQUEST.agent,
    note: "Claimed at 9:52. Free again at 11:52 if no pull request comes.",
    status: "in_progress",
  },
  in_review: {
    claim: QUEUED_REQUEST.agent,
    note: "Held while pull request #486 is open.",
    status: "in_progress",
  },
  shipped: {
    claim: QUEUED_REQUEST.agent,
    note: "Shipped with #486. The queue moves on.",
    status: "completed",
  },
  waiting: {
    claim: "Nobody yet",
    note: "First in the queue, by priority and votes.",
    status: "planned",
  },
};

/** What your team sees in Reflet while the agent works in the terminal. */
export function QueueCard({ state }: { state: QueueState }) {
  const { claim, note, status } = STATES[state];
  const isTaken = state !== "waiting";
  return (
    <div className="bg-card shadow-raised flex flex-col gap-3.5 rounded-xl p-4 sm:p-5">
      <span className="flex items-center justify-between gap-3">
        <StageGlyph status={status} />
        <LiftMark count={QUEUED_REQUEST.votes} />
      </span>
      <Text className="text-pretty" weight="medium">
        {QUEUED_REQUEST.title}
      </Text>
      <span className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "ease-standard flex size-7 shrink-0 items-center justify-center rounded-sm transition-colors duration-(--duration-base) motion-reduce:transition-none",
            isTaken
              ? "bg-primary text-primary-foreground"
              : "bg-well text-muted-foreground"
          )}
        >
          <Terminal size={15} />
        </span>
        <span className="flex min-h-10 min-w-0 flex-col gap-0.5">
          <Text className="wrap-anywhere" size="label" weight="medium">
            {claim}
          </Text>
          <Text className="text-pretty" size="caption" tone="muted">
            {note}
          </Text>
        </span>
      </span>
    </div>
  );
}
