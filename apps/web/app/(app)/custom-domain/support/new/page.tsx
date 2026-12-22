import type { Metadata } from "next";
import { readDomainSource } from "@/features/portal/server/read-portal";
import { contactMetadata } from "@/features/portal/support/support-metadata";
import { ContactRoute } from "@/features/portal/support/support-route";

export const generateMetadata = async (): Promise<Metadata> =>
  await contactMetadata(await readDomainSource());

export default async function DomainContactPage() {
  return <ContactRoute source={await readDomainSource()} />;
}
