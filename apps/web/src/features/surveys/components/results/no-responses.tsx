"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, MagnifyingGlass } from "@phosphor-icons/react";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { CommandRow } from "@/components/developer/command-row";
import { EmptyState } from "@/components/state/empty-state";
import { ShareButton } from "@/features/surveys/components/share/share-dialog";
import { useSurveyActions } from "@/features/surveys/hooks/survey/use-survey-actions";
import { useSurveyUrl } from "@/features/surveys/hooks/survey/use-survey-url";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import { statusDisplay } from "@/features/surveys/lib/survey-status";
import { useMinute } from "@/hooks/use-minute";

/** Nothing in the chosen period, though there are older responses. */
export function QuietPeriod({ onShowAll }: { onShowAll: () => void }) {
  return (
    <EmptyState
      action={
        <Button onClick={onShowAll} variant="surface">
          Show all time
        </Button>
      }
      description="There are older responses. Pick a longer period to see them."
      icon={<MagnifyingGlass aria-hidden="true" />}
      title="Nobody answered in this period"
    />
  );
}

function LiveLink({ surveyId }: { surveyId: string }) {
  const url = useSurveyUrl(surveyId);
  return (
    <div className="flex w-full max-w-120 flex-col items-center gap-4">
      <CommandRow className="w-full" command={url} copyLabel="Copy link" />
      <ButtonLink href={url} rel="noopener" target="_blank" variant="quiet">
        Answer it yourself
        <ArrowUpRight aria-hidden="true" />
      </ButtonLink>
    </div>
  );
}

interface NoResponsesProps {
  orgSlug: string;
  survey: FlowSurvey;
}

/** No answers yet: the next step depends on what keeps people from answering. */
export function NoResponses({ orgSlug, survey }: NoResponsesProps) {
  const { changeStatus } = useSurveyActions(orgSlug);
  const now = useMinute() ?? 0;
  const { label, line } = statusDisplay(survey, now);

  if (survey.status !== "active") {
    const isPaused = survey.status === "paused";
    return (
      <EmptyState
        action={
          survey.canEdit && isPaused ? (
            <Button
              onClick={() => changeStatus(survey, "active")}
              variant="solid"
            >
              Resume survey
            </Button>
          ) : null
        }
        description={`${label}. ${line}`}
        icon={<ProductIcon name="surveys" />}
        title="No responses yet"
      />
    );
  }

  return (
    <EmptyState
      action={survey.linkEnabled ? null : <ShareButton survey={survey} />}
      description={
        survey.linkEnabled
          ? "Send this link to a few people. Answers show up here as they come in."
          : "It shows in your app once Reflet is installed there. You can also turn on a link to send."
      }
      icon={<ProductIcon name="surveys" />}
      title="Waiting for the first answer"
    >
      {survey.linkEnabled ? <LiveLink surveyId={survey._id} /> : null}
      <Text as="p" size="label" tone="muted">
        <Link
          className="underline underline-offset-4"
          href={surveyLinks(orgSlug, survey._id).edit}
        >
          Look at the questions
        </Link>
      </Text>
    </EmptyState>
  );
}
