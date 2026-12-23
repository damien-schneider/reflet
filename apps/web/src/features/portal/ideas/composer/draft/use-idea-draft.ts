"use client";

import { useAtom } from "jotai";
import type { IdeaDraft } from "@/store/portal-drafts";
import { EMPTY_IDEA, ideaDraftsAtom } from "@/store/portal-drafts";

type DraftChange = Partial<IdeaDraft>;

/** A function gets the draft as it is by then, which matters after waiting. */
export type ChangeDraft = (
  change: DraftChange | ((draft: IdeaDraft) => DraftChange)
) => void;

/** What somebody has written so far, kept while they read other ideas. */
export function useIdeaDraft(
  organizationId: string
): [draft: IdeaDraft, change: ChangeDraft, clear: () => void] {
  const [drafts, setDrafts] = useAtom(ideaDraftsAtom);
  const put = (next: (draft: IdeaDraft) => IdeaDraft) =>
    setDrafts((current) => ({
      ...current,
      [organizationId]: next(current[organizationId] ?? EMPTY_IDEA),
    }));
  return [
    drafts[organizationId] ?? EMPTY_IDEA,
    (change) =>
      put((draft) => ({
        ...draft,
        ...(typeof change === "function" ? change(draft) : change),
      })),
    // The address stays: a second idea comes from the same person.
    () => put(({ email }) => ({ ...EMPTY_IDEA, email })),
  ];
}

/** The rest of the form shows once there is something to say more about. */
export const isStarted = (draft: IdeaDraft): boolean =>
  draft.title.trim() !== "" ||
  draft.description.trim() !== "" ||
  draft.files.length > 0;
