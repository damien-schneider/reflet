import type { Metadata } from "next";
import { readDomainSource } from "@/features/portal/server/read-portal";
import {
  SupportRoute,
  supportMetadata,
} from "@/features/portal/support/support-route";

export const generateMetadata = async (): Promise<Metadata> =>
  await supportMetadata(await readDomainSource());

export default async function DomainSupportPage() {
  return <SupportRoute source={await readDomainSource()} />;
}
