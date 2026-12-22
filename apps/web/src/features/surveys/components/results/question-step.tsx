import { Text } from "@ctrl-ui/react/ui/typography";
import { StepFigure } from "@/features/surveys/components/path/step-figure";
import { SurveyStep } from "@/features/surveys/components/path/survey-step";
import { StepVisual } from "@/features/surveys/components/results/step-visual";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { QUESTION_TYPE_ICONS } from "@/features/surveys/lib/question-type-icons";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import {
  isRatio,
  stepSummary,
} from "@/features/surveys/lib/results/step-summary";
import type { SurveyLinks } from "@/features/surveys/lib/survey-links";

interface QuestionStepProps {
  index: number;
  links: SurveyLinks;
  question: ResultQuestion;
  stat: QuestionStat;
  survey: FlowSurvey;
}

export const stepAnchor = (index: number): string => `step-${index + 1}`;

/** One question: what came out of it on the left, the answers on the right. */
export function QuestionStep({
  index,
  links,
  question,
  stat,
  survey,
}: QuestionStepProps) {
  const { caption, figure, kind, meta } = stepSummary(survey, index, {
    question,
    stat,
  });
  const hasPicture = stat.answered > 0 || question.type === "statement";

  return (
    <SurveyStep
      badge={index + 1}
      id={stepAnchor(index)}
      kind={kind}
      kindIcon={QUESTION_TYPE_ICONS[question.type]}
      summary={
        <div className="flex flex-col gap-4 pt-2">
          <div className="flex flex-col gap-1.5">
            {figure ? (
              <StepFigure size={isRatio(figure) ? "medium" : "large"}>
                {figure}
              </StepFigure>
            ) : null}
            <Text as="p" className="text-pretty" size="label" tone="muted">
              {caption}
            </Text>
          </div>
          {meta.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              {meta.map((line) => (
                <Text as="p" key={line} numeric size="caption" tone="muted">
                  {line}
                </Text>
              ))}
            </div>
          ) : null}
        </div>
      }
      title={question.title.trim() || "Untitled step"}
    >
      {hasPicture ? (
        <StepVisual
          links={links}
          question={question}
          stat={stat}
          survey={survey}
        />
      ) : null}
    </SurveyStep>
  );
}
