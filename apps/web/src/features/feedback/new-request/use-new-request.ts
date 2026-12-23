"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import type { DraftStage } from "@/features/feedback/new-request/request-draft";
import { askerName } from "@/features/feedback/new-request/request-draft";
import type {
  RequestDraft,
  SentDraft,
} from "@/features/feedback/new-request/use-request-draft";
import { useRequestDraft } from "@/features/feedback/new-request/use-request-draft";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestCard,
  WorkspaceRef,
} from "@/features/feedback/workspace/types";

interface NewRequestOptions {
  /** From the dialog, so it is aborted once somebody closes it. */
  leaveSignal: () => AbortSignal;
  onDone: () => void;
  startStage?: DraftStage;
  workspace: WorkspaceRef;
}

export interface NewRequest
  extends Pick<
    RequestDraft,
    "change" | "discard" | "draft" | "isSaving" | "problem"
  > {
  /** Counts the customer on a request that is there already. */
  addAskerTo: (request: Pick<RequestCard, "_id" | "title">) => Promise<void>;
  save: () => Promise<void>;
}

/**
 * The dialog closes once the request is there, unless somebody writes the next
 * one in it by then. Either way there is a way to the request.
 */
export function useNewRequest({
  leaveSignal,
  onDone,
  startStage,
  workspace,
}: NewRequestOptions): NewRequest {
  const router = useRouter();
  const addForCustomer = useMutation(api.feedback.votes.addForCustomer);
  const { finish, send, ...written } = useRequestDraft({
    organizationId: workspace.id,
    place: workspace.id,
    startStage,
  });
  const { asker } = written.draft;

  const end = async (sending: Promise<SentDraft | null>, message: string) => {
    const signal = leaveSignal();
    const sent = await sending;
    if (!sent) {
      return;
    }
    if (!(sent.hasNext || signal.aborted)) {
      onDone();
    }
    toast.success(message, {
      actionProps: {
        children: "Open",
        onClick: () => router.push(requestHref(workspace.slug, sent.requestId)),
      },
    });
  };

  const addAskerTo: NewRequest["addAskerTo"] = async ({ _id, title }) => {
    if (asker) {
      const adding = finish(async () => {
        await addForCustomer({ feedbackId: _id, onBehalfOf: asker.target });
        return _id;
      });
      await end(adding, `${askerName(asker)} counts for ${title} now`);
    }
  };

  const save = () =>
    end(send(), asker ? `Added for ${askerName(asker)}` : "Request added");

  return { ...written, addAskerTo, save };
}
