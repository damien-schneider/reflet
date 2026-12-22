"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import type { ReactElement, ReactNode } from "react";
import { useState } from "react";
import { AddStepPicker } from "@/features/surveys/components/flow/add-step/add-step-picker";
import {
  useFlowEditor,
  useSelectFlowStep,
} from "@/features/surveys/components/flow/flow-context";
import type { InsertAnchor } from "@/features/surveys/components/flow/use-flow-actions";

interface AddStepPopoverProps {
  anchor: InsertAnchor;
  children: ReactNode;
  trigger: ReactElement;
}

export function AddStepPopover({
  anchor,
  children,
  trigger,
}: AddStepPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectStep = useSelectFlowStep();
  const { model } = useFlowEditor();
  if (!model.survey.canEdit) {
    return null;
  }

  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger render={trigger}>{children}</PopoverTrigger>
      <PopoverContent className="w-auto" sideOffset={10}>
        <AddStepPicker
          anchor={anchor}
          onInserted={(questionId) => {
            setIsOpen(false);
            selectStep({ kind: "question", questionId }, { reveal: true });
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
