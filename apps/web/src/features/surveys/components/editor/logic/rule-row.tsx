"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { NativeSelect } from "@ctrl-ui/react/ui/native-select";
import { Text } from "@ctrl-ui/react/ui/typography";
import { X } from "@phosphor-icons/react";
import type { LogicOperator } from "@reflet/survey-core";
import { OPERATORS_BY_TYPE, operatorTakesValue } from "@reflet/survey-core";
import { useEffect, useRef } from "react";
import { RuleValueField } from "@/features/surveys/components/editor/logic/rule-value-field";
import { TargetSelect } from "@/features/surveys/components/editor/logic/target-select";
import type { TargetOption } from "@/features/surveys/lib/flow/editing/targets";
import { targetKey } from "@/features/surveys/lib/flow/editing/targets";
import {
  defaultRuleValue,
  operatorLabel,
  ruleValueOptions,
} from "@/features/surveys/lib/flow/rules";
import type { QuestionRule, SurveyQuestion } from "@/store/surveys";

interface RuleRowProps {
  /** Its line on the canvas was picked: the cursor goes to it. */
  isFocused: boolean;
  issue?: string;
  number: number;
  onChange: (rule: QuestionRule) => void;
  onRemove: () => void;
  question: SurveyQuestion;
  rule: QuestionRule;
  targetOptions: readonly TargetOption[];
}

/** Keeps the value when the new condition can use it. */
const withOperator = (
  question: SurveyQuestion,
  rule: QuestionRule,
  operator: LogicOperator
): QuestionRule => {
  const { value: previous, ...rest } = rule;
  const isKept =
    operatorTakesValue(operator) && operatorTakesValue(rule.operator);
  const value = isKept ? previous : defaultRuleValue(question, operator);
  return { ...rest, operator, ...(value === undefined ? {} : { value }) };
};

function Condition({
  isFocused,
  name,
  onChange,
  question,
  rule,
}: Pick<RuleRowProps, "isFocused" | "onChange" | "question" | "rule"> & {
  name: string;
}) {
  const operatorRef = useRef<HTMLSelectElement>(null);
  const operators = OPERATORS_BY_TYPE[question.type];
  const takesValue = operatorTakesValue(rule.operator);

  useEffect(() => {
    if (isFocused) {
      operatorRef.current?.scrollIntoView({ block: "nearest" });
      operatorRef.current?.focus();
    }
  }, [isFocused]);

  return (
    <div className={cn("grid gap-2", takesValue && "grid-cols-2")}>
      <NativeSelect
        aria-label={`Condition for ${name}`}
        className="min-w-0"
        onChange={(event) => {
          const operator = operators.find((o) => o === event.target.value);
          if (operator) {
            onChange(withOperator(question, rule, operator));
          }
        }}
        ref={operatorRef}
        value={rule.operator}
      >
        {operators.map((operator) => (
          <option key={operator} value={operator}>
            {operatorLabel(question.type, operator)}
          </option>
        ))}
      </NativeSelect>
      {takesValue ? (
        <RuleValueField
          label={`Value for ${name}`}
          onChange={(value) => onChange({ ...rule, value })}
          options={ruleValueOptions(question)}
          value={rule.value}
        />
      ) : null}
    </div>
  );
}

/** One branch, read as a sentence: if the answer is …, go to …. */
export function RuleRow({
  isFocused,
  issue,
  number,
  onChange,
  onRemove,
  question,
  rule,
  targetOptions,
}: RuleRowProps) {
  const name = `branch ${number}`;
  return (
    <li className="bg-well flex flex-col gap-3 rounded-lg p-3">
      <div className="flex flex-col gap-1.5">
        <div className="-my-1 flex items-center justify-between gap-2">
          <Text as="span" size="label" weight="medium">
            If the answer
          </Text>
          <Button
            aria-label={`Remove ${name}`}
            iconOnly
            onClick={onRemove}
            size="xs"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        <Condition
          isFocused={isFocused}
          name={name}
          onChange={onChange}
          question={question}
          rule={rule}
        />
      </div>
      <TargetSelect
        label="Go to"
        onChange={(option) =>
          option ? onChange({ ...rule, target: option.target }) : undefined
        }
        options={targetOptions}
        value={targetKey(rule.target)}
      />
      {issue ? (
        <Text as="p" size="label" tone="danger">
          {issue}
        </Text>
      ) : null}
    </li>
  );
}
