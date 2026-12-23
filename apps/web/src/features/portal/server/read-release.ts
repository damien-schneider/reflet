import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import type { ReleaseDetail } from "@/features/portal/changelog/release-page";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

/** Read once per request, as a visitor: metadata and page share it. */
const readRelease = cache(
  async (
    organizationId: Id<"organizations">,
    release: string
  ): Promise<ReleaseDetail | null> =>
    await seedOf(
      fetchQuery(api.changelog.releases.permalink.getPublished, {
        organizationId,
        release,
      })
    )
);

/** The release an address names, with the portal it is opened on. */
export const releaseOn = async (source: PortalSource, name: string) => {
  const request = await readPortal(source);
  const release = request.org ? await readRelease(request.org._id, name) : null;
  return { release, request };
};
