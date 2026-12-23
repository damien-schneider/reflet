"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { DropdownMenuItem } from "@ctrl-ui/react/ui/dropdown-menu";
import { ChartBar, Export, Eye } from "@phosphor-icons/react";
import { useAtom, useSetAtom } from "jotai";
import Link from "next/link";
import { useRef, useState } from "react";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { TopBar } from "@/components/page/top-bar";
import { pageLink } from "@/features/dashboard/lib/navigation/page-names";
import { IssuesPopover } from "@/features/surveys/components/editor/bar/issues-popover";
import { PublishButton } from "@/features/surveys/components/editor/bar/publish-button";
import { SurveyTitle } from "@/features/surveys/components/editor/bar/survey-title";
import {
  ShareButton,
  ShareDialog,
} from "@/features/surveys/components/share/share-dialog";
import { SurveyStateMenu } from "@/features/surveys/components/shell/survey-state-menu";
import type { SettingsForm } from "@/features/surveys/hooks/editor/use-settings-form";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import type { BeforeLive } from "@/features/surveys/hooks/survey/use-survey-actions";
import {
  blockingIssues,
  startIssues,
} from "@/features/surveys/lib/flow/locate-issues";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import { useFocusHeir } from "@/hooks/use-focus-heir";
import { flowPreviewOpenAtom } from "@/store/surveys";

interface SurveyBarProps {
  model: FlowModel;
  orgSlug: string;
}

interface EditorBarProps extends SurveyBarProps {
  settings: Pick<SettingsForm, "issues" | "save">;
}

interface SurveyActionsProps extends SurveyBarProps {
  beforeLive: BeforeLive;
}

function PreviewToggle({ isDisabled }: { isDisabled: boolean }) {
  const [isOpen, setIsOpen] = useAtom(flowPreviewOpenAtom);
  return (
    <Button
      aria-label="Preview"
      aria-pressed={isOpen}
      disabled={isDisabled}
      focusableWhenDisabled
      onClick={() => setIsOpen(!isOpen)}
      variant="ghost"
    >
      <Eye aria-hidden="true" />
      <span className="max-xl:hidden">Preview</span>
    </Button>
  );
}

function ResultsLink({ model, orgSlug }: SurveyBarProps) {
  const { _id, responseCount } = model.survey;
  return responseCount > 0 ? (
    <ButtonLink
      render={<Link href={surveyLinks(orgSlug, _id).results} />}
      variant="ghost"
    >
      Results
    </ButtonLink>
  ) : null;
}

/** On a phone the state menu also holds what the bar has no room for. */
function PhoneStateMenu({ beforeLive, model, orgSlug }: SurveyActionsProps) {
  const { survey } = model;
  const [isSharing, setIsSharing] = useState(false);
  const showPreview = useSetAtom(flowPreviewOpenAtom);
  return (
    <>
      <SurveyStateMenu
        beforeLive={beforeLive}
        moreItems={
          <>
            <DropdownMenuItem
              disabled={model.questions.length === 0}
              onClick={() => showPreview(true)}
            >
              <Eye aria-hidden="true" />
              Preview
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setIsSharing(true)}>
              <Export aria-hidden="true" />
              Share
            </DropdownMenuItem>
            {survey.responseCount > 0 ? (
              <DropdownMenuItem
                render={
                  <Link href={surveyLinks(orgSlug, survey._id).results} />
                }
              >
                <ChartBar aria-hidden="true" />
                Results
              </DropdownMenuItem>
            ) : null}
          </>
        }
        orgSlug={orgSlug}
        survey={survey}
      />
      <ShareDialog
        onOpenChange={setIsSharing}
        open={isSharing}
        survey={survey}
      />
    </>
  );
}

/** What everybody finds at the end of the bar, in the order of the results. */
function SurveyActions(props: SurveyActionsProps) {
  const { beforeLive, model, orgSlug } = props;
  const hasRoom = useMinWidth("sm");
  if (!hasRoom && model.survey.canEdit) {
    return <PhoneStateMenu {...props} />;
  }
  return (
    <>
      <PreviewToggle isDisabled={model.questions.length === 0} />
      {hasRoom ? <ResultsLink model={model} orgSlug={orgSlug} /> : null}
      <SurveyStateMenu
        beforeLive={beforeLive}
        orgSlug={orgSlug}
        survey={model.survey}
      />
      <ShareButton survey={model.survey} />
    </>
  );
}

/** When a survey shows is saved on purpose, but the page already says it. */
function useBeforeLive(save: SettingsForm["save"]): BeforeLive {
  const selectStep = useSelectStep();
  return async () => {
    const isStored = await save();
    if (!isStored) {
      // The reason is written under these settings.
      selectStep({ kind: "start" }, { reveal: true });
    }
    return isStored;
  };
}

export function EditorBar({ model, orgSlug, settings }: EditorBarProps) {
  const beforeLive = useBeforeLive(settings.save);
  const hasRoom = useMinWidth("sm");
  const actionsRef = useRef<HTMLDivElement>(null);
  // "Publish" goes away once the state beside it says Live.
  const place = useFocusHeir(
    () =>
      actionsRef.current?.querySelector<HTMLElement>("[data-survey-state]") ??
      null
  );
  const { survey } = model;
  const mistakes = startIssues(settings.issues);
  const links = surveyLinks(orgSlug, survey._id);
  const list = pageLink(orgSlug, "/surveys");
  const title = survey.title.trim() || "Untitled survey";

  return (
    <TopBar
      actions={
        <div className="contents" ref={actionsRef} {...place}>
          {survey.canEdit ? (
            <IssuesPopover issues={[...mistakes, ...blockingIssues(model)]} />
          ) : null}
          <SurveyActions
            beforeLive={beforeLive}
            model={model}
            orgSlug={orgSlug}
          />
          {survey.canEdit ? (
            <PublishButton
              beforeLive={beforeLive}
              isBlocked={model.hasBlockingIssues || mistakes.length > 0}
              orgSlug={orgSlug}
              survey={survey}
            />
          ) : null}
        </div>
      }
      back={
        survey.responseCount > 0
          ? { href: links.results, label: "the results" }
          : list
      }
      crumbs={[
        ...(hasRoom ? [list] : []),
        survey.canEdit
          ? { label: title, menu: <SurveyTitle survey={survey} /> }
          : { label: title },
      ]}
      tabName={`Edit: ${title}`}
    />
  );
}
