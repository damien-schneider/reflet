import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { StarIcon } from "@phosphor-icons/react";
import type {
  AnswerValue,
  RatingStyle,
  SurveyQuestion,
} from "@reflet/survey-core";
import { NPS_MAX, NPS_MIN, ratingFace, ratingRange } from "@reflet/survey-core";

export interface FieldProps {
  labelledBy: string;
  onChange: (value: AnswerValue | undefined) => void;
  /** Answers and goes on: one tap is all these questions ask for. */
  onPick: (value: AnswerValue) => void;
  question: SurveyQuestion;
  value: AnswerValue | undefined;
}

const PRESS =
  "transition-[background-color,color,opacity,filter,transform] duration-(--duration-fast) active:scale-95 motion-reduce:transition-none";

const valuesBetween = (min: number, max: number): number[] =>
  Array.from({ length: max - min + 1 }, (_, index) => min + index);

/** Numbers sit in one rail, like the steps of a scale. */
function NumberRail({
  labelledBy,
  onPick,
  value,
  values,
}: Pick<FieldProps, "labelledBy" | "onPick" | "value"> & {
  values: readonly number[];
}) {
  return (
    <fieldset
      aria-labelledby={labelledBy}
      className="bg-well flex gap-0.5 rounded-xl p-1"
    >
      {values.map((option) => (
        <button
          aria-pressed={value === option}
          className={cn(
            "hover:bg-hover aria-pressed:bg-primary aria-pressed:text-primary-foreground grid h-11 min-w-0 flex-1 cursor-pointer place-items-center rounded-lg sm:h-12",
            PRESS
          )}
          key={option}
          onClick={() => onPick(option)}
          type="button"
        >
          <Text as="span" numeric weight="medium">
            {option}
          </Text>
        </button>
      ))}
    </fieldset>
  );
}

function RatingMark({
  isLit,
  option,
  question,
}: {
  isLit: boolean;
  option: number;
  question: SurveyQuestion;
}) {
  return question.config?.ratingStyle === "star" ? (
    <StarIcon
      aria-hidden="true"
      className={cn("size-9", isLit ? "text-ochre" : "text-muted-foreground")}
      weight={isLit ? "fill" : "regular"}
    />
  ) : (
    <Text aria-hidden="true" as="span" size="display">
      {ratingFace(option, question.config)}
    </Text>
  );
}

/** Stars fill up to the one that is picked. A face stands on its own. */
function MarkRow({
  labelledBy,
  onPick,
  question,
  value,
  values,
}: Omit<FieldProps, "onChange"> & { values: readonly number[] }) {
  const isStars = question.config?.ratingStyle === "star";
  const picked = typeof value === "number" ? value : null;
  return (
    <fieldset
      aria-labelledby={labelledBy}
      className="-mx-2 flex flex-wrap gap-1"
    >
      {values.map((option) => {
        const isLit = isStars
          ? picked !== null && option <= picked
          : picked === option;
        return (
          <button
            aria-label={`${option} of ${values.at(-1)}`}
            aria-pressed={picked === option}
            className={cn(
              "hover:bg-hover grid size-14 cursor-pointer place-items-center rounded-xl",
              PRESS,
              !isStars && picked !== null && !isLit && "opacity-50 grayscale"
            )}
            key={option}
            onClick={() => onPick(option)}
            type="button"
          >
            <RatingMark isLit={isLit} option={option} question={question} />
          </button>
        );
      })}
    </fieldset>
  );
}

const rangeOf = (question: SurveyQuestion) => {
  if (question.type === "nps") {
    return {
      max: NPS_MAX,
      maxLabel: question.config?.maxLabel ?? "Extremely likely",
      min: NPS_MIN,
      minLabel: question.config?.minLabel ?? "Not at all likely",
    };
  }
  const { config } = question;
  return {
    ...ratingRange(config),
    maxLabel: config?.maxLabel,
    minLabel: config?.minLabel,
  };
};

const styleOf = ({ config, type }: SurveyQuestion): RatingStyle =>
  type === "nps" ? "number" : (config?.ratingStyle ?? "number");

/** From one end to the other, with a word for each end. */
export function ScaleField(props: FieldProps) {
  const { question } = props;
  const { max, maxLabel, min, minLabel } = rangeOf(question);
  const values = valuesBetween(min, max);
  const isRail = styleOf(question) === "number";
  return (
    <div className={cn("flex flex-col gap-2.5", !isRail && "w-fit max-w-full")}>
      {isRail ? (
        <NumberRail {...props} values={values} />
      ) : (
        <MarkRow {...props} values={values} />
      )}
      {minLabel || maxLabel ? (
        <div className="flex justify-between gap-6">
          <Text as="span" size="label" tone="muted">
            {minLabel}
          </Text>
          <Text as="span" className="text-end" size="label" tone="muted">
            {maxLabel}
          </Text>
        </div>
      ) : null}
    </div>
  );
}
