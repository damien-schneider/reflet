import type { Metadata } from "next";
import { ideasMetadata } from "@/features/portal/ideas/ideas-metadata";
import type { PageSearch } from "@/features/portal/ideas/ideas-route";
import { IdeasRoute } from "@/features/portal/ideas/ideas-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

export const generateMetadata = async (): Promise<Metadata> =>
  await ideasMetadata(await readDomainSource());

export default async function DomainIdeasPage({
  searchParams,
}: {
  searchParams: PageSearch;
}) {
  return <IdeasRoute search={searchParams} source={await readDomainSource()} />;
}
