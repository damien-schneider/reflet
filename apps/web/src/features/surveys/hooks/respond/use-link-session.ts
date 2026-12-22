import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { SurveySessionHandle } from "reflet-sdk/surveys";
import { useSurveySession } from "reflet-sdk/surveys";
import { createLinkTransport } from "@/features/surveys/lib/respond/link-transport";
import type { OpenLink } from "@/features/surveys/lib/respond/link-types";

/** One person's run through a survey that was opened from its link. */
export function useLinkSession(
  link: OpenLink,
  respondentId: string
): SurveySessionHandle {
  const startResponse = useMutation(api.surveys.link.start);
  const saveAnswer = useMutation(api.surveys.link.answer);
  const completeResponse = useMutation(api.surveys.link.complete);
  // The session restarts whenever the transport changes identity, so it is
  // created once for this respondent's run through the frozen survey.
  const [transport] = useState(() =>
    createLinkTransport(
      { completeResponse, saveAnswer, startResponse },
      link.survey,
      respondentId
    )
  );
  return useSurveySession(link.survey, { transport });
}
