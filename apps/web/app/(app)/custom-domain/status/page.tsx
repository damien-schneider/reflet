import type { Metadata } from "next";
import { readDomainSource } from "@/features/portal/server/read-portal";
import {
  StatusRoute,
  statusMetadata,
} from "@/features/portal/status/status-route";

export const generateMetadata = async (): Promise<Metadata> =>
  await statusMetadata(await readDomainSource());

export default async function DomainStatusPage() {
  return <StatusRoute source={await readDomainSource()} />;
}
