import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import type { IdeaSeed } from "@/features/portal/idea/use-idea";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { readPortal, seedOf } from "@/features/portal/server/read-portal";

/** Read once per request, as a visitor: metadata and page share it. */
export const readIdea = cache(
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
export const ideaOn = async (source: PortalSource, text: string) => {
  const [{ org }, { seed }] = await Promise.all([
    readPortal(source),
    readIdea(text),
  ]);
  const idea = seed?.idea;
  return idea && org && idea.organizationId === org._id ? idea : null;
};
