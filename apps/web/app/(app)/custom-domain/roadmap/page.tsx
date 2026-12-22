import type { Metadata } from "next";
import { roadmapMetadata } from "@/features/portal/roadmap/roadmap-metadata";
import { RoadmapRoute } from "@/features/portal/roadmap/roadmap-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

export const generateMetadata = async (): Promise<Metadata> =>
  await roadmapMetadata(await readDomainSource());

export default async function DomainRoadmapPage() {
  return <RoadmapRoute source={await readDomainSource()} />;
}
