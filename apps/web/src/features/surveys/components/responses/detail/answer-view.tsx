import { Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react/ssr";
import type { AnswerValue } from "@reflet/survey-core";
import { NPS_MAX, ratingFace, ratingRange } from "@reflet/survey-core";
import type { ReactNode } from "react";
import { StepFigure } from "@/features/surveys/components/path/step-figure";
import { StarRow } from "@/features/surveys/components/results/visuals/scale-visual";
import type { ResponseStep } from "@/features/surveys/lib/responses/response-types";
import {
  answerWords,
  noAnswerWords,
  npsGroup,
} from "@/features/surveys/lib/responses/response-words";

function OutOf({
  children,
  figure,
  max,
}: {
  children?: ReactNode;
  figure: ReactNode;
  max: number;
}) {
  return (
    <p className="flex items-baseline gap-2">
      <StepFigure size="small">{figure}</StepFigure>
      <Text as="span" numeric size="label" tone="muted">
        of {max}
      </Text>
      {children ? (
        <Text as="span" size="label" tone="muted">
          {children}
        </Text>
      ) : null}
    </p>
  );
}

function RatingAnswer({
  config,
  value,
}: Pick<ResponseStep, "config"> & { value: number }) {
  const { max, min } = ratingRange(config);
  const ends = new Map([
    [min, config?.minLabel],
    [max, config?.maxLabel],
  ]);
  const endLabel = ends.get(value);
  if (config?.ratingStyle === "star") {
    return (
      <p className="flex items-center gap-2.5">
        <StarRow max={max} value={value} />
        <Text as="span" numeric size="label" tone="muted">
          {value} of {max}
        </Text>
      </p>
    );
  }
  if (config?.ratingStyle === "emoji") {
    return (
      <p className="flex items-baseline gap-2">
        <Text aria-hidden="true" as="span" size="heading-2">
          {ratingFace(value, config)}
        </Text>
        <Text as="span" numeric size="label" tone="muted">
          {value} of {max}
        </Text>
      </p>
    );
  }
  return (
    <OutOf figure={value} max={max}>
      {endLabel}
    </OutOf>
  );
}

function PickedChoices({ choices }: { choices: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {choices.map((choice) => (
        <li className="flex items-start gap-2" key={choice}>
          <span className="flex h-6 shrink-0 items-center">
            <Check
              aria-hidden="true"
              className="text-olive size-3.5"
              weight="bold"
            />
          </span>
          <Text
            as="span"
            className="min-w-0 wrap-anywhere"
            size="body-lg"
            tone="foreground"
          >
            {choice}
          </Text>
        </li>
      ))}
    </ul>
  );
}

function GivenAnswer({
  step: { config, questionType },
  value,
}: {
  step: ResponseStep;
  value: AnswerValue;
}) {
  if (Array.isArray(value)) {
    return <PickedChoices choices={value} />;
  }
  if (typeof value === "number") {
    return questionType === "nps" ? (
      <OutOf figure={value} max={NPS_MAX}>
        {npsGroup(value)}
      </OutOf>
    ) : (
      <RatingAnswer config={config} value={value} />
    );
  }
  return (
    <Text
      as={questionType === "text" ? "blockquote" : "p"}
      className="text-pretty wrap-anywhere whitespace-pre-wrap"
      size="body-lg"
      tone="foreground"
    >
      {answerWords({ config, type: questionType, value })}
    </Text>
  );
}

/** What this person answered, or why there is no answer. */
export function AnswerView({ step }: { step: ResponseStep }) {
  if (step.value === null || step.outcome !== "answered") {
    return (
      <Text as="p" size="label" tone="muted">
        {noAnswerWords(step)}
      </Text>
    );
  }
  return <GivenAnswer step={step} value={step.value} />;
}
