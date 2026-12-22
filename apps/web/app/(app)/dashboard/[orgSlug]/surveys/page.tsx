"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { use } from "react";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import {
  SurveysPage,
  SurveysSkeleton,
} from "@/features/surveys/components/list/surveys-page";

export default function SurveysRoute({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return <SurveysSkeleton />;
  }
  return org === null ? (
    <OrgNotFound />
  ) : (
    <SurveysPage
      isAdmin={org.role === "admin" || org.role === "owner"}
      organizationId={org._id}
      orgSlug={orgSlug}
    />
  );
}
