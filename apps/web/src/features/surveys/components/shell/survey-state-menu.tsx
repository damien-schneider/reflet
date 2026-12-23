"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretDown } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";
import { DeleteSurveyDialog } from "@/features/surveys/components/shell/delete-survey-dialog";
import { SurveyDot } from "@/features/surveys/components/shell/survey-dot";
import { SurveyMenuItems } from "@/features/surveys/components/shell/survey-menu-items";
import type { BeforeLive } from "@/features/surveys/hooks/survey/use-survey-actions";
import { useSurveyActions } from "@/features/surveys/hooks/survey/use-survey-actions";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import { statusDisplay } from "@/features/surveys/lib/survey-status";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { useMinute } from "@/hooks/use-minute";

interface SurveyStateMenuProps {
  beforeLive?: BeforeLive;
  /** What the bar has no room for on a phone. */
  moreItems?: ReactNode;
  orgSlug: string;
  survey: FlowSurvey;
}

/** "● Live": what state the survey is in, and the way to another one. */
export function SurveyStateMenu({
  beforeLive,
  moreItems,
  orgSlug,
  survey,
}: SurveyStateMenuProps) {
  const router = useRouter();
  const actions = useSurveyActions(orgSlug, beforeLive);
  const leaveSignal = useLeaveSignal();
  const [confirmsDelete, setConfirmsDelete] = useState(false);
  const { label, line, tone } = statusDisplay(survey, useMinute() ?? 0);

  const remove = async () => {
    const signal = leaveSignal();
    const isDeleted = await actions.remove(survey);
    if (isDeleted && !signal.aborted) {
      router.replace(surveyLinks(orgSlug, survey._id).list);
    }
  };

  if (!survey.canEdit) {
    return (
      <span className="flex items-center gap-2 px-2" title={line}>
        <SurveyDot tone={tone} />
        <Text as="span" tone="foreground" weight="medium">
          {label}
        </Text>
      </span>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`Survey state: ${label}`}
              data-survey-state=""
              variant="ghost"
            >
              <SurveyDot tone={tone} />
              <span className="max-[22.5rem]:hidden">{label}</span>
              <CaretDown aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{line}</DropdownMenuLabel>
            {moreItems ? (
              <>
                {moreItems}
                <DropdownMenuSeparator />
              </>
            ) : null}
            <SurveyMenuItems
              actions={actions}
              onDelete={() => setConfirmsDelete(true)}
              survey={survey}
            />
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteSurveyDialog
        onConfirm={remove}
        onOpenChange={setConfirmsDelete}
        open={confirmsDelete}
        responseCount={survey.responseCount}
        title={survey.title}
      />
    </>
  );
}
