"use client";

import { Heading } from "@ctrl-ui/react/ui/typography";
import { usePortal } from "@/features/portal/hooks/use-portal";
import { HeldIdeas } from "@/features/portal/ideas/composer/after-posting";
import { IdeaComposer } from "@/features/portal/ideas/composer/idea-composer";
import { IdeasList } from "@/features/portal/ideas/list/ideas-list";
import type { IdeasSeed } from "@/features/portal/ideas/list/use-ideas";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { PortalFrame } from "@/features/portal/shell/frame/portal-frame";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";

function ReadyIdeas({
  portal,
  seed,
}: {
  portal: Portal;
  seed: IdeasSeed | null;
}) {
  const viewer = usePortalViewer(portal);
  return (
    <PortalFrame className="flex flex-col gap-5 pt-5 sm:pt-6">
      <Heading className="text-balance" level={1} size="heading-1">
        {portal.org.portal.headline}
      </Heading>
      <IdeaComposer portal={portal} viewer={viewer} />
      <HeldIdeas portal={portal} viewer={viewer} />
      <IdeasList portal={portal} seed={seed} />
    </PortalFrame>
  );
}

/** The front door of a portal: say what is missing, or back what is there. */
export function IdeasPage({
  request,
  seed,
}: {
  request: PortalRequest;
  seed: IdeasSeed | null;
}) {
  const portal = usePortal(request);
  return portal ? <ReadyIdeas portal={portal} seed={seed} /> : null;
}
