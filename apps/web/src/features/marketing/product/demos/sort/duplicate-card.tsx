import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useRef } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { DUPLICATE } from "@/features/marketing/product/demos/sort/sorting";

export type DuplicateDecision = "open" | "merged" | "separate";

const OUTCOMES = {
  merged: "Merged. Its vote and its followers moved to this request.",
  separate: "Kept apart. Reflet won’t suggest this pair again.",
} as const;

interface DuplicateCardProps {
  decision: DuplicateDecision;
  onDecide: (decision: DuplicateDecision) => void;
}

/** The same request, asked by somebody else in other words. */
export function DuplicateCard({ decision, onDecide }: DuplicateCardProps) {
  const lead = useRef<HTMLButtonElement>(null);
  const isOpen = decision === "open";
  /** The first button stays, so the keyboard keeps its place. */
  const decide = (next: DuplicateDecision) => {
    onDecide(next);
    lead.current?.focus();
  };
  return (
    <div className="bg-card shadow-raised flex flex-col gap-3 rounded-xl p-4">
      <Text size="caption" tone={isOpen ? "warning" : "muted"} weight="medium">
        {DUPLICATE.similarity}% similar
      </Text>
      <span className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 flex-col gap-1.5">
          <Text className="text-pretty" size="label" weight="medium">
            {DUPLICATE.title}
          </Text>
          <span className="flex items-center gap-1.5">
            <PersonAvatar person={DUPLICATE.author} size={18} />
            <Text size="caption" tone="muted">
              {DUPLICATE.author.name}
            </Text>
          </span>
        </span>
        <LiftMark count={decision === "merged" ? 0 : DUPLICATE.votes} />
      </span>
      <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1">
        {isOpen ? null : (
          <Text className="min-w-0 flex-1 text-pretty" size="caption">
            {OUTCOMES[decision]}
          </Text>
        )}
        <Button
          onClick={() => decide(isOpen ? "merged" : "open")}
          ref={lead}
          size="sm"
          variant={isOpen ? "surface" : "quiet"}
        >
          {isOpen ? null : <ArrowCounterClockwise aria-hidden />}
          {isOpen ? "Merge them" : "Undo"}
        </Button>
        {isOpen ? (
          <Button onClick={() => decide("separate")} size="sm" variant="quiet">
            Not the same
          </Button>
        ) : null}
      </div>
    </div>
  );
}
