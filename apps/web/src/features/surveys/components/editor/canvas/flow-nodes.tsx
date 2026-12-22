"use client";

import { Flag, Lightning } from "@phosphor-icons/react";
import type { NodeProps } from "@xyflow/react";
import { NodeCard } from "@/features/surveys/components/editor/canvas/node-card";
import { IssueMark } from "@/features/surveys/components/editor/issue-mark";
import type {
  EndingFlowNode,
  QuestionFlowNode,
  StartFlowNode,
} from "@/features/surveys/lib/flow/map/elements";
import { endingName, stepName } from "@/features/surveys/lib/flow/map/elements";
import {
  finishedWords,
  reachWords,
  startedWords,
} from "@/features/surveys/lib/flow/reach-words";
import { QUESTION_TYPE_ICONS } from "@/features/surveys/lib/question-type-icons";
import { kindLine } from "@/features/surveys/lib/results/step-summary";
import { showingSentence } from "@/features/surveys/lib/settings/audience-sentence";
import { toSettingsDraft } from "@/features/surveys/lib/settings/settings-draft";

export function StartNode({ data, selected }: NodeProps<StartFlowNode>) {
  return (
    <NodeCard
      handles={{ in: false, out: true }}
      icon={Lightning}
      isConnectable={false}
      isSelected={selected}
      kind="Start"
      stat={startedWords(data.started)}
      title={showingSentence(toSettingsDraft(data.survey))}
    />
  );
}

export function QuestionNode({
  data: { issues, number, question, stats },
  isConnectable,
  selected,
}: NodeProps<QuestionFlowNode>) {
  return (
    <NodeCard
      handles={{ in: true, out: true }}
      icon={QUESTION_TYPE_ICONS[question.type]}
      isConnectable={isConnectable}
      isSelected={selected}
      kind={`${number} · ${kindLine(question)}`}
      mark={<IssueMark issues={issues} />}
      stat={reachWords(stats)}
      title={stepName(question)}
    />
  );
}

export function EndingNode({
  data,
  isConnectable,
  selected,
}: NodeProps<EndingFlowNode>) {
  return (
    <NodeCard
      handles={{ in: true, out: false }}
      icon={Flag}
      isConnectable={isConnectable}
      isSelected={selected}
      kind="Ending"
      stat={finishedWords(data.finished)}
      title={endingName(data.ending)}
    />
  );
}
