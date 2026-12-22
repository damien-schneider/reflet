import type { Metadata } from "next";
import { ideaMetadata } from "@/features/portal/idea/idea-metadata";
import { IdeaRoute } from "@/features/portal/idea/idea-route";

interface PageProps {
  params: Promise<{ feedbackId: string; orgSlug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { feedbackId, orgSlug } = await params;
  return await ideaMetadata({ slug: orgSlug }, feedbackId);
}

export default async function PortalIdeaPage({ params }: PageProps) {
  const { feedbackId, orgSlug } = await params;
  return <IdeaRoute ideaId={feedbackId} source={{ slug: orgSlug }} />;
}
