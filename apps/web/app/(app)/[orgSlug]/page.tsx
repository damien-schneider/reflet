import type { Metadata } from "next";
import type { PageSearch } from "@/features/portal/ideas/ideas-route";
import { IdeasRoute, ideasMetadata } from "@/features/portal/ideas/ideas-route";

interface PageProps {
  params: Promise<{ orgSlug: string }>;
  searchParams: PageSearch;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await ideasMetadata({ slug: (await params).orgSlug });

export default async function PortalIdeasPage({
  params,
  searchParams,
}: PageProps) {
  const { orgSlug } = await params;
  return <IdeasRoute search={searchParams} source={{ slug: orgSlug }} />;
}
