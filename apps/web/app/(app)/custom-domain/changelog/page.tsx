import type { Metadata } from "next";
import { changelogMetadata } from "@/features/portal/changelog/changelog-metadata";
import { ChangelogRoute } from "@/features/portal/changelog/changelog-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

export const generateMetadata = async (): Promise<Metadata> =>
  await changelogMetadata(await readDomainSource());

export default async function DomainChangelogPage() {
  return <ChangelogRoute source={await readDomainSource()} />;
}
