"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { ReactFlowProvider } from "@xyflow/react";
import { useQuery } from "convex/react";
import { useAtom } from "jotai";
import type { ComponentProps } from "react";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { EditorBar } from "@/features/surveys/components/editor/bar/editor-bar";
import { FirstStep } from "@/features/surveys/components/editor/canvas/first-step";
import { FlowCanvas } from "@/features/surveys/components/editor/canvas/flow-canvas";
import { EditorPanes } from "@/features/surveys/components/editor/editor-panes";
import { StepInspector } from "@/features/surveys/components/editor/inspector/step-inspector";
import { StepsOutline } from "@/features/surveys/components/editor/outline/steps-outline";
import { PreviewRun } from "@/features/surveys/components/editor/preview/preview-run";
import type { StepDeletion } from "@/features/surveys/hooks/editor/steps/use-delete-step";
import { useDeleteStep } from "@/features/surveys/hooks/editor/steps/use-delete-step";
import { useFocusFollowsStep } from "@/features/surveys/hooks/editor/use-focus-follows-step";
import { useSettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import {
  useSelectedStep,
  useSelectStep,
} from "@/features/surveys/hooks/editor/use-step-selection";
import type { FlowModel, FlowSurvey } from "@/features/surveys/lib/flow/model";
import { buildFlowModel } from "@/features/surveys/lib/flow/model";
import type { FlowStepRef } from "@/store/surveys";
import { flowPreviewOpenAtom } from "@/store/surveys";

/** Somebody else may have deleted the open step. */
const isStillThere = (model: FlowModel, step: FlowStepRef): boolean => {
  if (step.kind === "start") {
    return true;
  }
  return step.kind === "ending"
    ? model.endings.some(({ id }) => id === step.endingId)
    : model.questions.some(({ _id }) => _id === step.questionId);
};

function DeleteStepDialog({ cancel, confirm, pending }: StepDeletion) {
  return (
    <DestructiveConfirmDialog
      confirmLabel={
        pending?.kind === "ending" ? "Delete ending" : "Delete step"
      }
      description={pending?.warning}
      onConfirm={confirm}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          cancel();
        }
      }}
      open={pending !== null}
      title={`Delete “${pending?.name ?? ""}”?`}
    />
  );
}

interface SurveyEditorProps {
  orgSlug: string;
  survey: FlowSurvey;
}

function useEditorModel(survey: FlowSurvey): FlowModel {
  const analytics = useQuery(
    api.surveys.analytics.getAnalytics,
    survey.responseCount > 0 ? { surveyId: survey._id } : "skip"
  );
  return buildFlowModel(survey, analytics);
}

function SurveyMap(props: ComponentProps<typeof FlowCanvas>) {
  return props.model.questions.length > 0 ? (
    <FlowCanvas {...props} />
  ) : (
    <FirstStep survey={props.model.survey} />
  );
}

/** The list of steps, the map of the survey, and the step that is open. */
export function SurveyEditor({ orgSlug, survey }: SurveyEditorProps) {
  const model = useEditorModel(survey);
  const settings = useSettingsForm(survey);
  const deletion = useDeleteStep(model);
  const selectStep = useSelectStep();
  const selected = useSelectedStep();
  const selection = selected && isStillThere(model, selected) ? selected : null;
  const hasCanvas = useMinWidth("lg");
  const [isPreviewOpen, setIsPreviewOpen] = useAtom(flowPreviewOpenAtom);
  const follow = useFocusFollowsStep({ isPreviewOpen, model, selection });

  return (
    <div
      className="bg-background flex min-h-0 min-w-0 flex-1 flex-col"
      {...follow}
    >
      <h1 className="sr-only">Edit {survey.title}</h1>
      <div className="border-line relative shrink-0 border-b">
        <EditorBar model={model} orgSlug={orgSlug} settings={settings} />
      </div>
      <ReactFlowProvider>
        <EditorPanes
          canvas={
            <SurveyMap
              deletion={deletion}
              model={model}
              selection={selection}
            />
          }
          hasCanvas={hasCanvas}
          inspector={
            selection ? (
              <StepInspector
                deletion={deletion}
                isPage={!hasCanvas}
                model={model}
                onClose={() => selectStep(null)}
                settings={settings}
                step={selection}
              />
            ) : null
          }
          outline={
            <StepsOutline
              hasUnsavedSettings={settings.isDirty}
              model={model}
              selection={selection}
            />
          }
          preview={
            isPreviewOpen && model.questions.length > 0 ? (
              <PreviewRun
                onClose={() => setIsPreviewOpen(false)}
                survey={survey}
              />
            ) : null
          }
        />
      </ReactFlowProvider>
      <DeleteStepDialog {...deletion} />
    </div>
  );
}
