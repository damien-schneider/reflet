import type { AnswerValue, SurveyQuestion } from "@reflet/survey-core";
import {
  MAX_OTHER_CHOICE_CHARS,
  NPS_MAX,
  NPS_MIN,
  ratingFace,
  ratingRange,
  textMaxChars,
} from "@reflet/survey-core";
import type { Markup } from "@reflet/widget-core/dom/markup";
import { html, NOTHING, trusted } from "@reflet/widget-core/dom/markup";
import { checkIcon } from "@reflet/widget-core/icons/icons";
import type { OtherChoice } from "./selection";
import { isChoiceSelected } from "./selection";

export const QUESTION_ID = "survey-question";
const PLACEHOLDER = "Type your answer";
const OTHER_LABEL = "Other";

const STAR_ICON = trusted(
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.83 5.74 6.33.92-4.58 4.46 1.08 6.3L12 17.25l-5.66 2.97 1.08-6.3L2.84 9.46l6.33-.92z"/></svg>'
);

interface Field {
  answer: AnswerValue | undefined;
  other: OtherChoice;
  question: SurveyQuestion;
}

const valuesBetween = (min: number, max: number): number[] =>
  Array.from(
    { length: Math.max(0, max - min + 1) },
    (_, offset) => min + offset
  );

const renderLabels = (min = "", max = ""): Markup | null =>
  min || max
    ? html`<div class="rfs-scale-labels" aria-hidden="true"><span>${min}</span><span>${max}</span></div>`
    : null;

interface Scale {
  answer: AnswerValue | undefined;
  max: number;
  render: (value: number) => Markup | number | string;
  style: "emoji" | "nps" | "number" | "star";
  values: number[];
}

const renderScale = ({ answer, max, render, style, values }: Scale): Markup =>
  html`<div class="rfs-scale" data-style="${style}" role="radiogroup" aria-labelledby="${QUESTION_ID}" data-roving>${values.map(
    (value) =>
      html`<button type="button" role="radio" class="rfs-scale-option" aria-checked="${String(answer === value)}" aria-label="${value} out of ${max}" data-lit="${String(typeof answer === "number" && value <= answer)}" data-select="scale" data-value="${value}">${render(value)}</button>`
  )}</div>`;

const renderRating = ({ answer, question }: Field): Markup => {
  const { config } = question;
  const { max, min } = ratingRange(config);
  const style = config?.ratingStyle ?? "number";
  const faces = {
    emoji: (value: number) => ratingFace(value, config),
    number: (value: number) => value,
    star: () => STAR_ICON,
  };
  return html`${renderScale({
    answer,
    max,
    render: faces[style],
    style,
    values: valuesBetween(min, max),
  })}${renderLabels(config?.minLabel, config?.maxLabel)}`;
};

const renderNps = ({ answer, question }: Field): Markup =>
  html`${renderScale({
    answer,
    max: NPS_MAX,
    render: (value) => value,
    style: "nps",
    values: valuesBetween(NPS_MIN, NPS_MAX),
  })}${renderLabels(
    question.config?.minLabel ?? "Not likely",
    question.config?.maxLabel ?? "Very likely"
  )}`;

const renderBoolean = ({ answer }: Field): Markup =>
  html`<div class="rfs-boolean" role="radiogroup" aria-labelledby="${QUESTION_ID}" data-roving>${[
    true,
    false,
  ].map(
    (value) =>
      html`<button type="button" role="radio" class="rfs-choice" aria-checked="${String(answer === value)}" data-select="boolean" data-value="${String(value)}">${value ? "Yes" : "No"}</button>`
  )}</div>`;

const renderText = ({ answer, question }: Field): Markup => {
  const maxChars = textMaxChars(question.config);
  const text = typeof answer === "string" ? answer : "";
  return html`<div class="rfs-input-wrap"><textarea class="rfs-input" rows="3" placeholder="${question.config?.placeholder ?? PLACEHOLDER}" maxlength="${maxChars}" aria-labelledby="${QUESTION_ID}" aria-describedby="survey-counter" data-autofocus>${text}</textarea><span class="rfs-counter" id="survey-counter">${text.length}/${maxChars}</span></div>`;
};

const renderChoices = ({ answer, other, question }: Field): Markup => {
  const isMultiple = question.type === "multiple_choice";
  const choices = question.config?.choices ?? [];
  const hasOther = question.config?.allowOther === true;
  const option = (kind: "choice" | "other", index: number, label: string) => {
    const isChecked =
      kind === "other" ? other.selected : isChoiceSelected(answer, label);
    return html`<button type="button" role="${isMultiple ? "checkbox" : "radio"}" class="rfs-choice" aria-checked="${String(isChecked)}" data-select="${kind}" data-value="${index}"><span class="rfs-indicator" data-shape="${isMultiple ? "square" : "round"}">${checkIcon}</span><span>${label}</span></button>`;
  };
  return html`<div class="rfs-choices" role="${isMultiple ? "group" : "radiogroup"}" aria-labelledby="${QUESTION_ID}" ${!isMultiple && "data-roving"}>${choices.map((choice, index) => option("choice", index, choice))}${hasOther && option("other", choices.length, OTHER_LABEL)}</div>${
    hasOther &&
    html`<input type="text" class="rfs-input" maxlength="${MAX_OTHER_CHOICE_CHARS}" placeholder="${PLACEHOLDER}" aria-label="Other answer" value="${other.text}" data-other-answer ${!other.selected && "hidden"}>`
  }`;
};

/** The control that answers a question. A statement has none. */
export const renderField = (field: Field): Markup => {
  switch (field.question.type) {
    case "rating":
      return renderRating(field);
    case "nps":
      return renderNps(field);
    case "boolean":
      return renderBoolean(field);
    case "text":
      return renderText(field);
    case "single_choice":
    case "multiple_choice":
      return renderChoices(field);
    default:
      return NOTHING;
  }
};
