"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NewRequestDraft } from "@/features/feedback/new-request/request-draft";
import {
  askerName,
  createArgs,
  draftProblem,
  NEW_REQUEST,
} from "@/features/feedback/new-request/request-draft";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestCard,
  RequestId,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { newRequestAtom } from "@/store/requests";

export interface NewRequest {
  /** Counts the customer on a request that is there already. */
  addAskerTo: (request: Pick<RequestCard, "_id" | "title">) => Promise<void>;
  change: (change: Partial<NewRequestDraft>) => void;
  draft: NewRequestDraft;
  isSaving: boolean;
  problem: string | null;
  save: () => Promise<void>;
}

export function useNewRequest(
  { id: organizationId, slug }: RequestWorkspace,
  onDone: () => void
): NewRequest {
  const router = useRouter();
  const [draft, setDraft] = useAtom(newRequestAtom);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const create = useMutation(api.feedback.mutations.create);
  const addForCustomer = useMutation(api.feedback.votes.addForCustomer);

  /** Runs one of the two ways to finish. The draft stays when it fails. */
  const finish = async (work: () => Promise<RequestId>, message: string) => {
    if (isSaving) {
      return;
    }
    setProblem(null);
    setIsSaving(true);
    try {
      const requestId = await work();
      setDraft(NEW_REQUEST);
      onDone();
      toast.success(message, {
        actionProps: {
          children: "Open",
          onClick: () => router.push(requestHref(slug, requestId)),
        },
      });
    } catch (error) {
      setProblem(
        convexErrorMessage(error, "Couldn’t add the request. Try again.")
      );
    }
    setIsSaving(false);
  };

  const save = async () => {
    const issue = draftProblem(draft);
    if (issue) {
      setProblem(issue);
      return;
    }
    await finish(
      () => create(createArgs(organizationId, draft)),
      draft.asker ? `Added for ${askerName(draft.asker)}.` : "Request added."
    );
  };

  const addAskerTo: NewRequest["addAskerTo"] = async ({ _id, title }) => {
    const { asker } = draft;
    if (asker) {
      await finish(
        async () => {
          await addForCustomer({ feedbackId: _id, onBehalfOf: asker.target });
          return _id;
        },
        `${askerName(asker)} counts for ${title} now.`
      );
    }
  };

  return {
    addAskerTo,
    change: (change) => {
      setProblem(null);
      setDraft((current) => ({ ...current, ...change }));
    },
    draft,
    isSaving,
    problem,
    save,
  };
}
