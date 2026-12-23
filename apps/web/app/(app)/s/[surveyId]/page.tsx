import { api } from "@reflet/backend/convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import type { Metadata } from "next";
import { cache } from "react";
import { HostedSurvey } from "@/features/surveys/components/link/hosted-survey";

interface HostedSurveyPageProps {
  params: Promise<{ surveyId: string }>;
}

/** Read as nobody in particular: who answers is only known in the browser. */
const readLink = cache((surveyId: string) =>
  fetchQuery(api.surveys.link.get, { respondentId: "", surveyId }).catch(
    () => undefined
  )
);

export const generateMetadata = async ({
  params,
}: HostedSurveyPageProps): Promise<Metadata> => {
  const link = await readLink((await params).surveyId);
  return {
    robots: { follow: false, index: false },
    title: {
      absolute: link ? `Survey by ${link.organization.name}` : "Survey",
    },
  };
};

export default async function HostedSurveyPage({
  params,
}: HostedSurveyPageProps) {
  const { surveyId } = await params;
  return <HostedSurvey seed={await readLink(surveyId)} surveyId={surveyId} />;
}
