import { redirect } from "next/navigation";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { ReleasesRoute } from "./releases-route";

interface ChangelogRouteProps {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ tab?: string }>;
}

export default async function ChangelogRoute({
  params,
  searchParams,
}: ChangelogRouteProps) {
  const { orgSlug } = await params;
  const { tab } = await searchParams;

  // The settings and the embed were tabs of this page once.
  if (tab === "settings") {
    redirect(changelogLinks(orgSlug).settings);
  }
  if (tab === "widget") {
    redirect(changelogLinks(orgSlug).embed);
  }
  return <ReleasesRoute orgSlug={orgSlug} />;
}
