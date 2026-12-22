import type {
  FlowTarget,
  LogicOperator,
  LogicRule,
  QuestionConfig,
  QuestionType,
  RuleValue,
} from "@reflet/survey-core";
import {
  NPS_DETRACTOR_MAX,
  NPS_MAX,
  NPS_MIN,
  NPS_PROMOTER_MIN,
  OPERATORS_BY_TYPE,
  operatorTakesValue,
  ratingRange,
} from "@reflet/survey-core";

interface RuleSubject {
  config?: QuestionConfig;
  type: QuestionType;
}

const SCORE_SUBJECT = { nps: "Score", rating: "Rating" } as const;

const MISSING_VALUE = "…";

const quoted = (value: RuleValue | undefined) =>
  value === undefined || value === "" ? MISSING_VALUE : `“${String(value)}”`;

export const scaleRange = (question: RuleSubject) =>
  question.type === "nps"
    ? { max: NPS_MAX, min: NPS_MIN }
    : ratingRange(question.config);

/** "6 or less" reads faster than "< 7", and says which answers are in. */
const scoreWords = (
  { operator, value }: Pick<LogicRule, "operator" | "value">,
  { max, min }: { max: number; min: number }
): string => {
  if (typeof value !== "number") {
    return MISSING_VALUE;
  }
  if (operator === "less_than") {
    return value > min ? `${value - 1} or less` : `under ${value}`;
  }
  if (operator === "greater_than") {
    return value < max ? `${value + 1} or more` : `over ${value}`;
  }
  return operator === "not_equals" ? `not ${value}` : String(value);
};

/** The condition of a rule in plain words, as shown on the canvas. */
export const describeRule = (
  rule: Pick<LogicRule, "operator" | "value">,
  question: RuleSubject
): string => {
  if (rule.operator === "answered") {
    return "Answered";
  }
  if (rule.operator === "skipped") {
    return "Skipped";
  }
  if (question.type === "nps" || question.type === "rating") {
    return `${SCORE_SUBJECT[question.type]} ${scoreWords(rule, scaleRange(question))}`;
  }
  if (question.type === "boolean") {
    if (typeof rule.value !== "boolean") {
      return `Answered ${MISSING_VALUE}`;
    }
    return rule.value ? "Answered “Yes”" : "Answered “No”";
  }
  if (question.type === "text") {
    return `Mentions ${quoted(rule.value)}`;
  }
  return rule.operator === "not_equals"
    ? `Didn’t pick ${quoted(rule.value)}`
    : `Picked ${quoted(rule.value)}`;
};

const NUMERIC_OPERATOR_LABELS: Record<LogicOperator, string> = {
  answered: "is answered",
  equals: "is",
  greater_than: "is more than",
  includes: "includes",
  less_than: "is less than",
  not_equals: "is not",
  skipped: "is skipped",
};

/** Operator wording for the inspector's “If answer …” sentence. */
export const operatorLabel = (
  type: QuestionType,
  operator: LogicOperator
): string => {
  if (operator === "includes") {
    return type === "text" ? "contains" : "includes";
  }
  return NUMERIC_OPERATOR_LABELS[operator];
};

export interface RuleValueOption {
  label: string;
  value: RuleValue;
}

/** The values a rule may compare against, or `null` when the value is free text. */
export const ruleValueOptions = (
  question: RuleSubject
): RuleValueOption[] | null => {
  if (question.type === "nps" || question.type === "rating") {
    const { max, min } = scaleRange(question);
    return Array.from({ length: Math.max(0, max - min + 1) }, (_, index) => ({
      label: String(min + index),
      value: min + index,
    }));
  }
  if (question.type === "boolean") {
    return [
      { label: "Yes", value: true },
      { label: "No", value: false },
    ];
  }
  if (
    question.type === "single_choice" ||
    question.type === "multiple_choice"
  ) {
    return (question.config?.choices ?? []).map((choice) => ({
      label: choice,
      value: choice,
    }));
  }
  return null;
};

/** A value that keeps the rule valid after its operator changes. */
export const defaultRuleValue = (
  question: RuleSubject,
  operator: LogicOperator
): RuleValue | undefined => {
  if (!operatorTakesValue(operator)) {
    return undefined;
  }
  const options = ruleValueOptions(question);
  if (options === null) {
    return "";
  }
  return options[0]?.value;
};

export const createRuleId = (): string => crypto.randomUUID();

type Condition = Pick<LogicRule, "operator" | "value">;

/** The splits people make first: unhappy, then happy; each choice in turn. */
const usefulConditions = (question: RuleSubject): Condition[] => {
  if (question.type === "nps") {
    return [
      { operator: "less_than", value: NPS_DETRACTOR_MAX + 1 },
      { operator: "greater_than", value: NPS_PROMOTER_MIN - 1 },
    ];
  }
  if (question.type === "rating") {
    const { max, min } = ratingRange(question.config);
    const middle = Math.round((min + max) / 2);
    return [
      { operator: "less_than", value: middle },
      { operator: "greater_than", value: middle },
    ];
  }
  if (question.type === "text") {
    return [{ operator: "includes", value: "" }, { operator: "skipped" }];
  }
  const operator = OPERATORS_BY_TYPE[question.type][0] ?? "answered";
  return (ruleValueOptions(question) ?? []).map(({ value }) => ({
    operator,
    value,
  }));
};

const isSameCondition = (one: Condition, other: Condition): boolean =>
  one.operator === other.operator && one.value === other.value;

/** A rule to start from: the first useful split the question doesn't have yet. */
export const newRule = <QuestionId extends string>(
  question: RuleSubject & { logic?: readonly Condition[] },
  target: FlowTarget<QuestionId>
): LogicRule<QuestionId> => {
  const useful = usefulConditions(question);
  const taken = question.logic ?? [];
  const condition = useful.find(
    (candidate) => !taken.some((rule) => isSameCondition(rule, candidate))
  ) ??
    useful[0] ?? { operator: "answered" };
  return { ...condition, id: createRuleId(), target };
};
