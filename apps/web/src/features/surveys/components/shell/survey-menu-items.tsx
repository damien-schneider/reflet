"use client";

import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@ctrl-ui/react/ui/dropdown-menu";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowCounterClockwise,
  CopySimple,
  Pause,
  Play,
  Prohibit,
  Trash,
} from "@phosphor-icons/react";
import type {
  SurveyActions,
  SurveyRef,
} from "@/features/surveys/hooks/survey/use-survey-actions";
import { STATUS_TRANSITIONS } from "@/features/surveys/lib/survey-status";
import type { SurveyStatus } from "@/store/surveys";

const TRANSITION_ICONS: Record<SurveyStatus, Icon> = {
  active: Play,
  closed: Prohibit,
  draft: ArrowCounterClockwise,
  paused: Pause,
};

interface SurveyMenuItemsProps {
  actions: SurveyActions;
  /** Asks first: the answers go with it. */
  onDelete: () => void;
  survey: SurveyRef;
}

/** The same choices wherever a survey has a menu. */
export function SurveyMenuItems({
  actions,
  onDelete,
  survey,
}: SurveyMenuItemsProps) {
  return (
    <>
      {STATUS_TRANSITIONS[survey.status].map(({ label, target }) => {
        const TransitionIcon = TRANSITION_ICONS[target];
        return (
          <DropdownMenuItem
            key={target}
            onClick={() => actions.changeStatus(survey, target)}
          >
            <TransitionIcon aria-hidden="true" />
            {label}
          </DropdownMenuItem>
        );
      })}
      <DropdownMenuItem onClick={() => actions.duplicate(survey)}>
        <CopySimple aria-hidden="true" />
        Duplicate
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onDelete} tone="danger">
        <Trash aria-hidden="true" />
        Delete
      </DropdownMenuItem>
    </>
  );
}
