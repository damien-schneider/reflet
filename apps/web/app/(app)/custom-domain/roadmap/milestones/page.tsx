import type { Metadata } from "next";
import {
  MilestonesRoute,
  milestonesMetadata,
} from "@/features/portal/roadmap/roadmap-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

export const generateMetadata = async (): Promise<Metadata> =>
  await milestonesMetadata(await readDomainSource());

export default async function DomainMilestonesPage() {
  return <MilestonesRoute source={await readDomainSource()} />;
}
