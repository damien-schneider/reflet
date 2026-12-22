import { JsonLd } from "@/components/json-ld";
import { IdeaPage } from "@/features/portal/idea/idea-page";
import {
  breadcrumbJsonLd,
  ideaJsonLd,
} from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { ideaOn, readIdea } from "@/features/portal/server/read-idea";
import { readPortal } from "@/features/portal/server/read-portal";

export async function IdeaRoute({
  ideaId,
  source,
}: {
  ideaId: string;
  source: PortalSource;
}) {
  const [request, { id, seed }, idea] = await Promise.all([
    readPortal(source),
    readIdea(ideaId),
    ideaOn(source, ideaId),
  ]);
  return (
    <>
      {idea ? (
        <>
          <JsonLd
            data={ideaJsonLd(source, {
              authorName: idea.author.name,
              commentCount: idea.commentCount,
              createdAt: idea.createdAt,
              id: idea._id,
              text: idea.description,
              title: idea.title,
              votes: idea.voteCount,
            })}
          />
          <JsonLd
            data={breadcrumbJsonLd(source, [
              { name: idea.organization.name, path: "" },
              { name: idea.title, path: `/feedback/${idea._id}` },
            ])}
          />
        </>
      ) : null}
      <IdeaPage id={id} request={request} seed={seed} />
    </>
  );
}
