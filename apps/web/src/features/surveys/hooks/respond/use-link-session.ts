import { api } from "@reflet/backend/convex/_generated/api";
import type { AnswerValue } from "@reflet/survey-core";
import { useMutation } from "convex/react";
import { useAtom, useStore } from "jotai";
import { useState } from "react";
import type { SurveySessionHandle } from "reflet-sdk/surveys";
import { useSurveySession } from "reflet-sdk/surveys";
import { createLinkTransport } from "@/features/surveys/lib/respond/link-transport";
import type { OpenLink } from "@/features/surveys/lib/respond/link-types";
import { unsentAnswersAtom } from "@/store/surveys";

const without = <T>(answers: Readonly<Record<string, T>>, surveyId: string) => {
  const { [surveyId]: _sent, ...others } = answers;
  return others;
};

/** The answer being written outlives a reload, which phones do to quiet tabs. */
function useUnsentAnswer(surveyId: string) {
  const store = useStore();
  const [, setAnswers] = useAtom(unsentAnswersAtom);
  const forget = () => setAnswers((answers) => without(answers, surveyId));
  return {
    forget,
    keep: (questionId: string, value: AnswerValue | undefined) =>
      value === undefined
        ? forget()
        : setAnswers((answers) => ({
            ...answers,
            [surveyId]: { questionId, value },
          })),
    read: () => store.get(unsentAnswersAtom)[surveyId],
  };
}

/** One person's run through a survey that was opened from its link. */
export function useLinkSession(
  { survey }: OpenLink,
  respondentId: string
): SurveySessionHandle {
  const startResponse = useMutation(api.surveys.link.start);
  const saveAnswer = useMutation(api.surveys.link.answer);
  const completeResponse = useMutation(api.surveys.link.complete);
  const unsent = useUnsentAnswer(survey._id);
  // The session restarts whenever the transport changes identity, so it is
  // created once for this respondent's run through the frozen survey.
  const [transport] = useState(() =>
    createLinkTransport(
      { completeResponse, saveAnswer, startResponse },
      { respondentId, survey, unsent }
    )
  );
  const session = useSurveySession(survey, { transport });
  const { question } = session.snapshot;
  return {
    ...session,
    setAnswer: (value) => {
      if (question) {
        unsent.keep(question._id, value);
      }
      session.setAnswer(value);
    },
  };
}
