"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { COMPLEXITY_LABELS } from "@reflet/backend/convex/feedback/property_values";
import { useState } from "react";
import {
  DetailRow,
  ValueButton,
} from "@/features/feedback/request/details/detail-row";
import type { DetailsChange } from "@/features/feedback/request/details/use-change-details";
import type { RequestDetail } from "@/features/feedback/workspace/types";

const LEVELS = [
  "trivial",
  "simple",
  "moderate",
  "complex",
  "very_complex",
] as const;

type Effort = Pick<RequestDetail, "complexity" | "timeEstimate">;

/** "Simple, about an hour". */
export const effortText = ({ complexity, timeEstimate }: Effort): string => {
  const parts = [complexity && COMPLEXITY_LABELS[complexity], timeEstimate];
  return parts.filter(Boolean).join(", ") || "Not estimated";
};

interface EffortEditorProps extends Effort {
  onChange: (change: DetailsChange) => void;
  onDone: () => void;
}

function EffortEditor({
  complexity,
  onChange,
  onDone,
  timeEstimate,
}: EffortEditorProps) {
  const [time, setTime] = useState(timeEstimate ?? "");
  const saveTime = () => {
    const next = time.trim();
    if (next !== (timeEstimate ?? "")) {
      onChange(next ? { timeEstimate: next } : { clearTimeEstimate: true });
    }
    onDone();
  };
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        saveTime();
      }}
    >
      <fieldset className="flex flex-wrap gap-1">
        <legend className="sr-only">How hard is it?</legend>
        {LEVELS.map((level) => (
          <Button
            aria-pressed={level === complexity}
            key={level}
            onClick={() =>
              onChange(
                level === complexity
                  ? { clearComplexity: true }
                  : { complexity: level }
              )
            }
            size="xs"
            variant={level === complexity ? "solid" : "surface"}
          >
            {COMPLEXITY_LABELS[level]}
          </Button>
        ))}
      </fieldset>
      <Field>
        <FieldLabel>How long</FieldLabel>
        <Input
          maxLength={60}
          onChange={(event) => setTime(event.target.value)}
          placeholder="About an hour"
          value={time}
        />
      </Field>
      <Button className="self-end" type="submit" variant="surface">
        Done
      </Button>
    </form>
  );
}

interface EffortRowProps {
  isAdmin: boolean;
  onChange: (change: DetailsChange) => void;
  request: RequestDetail;
}

export function EffortRow({ isAdmin, onChange, request }: EffortRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const text = effortText(request);
  if (!isAdmin) {
    return <DetailRow label="Effort">{text}</DetailRow>;
  }
  return (
    <DetailRow label="Effort">
      <Popover onOpenChange={setIsOpen} open={isOpen}>
        <PopoverTrigger
          render={
            <ValueButton
              isEmpty={!(request.complexity || request.timeEstimate)}
              name="Effort"
              valueText={text}
            />
          }
        />
        <PopoverContent align="start" aria-label="Effort" className="w-72">
          <EffortEditor
            complexity={request.complexity}
            onChange={onChange}
            onDone={() => setIsOpen(false)}
            timeEstimate={request.timeEstimate}
          />
        </PopoverContent>
      </Popover>
    </DetailRow>
  );
}
