import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowCounterClockwise, Check, X } from "@phosphor-icons/react";
import { useRef } from "react";
import type {
  TagDecision,
  TagSuggestion,
} from "@/features/marketing/product/demos/sort/sorting";

const DECIDED = { kept: "Kept", refused: "Refused" } as const;

interface TagRowProps {
  decision: TagDecision;
  onDecide: (decision: TagDecision) => void;
  tag: TagSuggestion;
}

/** One suggested tag: how sure Reflet is, and your last word on it. */
export function TagRow({ decision, onDecide, tag }: TagRowProps) {
  const { name, sureness } = tag;
  const lead = useRef<HTMLButtonElement>(null);
  const isOpen = decision === "suggested";
  const isRefused = decision === "refused";
  /** The first button stays, so the keyboard keeps its place. */
  const decide = (next: TagDecision) => {
    onDecide(next);
    lead.current?.focus();
  };
  return (
    <li className="flex min-h-11 items-center gap-3 sm:min-h-10">
      <Text
        className="w-20"
        size="label"
        tone={isRefused ? "muted" : "foreground"}
        weight="medium"
      >
        {isRefused ? <s>{name}</s> : name}
      </Text>
      <span aria-hidden="true" className="bg-line h-1 w-16 rounded-full">
        <span
          className="bg-muted-foreground block h-full rounded-full"
          style={{ width: `${sureness}%` }}
        />
      </span>
      <Text className="flex-1" numeric size="caption" tone="muted">
        {sureness}%<span className="hidden sm:inline"> sure</span>
      </Text>
      <span className="flex gap-1">
        <Button
          aria-label={
            isOpen
              ? `Keep the tag ${name}`
              : `${DECIDED[decision]}. Decide about ${name} again.`
          }
          iconOnly={isOpen}
          onClick={() => decide(isOpen ? "kept" : "suggested")}
          ref={lead}
          size="sm"
          variant={isOpen ? "surface" : "quiet"}
        >
          {isOpen ? null : DECIDED[decision]}
          {isOpen ? (
            <Check aria-hidden />
          ) : (
            <ArrowCounterClockwise aria-hidden />
          )}
        </Button>
        {isOpen ? (
          <Button
            aria-label={`Refuse the tag ${name}`}
            iconOnly
            onClick={() => decide("refused")}
            size="sm"
            variant="ghost"
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </span>
    </li>
  );
}
