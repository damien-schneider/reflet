"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useEffect } from "react";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { PersonAvatar } from "@/components/person/person-avatar";
import { EmptyState } from "@/components/state/empty-state";
import { Pager } from "@/features/feedback/workspace/pager";
import { ResponseFacts } from "@/features/surveys/components/responses/detail/response-facts";
import { ResponsePath } from "@/features/surveys/components/responses/detail/response-path";
import type { ResponsesPageState } from "@/features/surveys/hooks/responses/use-responses-page";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type { ResponseDetail } from "@/features/surveys/lib/responses/response-types";
import {
  outcomeWords,
  respondentName,
} from "@/features/surveys/lib/responses/response-words";
import { answerAnchor } from "@/features/surveys/lib/survey-links";

const COLUMN_CLASS =
  "mx-auto w-full max-w-[44rem] gap-8 px-5 pt-3 pb-16 md:px-8 md:pt-6";
const SKELETON_STEPS = ["first", "second", "third"] as const;

export function ResponseSkeleton() {
  return (
    <div className={`flex flex-col ${COLUMN_CLASS}`}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-9" shape="circle" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      {SKELETON_STEPS.map((step) => (
        <div className="flex gap-4 md:gap-7.5" key={step}>
          <Skeleton className="size-6.5 shrink-0" shape="circle" />
          <div className="flex flex-1 flex-col gap-3 pt-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-64 max-w-full" />
            <Skeleton className="h-5 w-40 max-w-full" />
          </div>
        </div>
      ))}
      <output className="sr-only">Loading the response</output>
    </div>
  );
}

function ResponseHead({
  pager,
  response,
}: {
  pager: ResponsesPageState["pager"];
  response: ResponseDetail;
}) {
  const hasRoom = useMinWidth("sm");
  const { respondent } = response;
  const name = respondentName(respondent);
  const email = respondent.email === name ? null : respondent.email;
  return (
    <div className="flex items-start gap-3">
      <PersonAvatar person={respondent} size={36} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Heading className="wrap-anywhere" level={2} size="heading-3">
          {name}
        </Heading>
        <Text as="p" className="wrap-break-word" size="label" tone="muted">
          {email ? (
            <>
              <span className="max-sm:block">{email}</span>
              <span className="max-sm:hidden"> · </span>
            </>
          ) : null}
          {outcomeWords(response)}
        </Text>
      </div>
      <Pager
        goNext={pager.goNext}
        goPrevious={pager.goPrevious}
        kind="list"
        noun="response"
        text={(hasRoom && pager.text) || ""}
      />
    </div>
  );
}

interface ResponsePaneProps {
  /** Reading one question: its answer is brought into view. */
  focusQuestionId: string | null;
  onShowNewest: () => void;
  openId: string;
  pager: ResponsesPageState["pager"];
  survey: FlowSurvey;
}

/** One person's way through the survey, with everything they said. */
export function ResponsePane({
  focusQuestionId,
  onShowNewest,
  openId,
  pager,
  survey,
}: ResponsePaneProps) {
  const response = useQuery(api.surveys.queries.getResponse, {
    responseId: openId,
  });
  const loadedId = response?._id;

  useEffect(() => {
    if (loadedId && focusQuestionId) {
      document
        .getElementById(answerAnchor(focusQuestionId))
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [focusQuestionId, loadedId]);

  if (response === undefined) {
    return <ResponseSkeleton />;
  }
  if (response === null || response.surveyId !== survey._id) {
    return (
      <EmptyState
        action={
          <Button onClick={onShowNewest} variant="surface">
            Show the newest response
          </Button>
        }
        className="flex-1"
        description="It may have been deleted, or the link is wrong."
        title="Response not found"
      />
    );
  }
  return (
    <ScrollPane contentClassName={COLUMN_CLASS} key={response._id}>
      <ResponseHead pager={pager} response={response} />
      <ResponsePath questions={survey.questions} response={response} />
      <ResponseFacts response={response} />
      <span className="sr-only" role="status">
        Response from {respondentName(response.respondent)}
      </span>
    </ScrollPane>
  );
}
