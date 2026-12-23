"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import Link from "next/link";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { MissingItem } from "@/components/state/missing-item";
import { PostedPictures, PostedText } from "@/components/written/posted-text";
import { usePortal } from "@/features/portal/hooks/use-portal";
import { IdeaDiscussion } from "@/features/portal/idea/comments/idea-discussion";
import { IdeaHead } from "@/features/portal/idea/idea-head";
import { IdeaMenu } from "@/features/portal/idea/idea-menu";
import { IdeaStanding } from "@/features/portal/idea/idea-standing";
import type { IdeaSeed, IdeaState } from "@/features/portal/idea/use-idea";
import { useIdea } from "@/features/portal/idea/use-idea";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { BackBar } from "@/features/portal/shell/frame/back-bar";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";

function IdeaSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status">
      <span className="sr-only">Loading the idea</span>
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
}

function IdeaMissing({ home }: { home: string }) {
  return (
    <MissingItem
      action={
        <ButtonLink render={<Link href={home} />} size="lg" variant="surface">
          See all ideas
        </ButtonLink>
      }
      description="It was deleted, or the team hasn’t published it. Check the link, or look for it on the board."
      headingLevel={1}
      thing="idea"
    />
  );
}

function ReadyIdea({
  portal,
  state: { comments, idea },
}: {
  portal: Portal;
  state: IdeaState & { kind: "ready" };
}) {
  const viewer = usePortalViewer(portal);
  const { links, org } = portal;
  return (
    <>
      <BackBar href={links.home} label="Feedback">
        <StageIcon label={idea.organizationStatus?.name} status={idea.status} />
        <IdeaMenu idea={idea} portal={portal} viewer={viewer} />
      </BackBar>
      <article className="mt-3 flex flex-col gap-5">
        <IdeaHead idea={idea} viewer={viewer} />
        {idea.description.trim() ? (
          <PostedText by={idea.author.kind} text={idea.description} />
        ) : null}
        <PostedPictures by={idea.author.kind} urls={idea.attachments} />
        <IdeaStanding idea={idea} links={links} />
      </article>
      <IdeaDiscussion
        feedbackId={idea._id}
        replies={comments}
        viewer={viewer}
        workspaceName={org.name}
      />
    </>
  );
}

interface IdeaPageProps {
  id: Id<"feedback"> | null;
  request: PortalRequest;
  seed: IdeaSeed | null;
}

function IdeaOf({
  id,
  portal,
  seed,
}: Omit<IdeaPageProps, "request"> & { portal: Portal }) {
  const state = useIdea(portal, id, seed);
  if (state.kind === "loading") {
    return <IdeaSkeleton />;
  }
  return state.kind === "missing" ? (
    <IdeaMissing home={portal.links.home} />
  ) : (
    <ReadyIdea portal={portal} state={state} />
  );
}

/** One idea, why it matters and what people say about it. */
export function IdeaPage({ id, request, seed }: IdeaPageProps) {
  const portal = usePortal(request);
  return portal ? (
    <PortalPage width="column">
      <IdeaOf id={id} portal={portal} seed={seed} />
    </PortalPage>
  ) : null;
}
