"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { GitBranch } from "@phosphor-icons/react";
import type { FlowIssue } from "@reflet/survey-core";
import { takesAnswer } from "@reflet/survey-core";
import { useId } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { RuleRow } from "@/features/surveys/components/editor/logic/rule-row";
import { TargetSelect } from "@/features/surveys/components/editor/logic/target-select";
import type { QuestionPatch } from "@/features/surveys/hooks/editor/steps/use-update-question";
import type { TargetScope } from "@/features/surveys/lib/flow/editing/targets";
import {
  firstDetour,
  followingTarget,
  targetKey,
  targetOptionsFor,
} from "@/features/surveys/lib/flow/editing/targets";
import { newRule } from "@/features/surveys/lib/flow/rules";
import type { QuestionRule, SurveyQuestion } from "@/store/surveys";

const FOLLOWING_KEY = "following";

interface LogicSectionProps extends TargetScope {
  focusedRuleId?: string;
  issues?: readonly FlowIssue[];
  onSave: (patch: QuestionPatch) => void;
  question: SurveyQuestion;
}

/** Where people go from here, by what they answered. */
export function LogicSection({
  endings,
  focusedRuleId,
  issues = [],
  onSave,
  question,
  questions,
}: LogicSectionProps) {
  const headingId = useId();
  const rules = question.logic ?? [];
  const canBranch = takesAnswer(question.type);
  const scope = { endings, questions };
  const targetOptions = targetOptionsFor(question, scope);
  const following = followingTarget(question, scope);
  const followingOption = targetOptions.find(
    ({ key }) => key === targetKey(following)
  );

  const saveRules = (logic: QuestionRule[]) => onSave({ logic });
  const addRule = () => {
    const target = firstDetour(targetOptions, following);
    if (target) {
      saveRules([...rules, newRule(question, target)]);
    }
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <SectionHead
        as="h3"
        hint={
          canBranch
            ? "Ask what fits the answer. The first branch that matches wins."
            : "A statement has no answer, so everybody goes on together."
        }
        id={headingId}
        title="What happens next"
      />
      {canBranch && rules.length > 0 ? (
        <ol aria-label="Branches" className="flex flex-col gap-2">
          {rules.map((rule, index) => (
            <RuleRow
              isFocused={rule.id === focusedRuleId}
              issue={issues.find(({ ruleId }) => ruleId === rule.id)?.message}
              key={rule.id}
              number={index + 1}
              onChange={(changed) =>
                saveRules(rules.map((r) => (r.id === rule.id ? changed : r)))
              }
              onRemove={() => saveRules(rules.filter((r) => r.id !== rule.id))}
              question={question}
              rule={rule}
              targetOptions={targetOptions}
            />
          ))}
        </ol>
      ) : null}
      {canBranch ? (
        <Button className="self-start" onClick={addRule} variant="surface">
          <GitBranch aria-hidden="true" />
          Add a branch
        </Button>
      ) : null}
      <TargetSelect
        fallback={{
          key: FOLLOWING_KEY,
          label: `Next: ${followingOption?.label ?? "the end"}`,
        }}
        label={rules.length > 0 ? "Everyone else goes to" : "Everyone goes to"}
        onChange={(option) => onSave({ next: option ? option.target : null })}
        options={targetOptions}
        value={question.next ? targetKey(question.next) : FOLLOWING_KEY}
      />
    </section>
  );
}
