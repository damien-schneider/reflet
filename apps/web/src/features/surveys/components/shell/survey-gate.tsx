"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { MissingPage } from "@/components/page/missing-page";
import { pageLink } from "@/features/dashboard/lib/navigation/page-names";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

interface SurveyGateProps {
  children: (survey: FlowSurvey) => ReactNode;
  /** Holds the shape of the page while the survey loads. */
  fallback: ReactNode;
  orgSlug: string;
  surveyId: string;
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
    return <MissingPage list={pageLink(orgSlug, "/surveys")} thing="survey" />;
  }
  return children(survey);
}
