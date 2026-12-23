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

export interface SentDraft {
  /** The place holds other words by now, for the next request. */
  hasNext: boolean;
  requestId: RequestId;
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
  ) => Promise<SentDraft | null>;
  isSaving: boolean;
  problem: string | null;
  /** A draft that changed meanwhile is the next one, unless `rest` says more. */
  send: (rest?: DraftRest) => Promise<SentDraft | null>;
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
  const inStage = (written: NewRequestDraft): NewRequestDraft => ({
    ...written,
    stage: written.stage ?? startStage ?? null,
  });
  const draft = inStage(drafts[place] ?? NEW_REQUEST);

  const discard = () => {
    changeDraft({ change: null, place });
  };

  /** The dialog may be closed, opened and written in again while it saves. */
  const unlessSent: DraftRest = (current) => {
    const [sent, now] = [draft, inStage(current)].map((written) =>
      JSON.stringify(createArgs(organizationId, written))
    );
    return sent === now ? null : current;
  };

  const finish: RequestDraft["finish"] = async (work, rest = unlessSent) => {
    if (isSaving) {
      return null;
    }
    setProblem(null);
    try {
      const requestId = await withPending(setIsSaving, work);
      return { hasNext: changeDraft({ change: rest, place }), requestId };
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
