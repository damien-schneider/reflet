"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { SurveyQuestion } from "@reflet/survey-core";
import { firstStep } from "@reflet/survey-core";
import { getRespondentId } from "@reflet/survey-core/client";
import { useQuery } from "convex/react";
import { useState, useSyncExternalStore } from "react";
import { LinkMessage } from "@/features/surveys/components/link/link-message";
import { SurveyFrame } from "@/features/surveys/components/link/survey-frame";
import {
  StartingStep,
  SurveySteps,
} from "@/features/surveys/components/respond/survey-steps";
import { useLinkSession } from "@/features/surveys/hooks/respond/use-link-session";
import type {
  OpenLink,
  SurveyLink,
} from "@/features/surveys/lib/respond/link-types";

const subscribeToNothing = () => () => undefined;

const isAnswerable = (link: SurveyLink | undefined): link is OpenLink =>
  link?.availability === "open" &&
  !(link.alreadyCompleted && link.survey.display.frequency !== "recurring");

const firstQuestionOf = ({ survey }: OpenLink): SurveyQuestion | undefined => {
  const step = firstStep(survey.questions, survey.endings);
  return step.kind === "question" ? step.question : undefined;
};

function RunningSurvey({
  link,
  respondentId,
}: {
  link: OpenLink;
  respondentId: string;
}) {
  const session = useLinkSession(link, respondentId);
  const { organization } = link;
  const isDone = session.snapshot.phase === "ending";
  return (
    <SurveyFrame
      organization={organization}
      progress={isDone ? undefined : session.snapshot.progress}
    >
      <SurveySteps
        firstQuestion={firstQuestionOf(link)}
        portal={
          organization.isPublic
            ? { href: `/${organization.slug}`, name: organization.name }
            : undefined
        }
        session={session}
      />
    </SurveyFrame>
  );
}

interface HostedSurveyProps {
  /** The link as anyone would find it, read before the browser knows who asks. */
  seed?: SurveyLink;
  surveyId: string;
}

/** A survey on a page of its own, for whoever has the link. */
export function HostedSurvey({ seed, surveyId }: HostedSurveyProps) {
  const respondentId = useSyncExternalStore(
    subscribeToNothing,
    getRespondentId,
    () => null
  );
  // Answering changes the link's own state, so a run keeps the one it began with.
  const [startedLink, setStartedLink] = useState<OpenLink | null>(null);
  const link = useQuery(
    api.surveys.link.get,
    respondentId && startedLink === null ? { respondentId, surveyId } : "skip"
  );
  if (isAnswerable(link) && startedLink === null) {
    setStartedLink(link);
  }

  if (startedLink && respondentId) {
    return <RunningSurvey link={startedLink} respondentId={respondentId} />;
  }
  const known = link === undefined ? seed : link;
  if (known === undefined || isAnswerable(known)) {
    return (
      <SurveyFrame organization={known?.organization} progress={0}>
        <StartingStep question={known ? firstQuestionOf(known) : undefined} />
      </SurveyFrame>
    );
  }
  return <LinkMessage link={known} />;
}
