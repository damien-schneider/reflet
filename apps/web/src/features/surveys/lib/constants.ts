import type {
  QuestionConfig,
  QuestionType,
  TriggerType,
} from "@reflet/survey-core";
import type { SurveyStatus } from "@/store/surveys";

export const STATUS_LABELS = {
  active: "Live",
  closed: "Closed",
  draft: "Draft",
  paused: "Paused",
} as const satisfies Record<SurveyStatus, string>;

export const TRIGGER_LABELS = {
  event: "When something happens",
  exit_intent: "When someone is about to leave",
  feedback_submitted: "After feedback",
  manual: "From your code",
  page_visit: "On a page",
  time_delay: "After a while on a page",
} as const satisfies Record<TriggerType, string>;

/** The moments a survey can wait for, from the least work to the most. */
export const TRIGGER_OPTIONS = [
  {
    hint: "As soon as the page opens",
    label: "On a page",
    type: "page_visit",
  },
  {
    hint: "Once people have had time to look around",
    label: "After a while on a page",
    type: "time_delay",
  },
  {
    hint: "Their pointer moves out of the page, so not on phones",
    label: "When someone is about to leave",
    type: "exit_intent",
  },
  {
    hint: "While the topic is still on their mind",
    label: "After they send feedback",
    type: "feedback_submitted",
  },
  {
    hint: "Your app sends an event, such as a finished checkout",
    label: "When something happens",
    type: "event",
  },
  {
    hint: "You open it yourself, at any moment you like",
    label: "From your code",
    type: "manual",
  },
] as const satisfies readonly {
  hint: string;
  label: string;
  type: TriggerType;
}[];

/** In the order they are offered: what teams reach for first comes first. */
export const QUESTION_KINDS = [
  { hint: "How likely to recommend, 0 to 10", label: "NPS", type: "nps" },
  { hint: "Stars, numbers or faces", label: "Rating", type: "rating" },
  { hint: "Pick one", label: "Single choice", type: "single_choice" },
  {
    hint: "Pick all that fit",
    label: "Multiple choice",
    type: "multiple_choice",
  },
  { hint: "In their own words", label: "Free text", type: "text" },
  { hint: "One tap", label: "Yes / no", type: "boolean" },
  { hint: "Something to read first", label: "Statement", type: "statement" },
] as const satisfies readonly {
  hint: string;
  label: string;
  type: QuestionType;
}[];

export function getDefaultConfig(
  type: QuestionType,
  choices?: string[]
): QuestionConfig | undefined {
  if (type === "rating") {
    return {
      maxLabel: "Excellent",
      maxValue: 5,
      minLabel: "Poor",
      minValue: 1,
    };
  }
  if (type === "nps") {
    return {
      maxLabel: "Very likely",
      maxValue: 10,
      minLabel: "Not likely",
      minValue: 0,
    };
  }
  if (type === "single_choice" || type === "multiple_choice") {
    return { choices: choices ?? ["Option 1", "Option 2", "Option 3"] };
  }
  if (type === "text") {
    return { maxLength: 1000, placeholder: "Your answer…" };
  }
  if (type === "statement") {
    return { buttonLabel: "Continue" };
  }
}

export function getDefaultTitle(type: QuestionType): string {
  const defaults: Record<QuestionType, string> = {
    boolean: "Would you recommend us to a friend?",
    multiple_choice: "Which of these apply? (Select all)",
    nps: "How likely are you to recommend us?",
    rating: "How would you rate your experience?",
    single_choice: "Which option best describes you?",
    statement: "Thanks for helping us improve",
    text: "Tell us more about your experience",
  };
  return defaults[type];
}
