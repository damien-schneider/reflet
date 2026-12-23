"use client";

import type { ReactNode } from "react";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { TopBar } from "@/components/page/top-bar";
import {
  PAGE_NAMES,
  pageLink,
} from "@/features/dashboard/lib/navigation/page-names";
import { ShareButton } from "@/features/surveys/components/share/share-dialog";
import { SurveyStateMenu } from "@/features/surveys/components/shell/survey-state-menu";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";

interface SurveyBarProps {
  /** The page under the survey, e.g. "Responses". */
  here?: string;
  orgSlug: string;
  survey: FlowSurvey;
}

interface SurveyFrameBarProps {
  actions?: ReactNode;
  orgSlug: string;
}

/** The bar before the survey is known. */
export function SurveyFrameBar({ actions, orgSlug }: SurveyFrameBarProps) {
  const list = pageLink(orgSlug, "/surveys");
  const name = PAGE_NAMES["/surveys/*"];
  return (
    <TopBar
      actions={actions}
      back={list}
      crumbs={[list, { label: name }]}
      tabName={name}
    />
  );
}

/** The bar above a survey's results and responses. */
export function SurveyBar({ here, orgSlug, survey }: SurveyBarProps) {
  const hasRoom = useMinWidth("sm");
  const links = surveyLinks(orgSlug, survey._id);
  const all = pageLink(orgSlug, "/surveys");
  const title = survey.title.trim() || "Untitled survey";

  return (
    <TopBar
      actions={
        <>
          <SurveyStateMenu orgSlug={orgSlug} survey={survey} />
          <ShareButton survey={survey} />
        </>
      }
      back={here ? { href: links.results, label: "the results" } : all}
      crumbs={
        here
          ? [
              ...(hasRoom ? [all] : []),
              { href: links.results, label: title },
              { label: here },
            ]
          : [all, { label: title }]
      }
      tabName={here ? `${here}: ${title}` : title}
    />
  );
}
