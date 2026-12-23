export const MOUNT_CODE = `"use client";

import { RefletProvider, RefletSurveys } from "reflet-sdk/react";

export function SurveyDelivery({ userToken }: { userToken?: string }) {
  return (
    <RefletProvider publicKey="fb_pub_xxx" userToken={userToken}>
      <RefletSurveys theme="auto" />
    </RefletProvider>
  );
}`;

export const SIGNALS_CODE = `import { useRefletSurveys } from "reflet-sdk/react";

export function SurveyActions({ surveyId }: { surveyId: string }) {
  const { activeSurveyId, track, showSurvey, dismissSurvey } = useRefletSurveys();

  return (
    <>
      <button onClick={() => track("checkout_completed")} type="button">
        Finish checkout
      </button>
      <button onClick={() => showSurvey(surveyId)} type="button">
        Open survey
      </button>
      {activeSurveyId && (
        <button onClick={dismissSurvey} type="button">Close survey</button>
      )}
    </>
  );
}`;

export const CARD_CODE = `"use client";

import { Reflet } from "reflet-sdk";
import {
  createRefletSurveyTransport,
  SurveyCard,
  useSurveySession,
  type PublicSurvey,
} from "reflet-sdk/surveys";

const client = new Reflet({ publicKey: "fb_pub_xxx" });
const transport = createRefletSurveyTransport(client);

// Pass a stable survey object returned by client.getEligibleSurveys().
export function InlineSurvey({ survey }: { survey: PublicSurvey }) {
  const session = useSurveySession(survey, { transport });
  return <SurveyCard session={session} variant="inline" />;
}`;

export const PREVIEW_CODE = `import {
  previewTransport,
  SurveyCard,
  useSurveySession,
  type PublicSurvey,
} from "reflet-sdk/surveys";

export function SurveyPreview({ survey }: { survey: PublicSurvey }) {
  const session = useSurveySession(survey, { transport: previewTransport });
  return <SurveyCard session={session} variant="page" />;
}`;

export const CLIENT_CODE = `import { Reflet } from "reflet-sdk";

const reflet = new Reflet({ publicKey: "fb_pub_xxx" });
const surveys = await reflet.getEligibleSurveys();
const survey = surveys[0];

if (survey) {
  const { responseId } = await reflet.startSurveyResponse({
    surveyId: survey._id,
  });
  // Your UI now walks survey.questions and its branching rules.
  // Save each answer with submitSurveyAnswer, then complete the reached path.
  // If the visitor closes early:
  await reflet.dismissSurveyResponse(responseId);
}`;

export const TRIGGER_ROWS = [
  ["page_visit", "A page that matches opens, also without a full page load."],
  [
    "time_delay",
    "Someone stayed on a matching page for `delayMs`. A new page starts the time again.",
  ],
  [
    "exit_intent",
    "The mouse leaves through the top of the window. This does not happen on phones.",
  ],
  ["feedback_submitted", "Someone sent a request through the SDK or a widget."],
  ["event", "Your code calls `track` with the same event name."],
  ["manual", "Your code calls `showSurvey` with the id of the survey."],
] as const;

export const CALLBACK_ROWS = [
  ["onSurveyStart", "`{ surveyId, responseId }`"],
  ["onSurveyAnswer", "`{ surveyId, questionId, value }`"],
  ["onSurveyComplete", "`{ surveyId, responseId, endingId }`"],
  [
    "onSurveyDismiss",
    "`{ surveyId, responseId, answeredCount }`. `responseId` is `null` when nothing was started.",
  ],
] as const;

export const SESSION_ROWS = [
  ["survey, snapshot", "What to draw. The snapshot holds the fields below."],
  [
    "setAnswer(value)",
    "Keeps the answer of the current question. `undefined` clears it.",
  ],
  ["next(), back()", "Moves along the path the answers lead to."],
  ["dismiss()", "Closes an unfinished response."],
  ["start()", "Tries again after `start_failed`."],
] as const;

export const CLIENT_ROWS = [
  [
    "getEligibleSurveys()",
    "The surveys this person may see now, with questions, rules, endings and trigger.",
  ],
  [
    "startSurveyResponse({ surveyId, pageUrl? })",
    "`{ responseId }`. Checks again that the person may see it.",
  ],
  [
    "submitSurveyAnswer({ responseId, questionId, value })",
    "`{ answerId }`. `null` clears the answer.",
  ],
  ["completeSurveyResponse(responseId)", "`{ endingId }`, the ending to show."],
  ["dismissSurveyResponse(responseId)", "Closes an unfinished response."],
] as const;
