import { ChoiceVisual } from "@/features/surveys/components/results/visuals/choice-visual";
import { NpsVisual } from "@/features/surveys/components/results/visuals/nps-visual";
import { ScaleVisual } from "@/features/surveys/components/results/visuals/scale-visual";
import { StatementVisual } from "@/features/surveys/components/results/visuals/statement-visual";
import { TextVisual } from "@/features/surveys/components/results/visuals/text-visual";
import { YesNoVisual } from "@/features/surveys/components/results/visuals/yes-no-visual";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import type { SurveyLinks } from "@/features/surveys/lib/survey-links";

interface StepVisualProps {
  links: SurveyLinks;
  question: ResultQuestion;
  stat: QuestionStat;
  survey: FlowSurvey;
}

/** The picture that fits what was asked. */
export function StepVisual({ links, question, stat, survey }: StepVisualProps) {
  switch (question.type) {
    case "nps":
      return <NpsVisual stat={stat} />;
    case "rating":
      return <ScaleVisual question={question} stat={stat} />;
    case "single_choice":
    case "multiple_choice":
      return <ChoiceVisual stat={stat} />;
    case "boolean":
      return <YesNoVisual flow={survey} question={question} stat={stat} />;
    case "text":
      return (
        <TextVisual links={links} questions={survey.questions} stat={stat} />
      );
    case "statement":
      return <StatementVisual question={question} />;
    default:
      return question.type satisfies never;
  }
}
