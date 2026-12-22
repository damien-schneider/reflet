import { Text } from "@ctrl-ui/react/ui/typography";
import { SurveyStep } from "@/features/surveys/components/path/survey-step";
import { AnswerView } from "@/features/surveys/components/responses/detail/answer-view";
import { QUESTION_TYPE_ICONS } from "@/features/surveys/lib/question-type-icons";
import type { ResponseDetail } from "@/features/surveys/lib/responses/response-types";
import type { ResultQuestion } from "@/features/surveys/lib/results/analytics-types";
import { kindLine } from "@/features/surveys/lib/results/step-summary";

export const answerAnchor = (questionId: string): string =>
  `answer-${questionId}`;

interface ResponsePathProps {
  questions: readonly ResultQuestion[];
  response: ResponseDetail;
}

/**
 * The steps this person saw, on the same path as the results. A step keeps the
 * number it has in the survey, so a gap shows where a branch was not taken.
 */
export function ResponsePath({ questions, response }: ResponsePathProps) {
  const { ending, steps } = response;
  if (steps.length === 0) {
    return (
      <Text as="p" size="label" tone="muted">
        They opened the survey and saw no question.
      </Text>
    );
  }
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const { config, questionId, questionTitle, questionType } = step;
        const position = questions.findIndex(({ _id }) => _id === questionId);
        const question = questions[position];
        return (
          <SurveyStep
            badge={(position === -1 ? index : position) + 1}
            id={answerAnchor(questionId)}
            isLast={ending === null && index === steps.length - 1}
            key={questionId}
            kind={kindLine({
              config,
              required: question?.required ?? true,
              type: questionType,
            })}
            kindIcon={QUESTION_TYPE_ICONS[questionType]}
            layout="stacked"
            title={questionTitle.trim() || "Untitled step"}
          >
            <AnswerView step={step} />
          </SurveyStep>
        );
      })}
      {ending ? (
        <SurveyStep
          badge="ending"
          isLast
          kind="Ending they saw"
          layout="stacked"
          title={ending.title.trim() || "Untitled ending"}
        />
      ) : null}
    </ol>
  );
}
