"use client";

import type { ReactNode } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { SplitPage } from "@/components/page/split-page";
import {
  ResponsePane,
  ResponseSkeleton,
} from "@/features/surveys/components/responses/detail/response-pane";
import { ResponsesHead } from "@/features/surveys/components/responses/list/responses-head";
import { ResponsesList } from "@/features/surveys/components/responses/list/responses-list";
import { NoResponses } from "@/features/surveys/components/results/no-responses";
import {
  SurveyBar,
  SurveyFrameBar,
} from "@/features/surveys/components/shell/survey-bar";
import { useResponsesPage } from "@/features/surveys/hooks/responses/use-responses-page";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

const LIST_LABEL = "Responses";
const NOOP = () => undefined;

function Frame({ bar, children }: { bar: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-background flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="border-line shrink-0 border-b">{bar}</div>
      {children}
    </div>
  );
}

export function ResponsesSkeleton({ orgSlug }: { orgSlug: string }) {
  return (
    <Frame bar={<SurveyFrameBar orgSlug={orgSlug} />}>
      <SplitPage
        list={
          <ListSkeleton label="Loading responses" rows={8} shape="message" />
        }
        listLabel={LIST_LABEL}
        onBack={NOOP}
        showDetail={false}
      >
        <ResponseSkeleton />
      </SplitPage>
    </Frame>
  );
}

function ResponsesWorkspace({ survey }: { survey: FlowSurvey }) {
  const page = useResponsesPage(survey);
  const { address, close, list, openId, pager, show } = page;
  const isLoading = list.pagination === "LoadingFirstPage";
  return (
    <SplitPage
      list={<ResponsesList {...page} />}
      listHead={
        <ResponsesHead address={address} onShow={show} survey={survey} />
      }
      listLabel={address.question ? "Answers" : LIST_LABEL}
      onBack={close}
      showDetail={address.responseId !== null}
    >
      {openId ? (
        <ResponsePane
          focusQuestionId={address.question?._id ?? null}
          onShowNewest={close}
          openId={openId}
          pager={pager}
          survey={survey}
        />
      ) : null}
      {isLoading && !openId ? <ResponseSkeleton /> : null}
    </SplitPage>
  );
}

interface ResponsesPageProps {
  orgSlug: string;
  survey: FlowSurvey;
}

/** Everybody who started the survey, one person at a time. */
export function ResponsesPage({ orgSlug, survey }: ResponsesPageProps) {
  return (
    <Frame
      bar={<SurveyBar here="Responses" orgSlug={orgSlug} survey={survey} />}
    >
      {survey.responseCount === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5">
          <NoResponses orgSlug={orgSlug} survey={survey} />
        </div>
      ) : (
        <ResponsesWorkspace survey={survey} />
      )}
    </Frame>
  );
}
