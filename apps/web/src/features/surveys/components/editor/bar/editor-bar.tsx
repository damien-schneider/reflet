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
import { blockingIssues } from "@/features/surveys/lib/flow/locate-issues";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
import { useFocusHeir } from "@/hooks/use-focus-heir";
import { flowPreviewOpenAtom } from "@/store/surveys";

interface EditorBarProps {
  model: FlowModel;
  orgSlug: string;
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

function ResultsLink({ model, orgSlug }: EditorBarProps) {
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
function PhoneStateMenu({ model, orgSlug }: EditorBarProps) {
  const { survey } = model;
  const [isSharing, setIsSharing] = useState(false);
  const showPreview = useSetAtom(flowPreviewOpenAtom);
  return (
    <>
      <SurveyStateMenu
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
function SurveyActions(props: EditorBarProps) {
  const { model, orgSlug } = props;
  const hasRoom = useMinWidth("sm");
  if (!hasRoom && model.survey.canEdit) {
    return <PhoneStateMenu {...props} />;
  }
  return (
    <>
      <PreviewToggle isDisabled={model.questions.length === 0} />
      {hasRoom ? <ResultsLink {...props} /> : null}
      <SurveyStateMenu orgSlug={orgSlug} survey={model.survey} />
      <ShareButton survey={model.survey} />
    </>
  );
}

export function EditorBar({ model, orgSlug }: EditorBarProps) {
  const hasRoom = useMinWidth("sm");
  const actionsRef = useRef<HTMLDivElement>(null);
  // "Publish" goes away once the state beside it says Live.
  const place = useFocusHeir(
    () =>
      actionsRef.current?.querySelector<HTMLElement>("[data-survey-state]") ??
      null
  );
  const { survey } = model;
  const links = surveyLinks(orgSlug, survey._id);
  const list = pageLink(orgSlug, "/surveys");
  const title = survey.title.trim() || "Untitled survey";

  return (
    <TopBar
      actions={
        <div className="contents" ref={actionsRef} {...place}>
          {survey.canEdit ? (
            <IssuesPopover issues={blockingIssues(model)} />
          ) : null}
          <SurveyActions model={model} orgSlug={orgSlug} />
          {survey.canEdit ? (
            <PublishButton
              isBlocked={model.hasBlockingIssues}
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
