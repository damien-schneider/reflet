import { api } from "@reflet/backend/convex/_generated/api";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import { fetchQuery } from "convex/nextjs";
import { redirect } from "next/navigation";
import { IdeasPage } from "@/features/portal/ideas/ideas-page";
import {
  ideasArgs,
  readIdeasView,
} from "@/features/portal/ideas/list/ideas-view";
import type { IdeasSeed } from "@/features/portal/ideas/list/use-ideas";
import { portalLinks } from "@/features/portal/lib/portal-links";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { basePathOf } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

export type PageSearch = Promise<Record<string, string | string[] | undefined>>;

const readSeed = async (
  { _id: organizationId }: PublicOrganization,
  params: URLSearchParams
): Promise<IdeasSeed> => {
  const [stages, tags] = await Promise.all([
    fetchQuery(api.organizations.statuses.list, { organizationId }),
    fetchQuery(api.feedback.tags.list, { organizationId }),
  ]);
  const args = ideasArgs(readIdeasView(params), {
    organizationId,
    stages,
    tags,
  });
  const ideas = await fetchQuery(api.feedback.portal.listIdeas, args);
  return { args, ideas, stages, tags };
};

/** Old links open an idea, the roadmap or the milestones from this address. */
const pageMeant = (
  source: PortalSource,
  params: URLSearchParams,
  opensOnRoadmap: boolean
): string | null => {
  const links = portalLinks(basePathOf(source));
  const ideaId = params.get("f");
  if (ideaId) {
    return links.idea(encodeURIComponent(ideaId));
  }
  const view = params.get("view");
  if (view === "milestones") {
    return links.milestones;
  }
  return view === "roadmap" || (opensOnRoadmap && params.size === 0)
    ? links.roadmap
    : null;
};

export const ideasMetadata = (source: PortalSource) =>
  portalMetadata(source, {
    description: (name) =>
      `Share an idea for ${name}, vote for the ones you want and see what gets built.`,
    title: (name) => `Ideas and feedback for ${name}`,
  });

export async function IdeasRoute({
  search,
  source,
}: {
  search: PageSearch;
  source: PortalSource;
}) {
  const [request, query] = await Promise.all([readPortal(source), search]);
  const params = new URLSearchParams(
    Object.entries(query).flatMap(([name, value]) =>
      typeof value === "string" ? [[name, value]] : []
    )
  );
  const { org } = request;
  const elsewhere = pageMeant(
    source,
    params,
    org?.feedbackSettings?.defaultView === "roadmap"
  );
  if (elsewhere) {
    redirect(elsewhere);
  }
  const seed = org ? await seedOf(readSeed(org, params)) : null;
  return <IdeasPage request={request} seed={seed} />;
}
