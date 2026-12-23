import { redirect } from "next/navigation";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";

interface ReviewDraftsRouteProps {
  params: Promise<{ orgSlug: string }>;
}

/** Drafts are reviewed in the list. The address stays for old links. */
export default async function ReviewDraftsRoute({
  params,
}: ReviewDraftsRouteProps) {
  const { orgSlug } = await params;
  redirect(changelogLinks(orgSlug).list);
}
