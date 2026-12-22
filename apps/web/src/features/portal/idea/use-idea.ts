"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { Portal } from "@/features/portal/lib/portal-request";

export type IdeaDetail = NonNullable<
  FunctionReturnType<typeof api.feedback.queries.get>
>;
type Comments = FunctionReturnType<typeof api.feedback.comments.list>;

/** What the server read as a visitor. `idea` is null when they may not see it. */
export interface IdeaSeed {
  comments: Comments;
  idea: IdeaDetail | null;
}

export type IdeaState =
  | { kind: "loading" }
  | { kind: "missing" }
  | { comments: Comments | undefined; idea: IdeaDetail; kind: "ready" };

export function useIdea(
  { org }: Pick<Portal, "org">,
  id: Id<"feedback"> | null,
  seed: IdeaSeed | null
): IdeaState {
  const live = useQuery(api.feedback.queries.get, id ? { id } : "skip");
  const comments = useQuery(
    api.feedback.comments.list,
    id ? { feedbackId: id } : "skip"
  );
  const idea = live === undefined ? (seed?.idea ?? undefined) : live;
  if (!id || idea === null) {
    return { kind: "missing" };
  }
  if (!idea) {
    return { kind: "loading" };
  }
  // An idea of another workspace has no place under this address.
  return idea.organizationId === org._id
    ? { comments: comments ?? seed?.comments, idea, kind: "ready" }
    : { kind: "missing" };
}
