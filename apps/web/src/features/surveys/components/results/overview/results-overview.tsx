import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowDown, ArrowUp } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { ArrowLink } from "@/components/list/arrow-link";
import { StepFigure } from "@/features/surveys/components/path/step-figure";
import { ResponseSpark } from "@/features/surveys/components/results/overview/response-spark";
import type { SurveyAnalytics } from "@/features/surveys/lib/results/analytics-types";
import {
  formatTimeTaken,
  weekChange,
} from "@/features/surveys/lib/results/numbers";
import {
  sparkDays,
  totalWords,
} from "@/features/surveys/lib/results/overview-words";
import { countText } from "@/lib/count-words";

function WeekChange({ weeks }: { weeks: SurveyAnalytics["weekOverWeek"] }) {
  const change = weekChange(weeks);
  if (change === null || change === 0) {
    return null;
  }
  const isUp = change > 0;
  const Arrow = isUp ? ArrowUp : ArrowDown;
  return (
    <span
      className={`flex items-center gap-0.5 ${isUp ? "text-success-text" : "text-muted-foreground"}`}
    >
      <Arrow aria-hidden="true" className="size-3" weight="bold" />
      <Text as="span" numeric size="caption" weight="medium">
        <span className="sr-only">{isUp ? "Up" : "Down"} </span>
        {Math.abs(change)}% vs previous 7 days
      </Text>
    </span>
  );
}

function Stat({
  label,
  note,
  value,
}: {
  label: ReactNode;
  note?: ReactNode;
  value: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-end gap-x-2 gap-y-0.5">
        <StepFigure size="small">{value}</StepFigure>
        {note}
      </div>
      <div className="flex h-5 items-center">{label}</div>
    </div>
  );
}

const StatLabel = ({ children }: { children: ReactNode }) => (
  <Text as="span" numeric size="label" tone="muted">
    {children}
  </Text>
);

interface ResultsOverviewProps {
  analytics: SurveyAnalytics;
  /** Where one can read who answered. */
  responsesHref: string;
}

/** How many, how many finished, how long it takes them, and when they came. */
export function ResultsOverview({
  analytics,
  responsesHref,
}: ResultsOverviewProps) {
  const {
    completedResponses,
    completionRate,
    medianCompletionMs,
    responsesByDay,
    totalResponses,
    weekOverWeek,
  } = analytics;

  return (
    <section
      aria-label="Overview"
      className="border-line grid grid-cols-2 items-start gap-x-6 gap-y-6 border-y py-5 lg:grid-cols-[1fr_1fr_1fr_16.5rem] lg:items-end lg:gap-x-10"
    >
      <Stat
        label={
          totalResponses > 0 ? (
            <ArrowLink href={responsesHref}>Responses</ArrowLink>
          ) : (
            <StatLabel>Responses</StatLabel>
          )
        }
        note={<WeekChange weeks={weekOverWeek} />}
        value={totalWords(analytics)}
      />
      <Stat
        label={
          <StatLabel>
            Finished, {countText(completedResponses)} of {totalWords(analytics)}
          </StatLabel>
        }
        value={totalResponses > 0 ? `${completionRate}%` : "0%"}
      />
      <Stat
        label={<StatLabel>Median time to finish</StatLabel>}
        value={
          medianCompletionMs === null
            ? "–"
            : formatTimeTaken(medianCompletionMs)
        }
      />
      <div className="max-lg:col-span-2">
        <ResponseSpark days={sparkDays(responsesByDay)} />
      </div>
    </section>
  );
}
