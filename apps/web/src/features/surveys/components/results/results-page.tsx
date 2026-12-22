"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PencilSimple } from "@phosphor-icons/react";
import Link from "next/link";
import { TextMenu } from "@/components/list/text-menu";
import { Page } from "@/components/page/page-frame";
import { ExportResponsesButton } from "@/features/surveys/components/responses/export-responses-button";
import { EndingsStep } from "@/features/surveys/components/results/endings-step";
import {
  NoResponses,
  QuietPeriod,
} from "@/features/surveys/components/results/no-responses";
import { ResultsOverview } from "@/features/surveys/components/results/overview/results-overview";
import { QuestionStep } from "@/features/surveys/components/results/question-step";
import { ResultsBodySkeleton } from "@/features/surveys/components/results/results-skeleton";
import { SurveyBar } from "@/features/surveys/components/shell/survey-bar";
import type { Results } from "@/features/surveys/hooks/use-results";
import { useResults } from "@/features/surveys/hooks/use-results";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type { SurveyAnalytics } from "@/features/surveys/lib/results/analytics-types";
import { PERIOD_OPTIONS } from "@/features/surveys/lib/results/analytics-types";
import { countWords } from "@/features/surveys/lib/results/numbers";
import {
  insightOf,
  responsesSentence,
} from "@/features/surveys/lib/results/overview-words";
import { stepAnchor, surveyLinks } from "@/features/surveys/lib/survey-links";
import { useMinute } from "@/hooks/use-minute";

interface ResultsProps {
  orgSlug: string;
  survey: FlowSurvey;
}

/** Said once, above the steps: where the survey loses people. */
function WorstStep({ analytics }: { analytics: SurveyAnalytics }) {
  const insight = insightOf(analytics);
  if (!insight) {
    return null;
  }
  return (
    <Text as="p" className="text-pretty" tone="muted">
      <a
        className="hover:text-foreground underline decoration-(--line) underline-offset-4"
        href={`#${stepAnchor(insight.index)}`}
      >
        {insight.text}
      </a>
    </Text>
  );
}

function ResultsSteps({
  analytics,
  orgSlug,
  survey,
}: ResultsProps & { analytics: SurveyAnalytics }) {
  const links = surveyLinks(orgSlug, survey._id);
  const statOf = new Map(
    analytics.questionStats.map((stat) => [stat.questionId, stat])
  );
  return (
    <ol className="flex flex-col">
      {survey.questions.map((question, index) => {
        const stat = statOf.get(question._id);
        return stat ? (
          <QuestionStep
            index={index}
            key={question._id}
            links={links}
            question={question}
            stat={stat}
            survey={survey}
          />
        ) : null;
      })}
      <EndingsStep analytics={analytics} />
    </ol>
  );
}

function ResultsBody({
  orgSlug,
  results,
  survey,
}: ResultsProps & { results: Results }) {
  const { analytics, isRefreshing, setPeriod } = results;
  if (!analytics) {
    return <ResultsBodySkeleton />;
  }
  if (analytics.totalResponses === 0) {
    return analytics.firstResponseAt === null ? (
      <NoResponses orgSlug={orgSlug} survey={survey} />
    ) : (
      <QuietPeriod onShowAll={() => setPeriod("all")} />
    );
  }
  return (
    <div
      aria-busy={isRefreshing}
      className={cn(
        "flex flex-col gap-10 transition-opacity duration-(--duration-base) motion-reduce:transition-none",
        isRefreshing && "opacity-60"
      )}
    >
      <div className="flex flex-col gap-4">
        <ResultsOverview
          analytics={analytics}
          responsesHref={surveyLinks(orgSlug, survey._id).responses}
        />
        <WorstStep analytics={analytics} />
        {analytics.sampledResponses === null ? null : (
          <Text as="p" size="label" tone="muted">
            The steps are based on the latest{" "}
            {countWords(analytics.sampledResponses)} responses.
          </Text>
        )}
      </div>
      <ResultsSteps analytics={analytics} orgSlug={orgSlug} survey={survey} />
    </div>
  );
}

/** One step per question, in the order people meet them. */
export function ResultsPage({ orgSlug, survey }: ResultsProps) {
  const results = useResults(survey._id);
  const { analytics, period, setPeriod } = results;
  const now = useMinute() ?? 0;
  const sentence = analytics ? responsesSentence(analytics, now) : null;
  const hasEverAnswered = survey.responseCount > 0;

  return (
    <Page
      actions={
        <>
          {hasEverAnswered ? (
            <>
              <TextMenu
                label="Period"
                onValueChange={setPeriod}
                options={PERIOD_OPTIONS}
                value={period}
              />
              <ExportResponsesButton period={period} survey={survey} />
            </>
          ) : null}
          <ButtonLink
            render={<Link href={surveyLinks(orgSlug, survey._id).edit} />}
            variant="surface"
          >
            {survey.canEdit ? <PencilSimple aria-hidden="true" /> : null}
            {survey.canEdit ? "Edit survey" : "See the questions"}
          </ButtonLink>
        </>
      }
      bar={<SurveyBar orgSlug={orgSlug} survey={survey} />}
      summary={
        sentence === null
          ? null
          : [sentence, survey.description?.trim()].filter(Boolean).join(" ")
      }
      title={survey.title.trim() || "Untitled survey"}
    >
      <ResultsBody orgSlug={orgSlug} results={results} survey={survey} />
      <span className="sr-only" role="status">
        {sentence}
      </span>
    </Page>
  );
}
