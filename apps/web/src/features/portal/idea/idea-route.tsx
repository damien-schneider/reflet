import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import { JsonLd } from "@/components/json-ld";
import { IdeaPage } from "@/features/portal/idea/idea-page";
import type { IdeaSeed } from "@/features/portal/idea/use-idea";
import {
  breadcrumbJsonLd,
  ideaJsonLd,
} from "@/features/portal/lib/portal-json-ld";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { portalMetadata } from "@/features/portal/server/portal-metadata";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

const MAX_DESCRIPTION = 160;

/** Read once per request, as a visitor: metadata and page share it. */
const readIdea = cache(
  async (
    text: string
  ): Promise<{ id: Id<"feedback"> | null; seed: IdeaSeed | null }> => {
    const id = await seedOf(
      fetchQuery(api.feedback.queries.resolveId, { id: text })
    );
    if (!id) {
      return { id: null, seed: null };
    }
    const seed = await seedOf(
      Promise.all([
        fetchQuery(api.feedback.queries.get, { id }),
        fetchQuery(api.feedback.comments.list, { feedbackId: id }),
      ]).then(([idea, comments]) => ({ comments, idea }))
    );
    return { id, seed };
  }
);

/** The idea, when it belongs to the portal it is opened on. */
const ideaOn = async (source: PortalSource, text: string) => {
  const [{ org }, { seed }] = await Promise.all([
    readPortal(source),
    readIdea(text),
  ]);
  const idea = seed?.idea;
  return idea && org && idea.organizationId === org._id ? idea : null;
};

export const ideaMetadata = async (source: PortalSource, text: string) => {
  const idea = await ideaOn(source, text);
  return await portalMetadata(source, {
    description: (name) =>
      idea?.description.trim().slice(0, MAX_DESCRIPTION) ||
      `An idea for ${name}. Vote for it and follow what happens.`,
    noIndex: idea === null,
    path: `/feedback/${text}`,
    title: (name) =>
      idea ? `${idea.title} – ${name}` : `Ideas and feedback for ${name}`,
  });
};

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
