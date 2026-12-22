import type { Metadata } from "next";
import { releaseMetadata } from "@/features/portal/changelog/changelog-metadata";
import { ReleaseRoute } from "@/features/portal/changelog/changelog-route";
import { readDomainSource } from "@/features/portal/server/read-portal";

interface PageProps {
  params: Promise<{ release: string }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> =>
  await releaseMetadata(
    await readDomainSource(),
    decodeURIComponent((await params).release)
  );

export default async function DomainReleasePage({ params }: PageProps) {
  const { release } = await params;
  return (
    <ReleaseRoute
      name={decodeURIComponent(release)}
      source={await readDomainSource()}
    />
  );
}
