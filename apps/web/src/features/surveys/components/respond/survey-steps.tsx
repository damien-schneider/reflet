import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { WarningCircleIcon } from "@phosphor-icons/react";
import type { SurveyQuestion } from "@reflet/survey-core";
import type { SurveySessionHandle } from "reflet-sdk/surveys";
import { EmptyState } from "@/components/state/empty-state";
import { EndingStep } from "@/features/surveys/components/respond/ending-step";
import { QuestionStep } from "@/features/surveys/components/respond/question-step";
import { useAnswerKeys } from "@/features/surveys/hooks/respond/use-answer-keys";

/** The first question is there to read while the page gets ready for answers. */
export function StartingStep({ question }: { question?: SurveyQuestion }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-7">
      <p className="sr-only" role="status">
        Loading the survey
      </p>
      {question ? (
        <Heading className="text-balance" level={1} size="heading-1">
          {question.title}
        </Heading>
      ) : (
        <Skeleton className="h-8 w-2/3" />
      )}
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-11 w-32" />
    </div>
  );
}

interface SurveyStepsProps {
  firstQuestion?: SurveyQuestion;
  portal?: { href: string; name: string };
  session: SurveySessionHandle;
}

/** Shows the step a run is at. */
export function SurveySteps({
  firstQuestion,
  portal,
  session,
}: SurveyStepsProps) {
  useAnswerKeys(session);
  const { canRetryStart, ending, error, isResumed, phase, question } =
    session.snapshot;
  if (ending) {
    return <EndingStep ending={ending} portal={portal} />;
  }
  if (question) {
    return (
      <QuestionStep
        hasFocus={!isResumed && question._id !== firstQuestion?._id}
        key={question._id}
        question={question}
        session={session}
      />
    );
  }
  if (phase === "start_failed") {
    return canRetryStart ? (
      <EmptyState
        action={
          <Button
            onClick={() => session.start()}
            size="md"
            type="button"
            variant="solid"
          >
            Try again
          </Button>
        }
        description="Check your connection, then try again."
        headingLevel={1}
        icon={<WarningCircleIcon aria-hidden="true" />}
        title="Couldn’t load this survey"
      />
    ) : (
      <EmptyState
        description="Ask the person who shared it what happened."
        headingLevel={1}
        icon={<WarningCircleIcon aria-hidden="true" />}
        title={error ?? "This survey isn’t taking answers"}
      />
    );
  }
  return <StartingStep question={firstQuestion} />;
}
