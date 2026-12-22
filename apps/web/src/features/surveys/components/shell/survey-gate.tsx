"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/state/empty-state";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { surveyLinks } from "@/features/surveys/lib/survey-links";

function SurveyNotFound({ orgSlug, surveyId }: SurveyAddress) {
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={surveyLinks(orgSlug, surveyId).list} />}
          variant="surface"
        >
          See all surveys
        </ButtonLink>
      }
      className="flex-1"
      description="It may have been deleted, or the link is wrong."
      headingLevel={1}
      title="Survey not found"
    />
  );
}

interface SurveyAddress {
  orgSlug: string;
  surveyId: string;
}

interface SurveyGateProps extends SurveyAddress {
  children: (survey: FlowSurvey) => ReactNode;
  /** Holds the shape of the page while the survey loads. */
  fallback: ReactNode;
}

/** Finds the survey first, and says so when it is not in this workspace. */
export function SurveyGate({
  children,
  fallback,
  orgSlug,
  surveyId,
}: SurveyGateProps) {
  const survey = useQuery(api.surveys.queries.get, { surveyId });
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (survey === undefined || org === undefined) {
    return fallback;
  }
  // Under another workspace's address the navigation would not match the survey.
  if (survey === null || survey.organizationId !== org?._id) {
    return <SurveyNotFound orgSlug={orgSlug} surveyId={surveyId} />;
  }
  return children(survey);
}
