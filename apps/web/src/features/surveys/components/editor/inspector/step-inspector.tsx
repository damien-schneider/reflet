"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { FieldSet } from "@ctrl-ui/react/ui/field";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { ArrowLeft, Lightning, X } from "@phosphor-icons/react";
import type { ReactNode, Ref } from "react";
import { useRef } from "react";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { EndingInspector } from "@/features/surveys/components/editor/inspector/ending-inspector";
import { QuestionInspector } from "@/features/surveys/components/editor/inspector/question-inspector";
import { StepMenu } from "@/features/surveys/components/editor/inspector/step-menu";
import { SaveFoot } from "@/features/surveys/components/editor/start/save-foot";
import { StartInspector } from "@/features/surveys/components/editor/start/start-inspector";
import type { StepBadgeValue } from "@/features/surveys/components/path/survey-step";
import { StepBadge } from "@/features/surveys/components/path/survey-step";
import type { StepDeletion } from "@/features/surveys/hooks/editor/steps/use-delete-step";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import { nodeIdOf } from "@/features/surveys/lib/flow/map/elements";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import { useFocusHeir } from "@/hooks/use-focus-heir";
import type { FlowStepRef } from "@/store/surveys";

interface StepInspectorProps {
  deletion: StepDeletion;
  /** Closes the pane, or goes back to the steps on a small screen. */
  isPage: boolean;
  model: FlowModel;
  onClose: () => void;
  settings: SettingsForm;
  step: FlowStepRef;
}

interface InspectorView {
  badge: StepBadgeValue | "start";
  body: ReactNode;
  title: string;
}

/** Nothing when the step has just been deleted, here or by somebody else. */
const viewOf = ({
  model,
  settings,
  step,
}: Pick<
  StepInspectorProps,
  "model" | "settings" | "step"
>): InspectorView | null => {
  if (step.kind === "start") {
    return {
      badge: "start",
      body: <StartInspector settings={settings} surveyId={model.survey._id} />,
      title: "Start",
    };
  }
  if (step.kind === "ending") {
    const ending = model.endings.find(({ id }) => id === step.endingId);
    return ending
      ? {
          badge: "ending",
          body: (
            <EndingInspector ending={ending} key={ending.id} model={model} />
          ),
          title: "Ending",
        }
      : null;
  }
  const index = model.questions.findIndex((q) => q._id === step.questionId);
  const question = model.questions[index];
  return question
    ? {
        badge: index + 1,
        body: (
          <QuestionInspector
            focusedRuleId={step.ruleId}
            isNew={step.isNew}
            key={question._id}
            model={model}
            question={question}
          />
        ),
        title: `Step ${index + 1}`,
      }
    : null;
};

function InspectorBadge({ badge }: { badge: InspectorView["badge"] }) {
  return badge === "start" ? (
    <span className="bg-pill flex size-6.5 shrink-0 items-center justify-center rounded-full">
      <Lightning
        aria-hidden="true"
        className="text-muted-foreground size-3.5"
      />
    </span>
  ) : (
    <span aria-hidden="true">
      <StepBadge value={badge} />
    </span>
  );
}

function InspectorHead({
  deletion,
  isPage,
  model,
  onClose,
  step,
  titleRef,
  view,
}: StepInspectorProps & {
  titleRef: Ref<HTMLHeadingElement>;
  view: InspectorView;
}) {
  return (
    <div className="flex h-14 w-full items-center gap-2.5 ps-5 pe-3 max-lg:ps-3">
      {isPage ? (
        <Button
          aria-label="Back to the steps"
          iconOnly
          onClick={onClose}
          size="sm"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
      ) : null}
      <InspectorBadge badge={view.badge} />
      <Heading
        className="min-w-0 flex-1"
        data-step-head=""
        level={2}
        ref={titleRef}
        size="heading-4"
        tabIndex={-1}
      >
        {view.title}
      </Heading>
      {model.survey.canEdit && step.kind !== "start" ? (
        <StepMenu deletion={deletion} model={model} step={step} />
      ) : null}
      {isPage ? null : (
        <Button
          aria-label="Close this step"
          iconOnly
          onClick={onClose}
          size="sm"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

export function StepInspector(props: StepInspectorProps) {
  const { model, settings, step } = props;
  const view = viewOf(props);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // "Undo changes" goes away with the whole foot.
  const place = useFocusHeir(() => titleRef.current);
  if (!view) {
    return null;
  }
  return (
    <ScrollPane
      bar={<InspectorHead {...props} titleRef={titleRef} view={view} />}
      contentClassName="px-5 pt-16 pb-10"
      footer={
        step.kind === "start" ? (
          <div className="contents" {...place}>
            <SaveFoot settings={settings} />
          </div>
        ) : null
      }
      key={nodeIdOf(step)}
    >
      <FieldSet className="min-w-0" disabled={!model.survey.canEdit}>
        {view.body}
      </FieldSet>
    </ScrollPane>
  );
}
