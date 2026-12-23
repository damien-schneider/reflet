import type { Metadata } from "next";
import { ideaMetadata } from "@/features/portal/idea/idea-metadata";
import { IdeaRoute } from "@/features/portal/idea/idea-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

interface PageProps {
  params: Promise<{ feedbackSlug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { feedbackSlug } = await params;
  return await ideaMetadata(await readDomainSource(), feedbackSlug);
}

export default async function DomainIdeaPage({ params }: PageProps) {
  const { feedbackSlug } = await params;
  return <IdeaRoute ideaId={feedbackSlug} source={await readDomainSource()} />;
}
