import { redirect } from "next/navigation";
import { RequestsPage } from "@/features/feedback/requests/requests-page";

/** The roadmap and its milestones were views of this page once. */
const FORMER_VIEWS: Partial<Record<string, string>> = {
  milestones: "/roadmap/milestones",
  roadmap: "/roadmap",
};

export default async function AllRequests({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { orgSlug } = await params;
  const { view = "" } = await searchParams;
  const formerView = FORMER_VIEWS[view];
  if (formerView) {
    redirect(`/dashboard/${orgSlug}${formerView}`);
  }
  return <RequestsPage slug={orgSlug} />;
}
