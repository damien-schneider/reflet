"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Eye } from "@phosphor-icons/react";
import { useAtom } from "jotai";
import Link from "next/link";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { TopBar } from "@/components/page/top-bar";
import { IssuesPopover } from "@/features/surveys/components/editor/bar/issues-popover";
import { PublishButton } from "@/features/surveys/components/editor/bar/publish-button";
import { SurveyTitle } from "@/features/surveys/components/editor/bar/survey-title";
import { ShareDialog } from "@/features/surveys/components/share/share-dialog";
import { SurveyStateMenu } from "@/features/surveys/components/shell/survey-state-menu";
import { blockingIssues } from "@/features/surveys/lib/flow/locate-issues";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";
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
      onClick={() => setIsOpen(!isOpen)}
      variant="ghost"
    >
      <Eye aria-hidden="true" />
      <span className="max-xl:hidden">Preview</span>
    </Button>
  );
}

export function EditorBar({ model, orgSlug }: EditorBarProps) {
  const hasRoom = useMinWidth("sm");
  const { survey } = model;
  const links = surveyLinks(orgSlug, survey._id);
  const isAnswered = survey.responseCount > 0;
  const title = survey.title.trim() || "Untitled survey";

  return (
    <TopBar
      actions={
        <>
          {survey.canEdit ? (
            <IssuesPopover issues={blockingIssues(model)} />
          ) : null}
          <PreviewToggle isDisabled={model.questions.length === 0} />
          {isAnswered ? (
            <ButtonLink
              className="max-md:hidden"
              render={<Link href={links.results} />}
              variant="ghost"
            >
              Results
            </ButtonLink>
          ) : null}
          <SurveyStateMenu orgSlug={orgSlug} survey={survey} />
          <span className="max-md:hidden">
            <ShareDialog survey={survey} />
          </span>
          {survey.canEdit ? (
            <PublishButton
              isBlocked={model.hasBlockingIssues}
              orgSlug={orgSlug}
              survey={survey}
            />
          ) : null}
        </>
      }
      back={
        isAnswered
          ? { href: links.results, label: "the results" }
          : { href: links.list, label: "All surveys" }
      }
      crumbs={[
        ...(hasRoom ? [{ href: links.list, label: "All surveys" }] : []),
        survey.canEdit
          ? { label: title, menu: <SurveyTitle survey={survey} /> }
          : { label: title },
      ]}
    />
  );
}
