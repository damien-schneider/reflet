import type { AnswerValue, SurveyQuestion } from "@reflet/survey-core";

export interface OtherChoice {
  selected: boolean;
  text: string;
}

/** Where a question stands when the respondent acts on it. */
export interface Current {
  answer: AnswerValue | undefined;
  other: OtherChoice;
  question: SurveyQuestion;
}

export interface Selection {
  answer: AnswerValue | undefined;
  autoAdvance: boolean;
  other: OtherChoice;
}

export const NO_OTHER: OtherChoice = { selected: false, text: "" };

export const isChoiceSelected = (
  answer: AnswerValue | undefined,
  choice: string
): boolean =>
  Array.isArray(answer) ? answer.includes(choice) : answer === choice;

const listedChoices = (question: SurveyQuestion): string[] =>
  question.config?.choices ?? [];

/** Recovers the "Other" text when the respondent comes back to an answered question. */
export const otherFromAnswer = (
  question: SurveyQuestion,
  answer: AnswerValue | undefined
): OtherChoice => {
  if (!question.config?.allowOther) {
    return NO_OTHER;
  }
  const listed = listedChoices(question);
  const values = Array.isArray(answer) ? answer : [answer];
  const typed = values.find(
    (value): value is string =>
      typeof value === "string" && value !== "" && !listed.includes(value)
  );
  return typed === undefined ? NO_OTHER : { selected: true, text: typed };
};

const choiceAnswer = (
  question: SurveyQuestion,
  picked: string[],
  other: OtherChoice
): AnswerValue | undefined => {
  const otherText = other.selected ? other.text.trim() : "";
  if (question.type === "multiple_choice") {
    const values = otherText ? [...picked, otherText] : picked;
    return values.length > 0 ? values : undefined;
  }
  if (other.selected) {
    return otherText || undefined;
  }
  return picked[0];
};

const pickedChoices = (
  question: SurveyQuestion,
  answer: AnswerValue | undefined
): string[] =>
  listedChoices(question).filter((choice) => isChoiceSelected(answer, choice));

const toggleChoice = (
  { answer, other, question }: Current,
  choice: string
): Selection => {
  if (question.type !== "multiple_choice") {
    return {
      answer: choice,
      autoAdvance: !question.config?.allowOther,
      other: { ...other, selected: false },
    };
  }
  const picked = pickedChoices(question, answer);
  const next = picked.includes(choice)
    ? picked.filter((value) => value !== choice)
    : listedChoices(question).filter(
        (value) => value === choice || picked.includes(value)
      );
  return {
    answer: choiceAnswer(question, next, other),
    autoAdvance: false,
    other,
  };
};

const toggleOther = ({ answer, other, question }: Current): Selection => {
  const isMultiple = question.type === "multiple_choice";
  const nextOther = {
    ...other,
    selected: isMultiple ? !other.selected : true,
  };
  const picked = isMultiple ? pickedChoices(question, answer) : [];
  return {
    answer: choiceAnswer(question, picked, nextOther),
    autoAdvance: false,
    other: nextOther,
  };
};

/** Turns a click on an option (`data-select` / `data-value`) into the question's answer. */
export const selectOption = (
  current: Current,
  option: { kind: string; value: string }
): Selection | null => {
  const { other, question } = current;
  switch (option.kind) {
    case "scale":
      return { answer: Number(option.value), autoAdvance: true, other };
    case "boolean":
      return { answer: option.value === "true", autoAdvance: true, other };
    case "choice": {
      const choice = listedChoices(question)[Number(option.value)];
      return choice === undefined ? null : toggleChoice(current, choice);
    }
    case "other":
      return toggleOther(current);
    default:
      return null;
  }
};

export const typeOther = (
  question: SurveyQuestion,
  answer: AnswerValue | undefined,
  text: string
): Selection => {
  const nextOther = { selected: true, text };
  const picked =
    question.type === "multiple_choice" ? pickedChoices(question, answer) : [];
  return {
    answer: choiceAnswer(question, picked, nextOther),
    autoAdvance: false,
    other: nextOther,
  };
};
