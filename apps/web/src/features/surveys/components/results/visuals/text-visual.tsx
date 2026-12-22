import { ArrowLink } from "@/components/list/arrow-link";
import { Quote } from "@/features/surveys/components/results/visuals/quote";
import type {
  QuestionStat,
  ResultQuestion,
} from "@/features/surveys/lib/results/analytics-types";
import { countWords } from "@/features/surveys/lib/results/numbers";
import type { SurveyLinks } from "@/features/surveys/lib/survey-links";

const QUOTES_SHOWN = 3;

interface TextVisualProps {
  links: SurveyLinks;
  questions: readonly ResultQuestion[];
  stat: QuestionStat;
}

/** The newest few in people's own words, and a way to all of them. */
export function TextVisual({ links, questions, stat }: TextVisualProps) {
  const answers = (stat.recentTextAnswers ?? []).slice(0, QUOTES_SHOWN);

  return (
    <div className="flex flex-col items-start gap-2.5">
      <ul aria-label="Newest answers" className="w-full">
        {answers.map((answer) => (
          <Quote
            answer={answer}
            href={links.response(answer.responseId)}
            key={answer._id}
            questions={questions}
          />
        ))}
      </ul>
      {stat.answered > answers.length ? (
        <ArrowLink href={links.answers(stat.questionId)}>
          All {countWords(stat.answered)} answers
        </ArrowLink>
      ) : null}
    </div>
  );
}
