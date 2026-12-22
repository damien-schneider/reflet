"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const SEARCH_DELAY_MS = 250;
const MIN_SEARCH_LENGTH = 4;
const MAX_SIMILAR = 3;

/** Requests that already ask for this, while the title is typed. */
function useSimilarRequests(
  organizationId: Id<"organizations">,
  title: string
) {
  const [text, setText] = useState("");
  const typed = title.trim();

  useEffect(() => {
    const timer = setTimeout(() => setText(typed), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  const found = useQuery(
    api.duplicates.compare.search,
    text.length >= MIN_SEARCH_LENGTH ? { organizationId, text } : "skip"
  );
  return typed.length >= MIN_SEARCH_LENGTH
    ? (found ?? []).slice(0, MAX_SIMILAR)
    : [];
}

export type SimilarRequest = ReturnType<typeof useSimilarRequests>[number];

export interface RequestDraft {
  description: string;
  isTeamOnly: boolean;
  title: string;
}

const EMPTY_DRAFT: RequestDraft = {
  description: "",
  isTeamOnly: false,
  title: "",
};

/** A request a teammate writes down straight into a stage. */
export function useNewRequest(organizationId: Id<"organizations">) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const create = useMutation(api.feedback.mutations.create);
  const similar = useSimilarRequests(organizationId, draft.title);
  const title = draft.title.trim();

  const change = (changes: Partial<RequestDraft>) => {
    setError(null);
    setDraft({ ...draft, ...changes });
  };

  const save = async (stage: Pick<BoardStage, "_id">): Promise<boolean> => {
    if (!title || isSaving) {
      return false;
    }
    try {
      await withPending(setIsSaving, () =>
        create({
          description: draft.description.trim(),
          isInternal: draft.isTeamOnly || undefined,
          organizationId,
          organizationStatusId: stage._id,
          title,
        })
      );
      setDraft({ ...EMPTY_DRAFT, isTeamOnly: draft.isTeamOnly });
      return true;
    } catch (cause) {
      setError(
        convexErrorMessage(cause, "Couldn’t add this request. Try again.")
      );
      return false;
    }
  };

  return {
    canSave: title !== "" && !isSaving,
    change,
    draft,
    error,
    isSaving,
    save,
    similar,
  };
}
