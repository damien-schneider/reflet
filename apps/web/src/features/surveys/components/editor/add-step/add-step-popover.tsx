"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import type { ReactElement } from "react";
import { useState } from "react";
import { AddStepPicker } from "@/features/surveys/components/editor/add-step/add-step-picker";
import type { InsertAnchor } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

interface AddStepPopoverProps {
  anchor: InsertAnchor;
  survey: FlowSurvey;
  trigger: ReactElement;
}

export function AddStepPopover({
  anchor,
  survey,
  trigger,
}: AddStepPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectStep = useSelectStep();

  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger render={trigger} />
      <PopoverContent className="nodrag nopan nowheel w-84 max-w-[calc(100vw-2rem)]">
        <AddStepPicker
          anchor={anchor}
          isOpen={isOpen}
          onInserted={(questionId) => {
            setIsOpen(false);
            selectStep(
              { isNew: true, kind: "question", questionId },
              { reveal: true }
            );
          }}
          survey={survey}
        />
      </PopoverContent>
    </Popover>
  );
}
