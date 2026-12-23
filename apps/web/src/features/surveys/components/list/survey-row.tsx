"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Text } from "@ctrl-ui/react/ui/typography";
import { DotsThree } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { DeleteSurveyDialog } from "@/features/surveys/components/shell/delete-survey-dialog";
import { SurveyDot } from "@/features/surveys/components/shell/survey-dot";
import { SurveyMenuItems } from "@/features/surveys/components/shell/survey-menu-items";
import type { SurveyActions } from "@/features/surveys/hooks/survey/use-survey-actions";
import type { SurveyListItem } from "@/features/surveys/lib/list/survey-groups";
import {
  progressWords,
  responsesWords,
  surveyLine,
} from "@/features/surveys/lib/list/survey-groups";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import { statusDisplay } from "@/features/surveys/lib/survey-status";
import { useMinute } from "@/hooks/use-minute";

interface SurveyRowProps {
  /** Admins only; members read. */
  actions: SurveyActions | null;
  orgSlug: string;
  survey: SurveyListItem;
}

function SurveyMenu({
  actions,
  survey,
}: {
  actions: SurveyActions;
  survey: SurveyListItem;
}) {
  const [confirmsDelete, setConfirmsDelete] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={`More for ${survey.title}`}
              iconOnly
              size="xs"
              variant="ghost"
            >
              <DotsThree aria-hidden="true" weight="bold" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <SurveyMenuItems
            actions={actions}
            onDelete={() => setConfirmsDelete(true)}
            survey={survey}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteSurveyDialog
        onConfirm={() => actions.remove(survey)}
        onOpenChange={setConfirmsDelete}
        open={confirmsDelete}
        responseCount={survey.responseCount}
        title={survey.title}
      />
    </>
  );
}

function Outcome({ survey }: { survey: SurveyListItem }) {
  const progress = progressWords(survey);
  const isEmpty = survey.responseCount === 0;
  return (
    <div className="flex shrink-0 flex-col sm:items-end">
      <Text
        as="span"
        numeric
        size="label"
        tone={isEmpty ? "muted" : "foreground"}
        weight={isEmpty ? "normal" : "medium"}
      >
        {responsesWords(survey)}
      </Text>
      {progress ? (
        <Text as="span" numeric size="caption" tone="muted">
          {progress}
        </Text>
      ) : null}
    </div>
  );
}

/** One survey on one line: its state, what it asks, what came back. */
export function SurveyRow({ actions, orgSlug, survey }: SurveyRowProps) {
  const links = surveyLinks(orgSlug, survey._id);
  const state = statusDisplay(survey, useMinute() ?? 0);
  const isOffSchedule = state.tone === "waiting" || state.tone === "over";
  const isUnansweredDraft =
    survey.status === "draft" && survey.responseCount === 0;

  return (
    <li className="border-line before:bg-hover has-[[data-survey-link]:focus-visible]:before:outline-ring relative isolate flex min-h-16 items-center gap-3.5 border-t py-3 before:absolute before:-inset-x-3 before:inset-y-0 before:-z-1 before:rounded-md before:opacity-0 before:transition-opacity before:duration-(--duration-fast) hover:before:opacity-100 has-[[data-survey-link]:focus-visible]:before:opacity-100 has-[[data-survey-link]:focus-visible]:before:outline-2">
      <span className="flex shrink-0 self-start pt-2 sm:self-center sm:pt-0">
        <SurveyDot tone={state.tone} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-x-6 gap-y-1 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            className="min-w-0 outline-none after:absolute after:inset-0"
            data-survey-link={survey._id}
            href={isUnansweredDraft ? links.edit : links.results}
          >
            <Text
              as="span"
              className="line-clamp-2 break-words sm:line-clamp-1"
              size="heading-4"
              tone="foreground"
            >
              {survey.title}
            </Text>
            <span className="sr-only">, {state.label}</span>
          </Link>
          <Text as="p" className="line-clamp-2" size="label" tone="muted">
            {isOffSchedule ? `${state.line} ` : ""}
            {surveyLine(survey)}
          </Text>
        </div>
        <Outcome survey={survey} />
      </div>
      {actions ? (
        <span className="relative z-1 flex shrink-0">
          <SurveyMenu actions={actions} survey={survey} />
        </span>
      ) : null}
    </li>
  );
}
