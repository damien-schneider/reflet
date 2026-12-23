import type { Metadata } from "next";
import { milestonesMetadata } from "@/features/portal/roadmap/roadmap-metadata";
import { MilestonesRoute } from "@/features/portal/roadmap/roadmap-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

export const generateMetadata = async (): Promise<Metadata> =>
  await milestonesMetadata(await readDomainSource());

export default async function DomainMilestonesPage() {
  return <MilestonesRoute source={await readDomainSource()} />;
}
