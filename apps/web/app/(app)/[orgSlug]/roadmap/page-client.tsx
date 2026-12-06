"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { use } from "react";
import { PublicFeedbackBoardPage } from "@/features/public-org/components/public-feedback-board-page";

export default function PublicRoadmapPageClient({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  return <PublicFeedbackBoardPage org={org} view="roadmap" />;
}
