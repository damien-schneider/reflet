import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useAtom } from "jotai";
import { useState } from "react";
import type {
  DraftStage,
  NewRequestDraft,
} from "@/features/feedback/new-request/request-draft";
import {
  createArgs,
  NEW_REQUEST,
} from "@/features/feedback/new-request/request-draft";
import { titleProblem } from "@/features/feedback/workspace/fields/request-title";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";
import type { DraftPlace, DraftRest } from "@/store/requests";
import { newRequestsAtom } from "@/store/requests";

interface RequestDraftOptions {
  organizationId: Id<"organizations">;
  place: DraftPlace;
  /** Chosen until somebody picks another. */
  startStage?: DraftStage;
}

export interface RequestDraft {
  change: (change: Partial<NewRequestDraft>) => void;
  /** Forgets the words, once they are not needed any more. */
  discard: () => void;
  draft: NewRequestDraft;
  /** Ends the draft with `work`. Null when it failed: the words stay then. */
  finish: (
    work: () => Promise<RequestId>,
    rest?: DraftRest
  ) => Promise<RequestId | null>;
  isSaving: boolean;
  problem: string | null;
  /** Nothing stays of the draft unless `rest` says so. */
  send: (rest?: DraftRest) => Promise<RequestId | null>;
}

/** A request while it is written, in the dialog or in a lane of the board. */
export function useRequestDraft({
  organizationId,
  place,
  startStage,
}: RequestDraftOptions): RequestDraft {
  const [drafts, changeDraft] = useAtom(newRequestsAtom);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const create = useMutation(api.feedback.mutations.create);
  const saved = drafts[place] ?? NEW_REQUEST;
  const draft = { ...saved, stage: saved.stage ?? startStage ?? null };

  const discard = () => changeDraft({ change: null, place });

  const finish: RequestDraft["finish"] = async (work, rest = () => null) => {
    if (isSaving) {
      return null;
    }
    setProblem(null);
    try {
      const requestId = await withPending(setIsSaving, work);
      changeDraft({ change: rest, place });
      return requestId;
    } catch (error) {
      setProblem(
        convexErrorMessage(error, "Couldn’t add the request. Try again.")
      );
      return null;
    }
  };

  const send: RequestDraft["send"] = async (rest) => {
    const issue = titleProblem(draft.title);
    if (issue) {
      setProblem(issue);
      return null;
    }
    return await finish(() => create(createArgs(organizationId, draft)), rest);
  };

  const change = (next: Partial<NewRequestDraft>) => {
    setProblem(null);
    changeDraft({ change: next, place });
  };

  return { change, discard, draft, finish, isSaving, problem, send };
}
